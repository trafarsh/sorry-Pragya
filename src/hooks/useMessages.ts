import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Message } from '../types'

const PAGE_SIZE = 50

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.08)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.18)
  } catch {
    // ignore audio autoplay restrictions
  }
}

function getHiddenIds(userId: string | null): Set<string> {
  if (!userId) return new Set()
  try {
    const raw = localStorage.getItem(`deleted_messages_${userId}`)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

export function useMessages(currentUserId: string | null) {
  const [messages, setMessages] = useState<Message[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(Boolean(supabase && currentUserId))

  // Initial load of latest 50 messages
  useEffect(() => {
    if (!supabase || !currentUserId) {
      return
    }

    let cancelled = false
    const client = supabase

    async function fetchInitial() {
      const { data, error } = await client
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE)

      if (cancelled || error || !data) {
        setLoading(false)
        return
      }

      const hidden = getHiddenIds(currentUserId)
      const ordered = (data as Message[])
        .reverse()
        .filter((m) => !hidden.has(m.id))
      setMessages(ordered)
      setHasMore(data.length === PAGE_SIZE)
      setLoading(false)

      // Mark unread messages from partner as read
      const unreadIds = ordered
        .filter((m) => m.sender_id !== currentUserId && !m.read_at)
        .map((m) => m.id)

      if (unreadIds.length > 0) {
        const now = new Date().toISOString()
        await client
          .from('messages')
          .update({ delivered_at: now, read_at: now })
          .in('id', unreadIds)
      }
    }

    fetchInitial()
    return () => {
      cancelled = true
    }
  }, [currentUserId])

  // Request notification permission
  useEffect(() => {
    if (!currentUserId || !('Notification' in window)) return
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }
  }, [currentUserId])

  // Realtime subscription for INSERT, UPDATE, DELETE
  useEffect(() => {
    if (!supabase || !currentUserId) return
    const client = supabase

    const channel = client
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async (payload) => {
          const incoming = payload.new as Message
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev
            return [...prev, incoming]
          })

          if (incoming.sender_id !== currentUserId) {
            playChime()
            if (document.visibilityState === 'hidden') {
              document.title = '(New) Sorry Pragya'
              if ('Notification' in window && Notification.permission === 'granted') {
                const senderName = incoming.sender_id === 'arshad' ? 'Arshad' : 'Pragya'
                new Notification(senderName, {
                  body: incoming.body,
                  icon: '/favicon.svg',
                })
              }
            }

            const now = new Date().toISOString()
            const updates =
              document.visibilityState === 'visible'
                ? { delivered_at: now, read_at: now }
                : { delivered_at: now }
            await client.from('messages').update(updates).eq('id', incoming.id)
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        (payload) => {
          const updated = payload.new as Message
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? updated : m)),
          )
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'messages' },
        (payload) => {
          const deletedId = (payload.old as { id?: string }).id
          if (deletedId) {
            setMessages((prev) => prev.filter((m) => m.id !== deletedId))
          }
        },
      )
      .subscribe()

    return () => {
      client.removeChannel(channel)
    }
  }, [currentUserId])

  // Mark unread messages as read when tab regains focus
  useEffect(() => {
    if (!supabase || !currentUserId) return
    const client = supabase

    const handleVisibility = async () => {
      if (document.visibilityState !== 'visible') return
      document.title = 'Sorry Pragya'
      const now = new Date().toISOString()
      await client
        .from('messages')
        .update({ delivered_at: now, read_at: now })
        .neq('sender_id', currentUserId)
        .is('read_at', null)
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [currentUserId])

  const loadMore = useCallback(async () => {
    if (!supabase || !hasMore || messages.length === 0) return
    const oldest = messages[0].created_at

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .lt('created_at', oldest)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE)

    if (error || !data) return
    const older = (data as Message[]).reverse()
    setMessages((prev) => [...older, ...prev])
    setHasMore(data.length === PAGE_SIZE)
  }, [hasMore, messages])

  const sendMessage = useCallback(
    async (body: string, replyToId?: string | null, isVanish = false) => {
      if (!supabase || !currentUserId) return
      const tempId = `temp-${Date.now()}`
      const optimistic: Message = {
        id: tempId,
        sender_id: currentUserId,
        body,
        created_at: new Date().toISOString(),
        delivered_at: null,
        read_at: null,
        reactions: {},
        reply_to: replyToId ?? null,
        is_vanish: isVanish,
        status: 'sending',
      }

      setMessages((prev) => [...prev, optimistic])

      const insertPayload: Record<string, unknown> = {
        sender_id: currentUserId,
        body,
        is_vanish: isVanish,
      }
      if (replyToId) {
        insertPayload.reply_to = replyToId
      }

      const { data, error } = await supabase
        .from('messages')
        .insert(insertPayload)
        .select()
        .single()

      if (error || !data) {
        return
      }

      const saved = data as Message
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...saved, status: 'delivered' } : m)),
      )
    },
    [currentUserId],
  )

  const editMessage = useCallback(async (id: string, newBody: string) => {
    const trimmed = newBody.trim()
    if (!trimmed) return
    const editedAt = new Date().toISOString()

    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, body: trimmed, edited_at: editedAt } : m,
      ),
    )

    if (supabase) {
      await supabase
        .from('messages')
        .update({ body: trimmed, edited_at: editedAt })
        .eq('id', id)
    }
  }, [])

  const unsendMessage = useCallback(async (id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
    if (supabase) {
      await supabase.from('messages').delete().eq('id', id)
    }
  }, [])

  const deleteForMe = useCallback(
    (id: string) => {
      setMessages((prev) => prev.filter((m) => m.id !== id))
      if (currentUserId) {
        const hidden = getHiddenIds(currentUserId)
        hidden.add(id)
        localStorage.setItem(
          `deleted_messages_${currentUserId}`,
          JSON.stringify([...hidden]),
        )
      }
    },
    [currentUserId],
  )

  const toggleReaction = useCallback(
    async (id: string, emoji: string) => {
      if (!currentUserId) return
      let nextReactions: Record<string, string> = {}

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m
          const current = { ...(m.reactions ?? {}) }
          if (current[currentUserId] === emoji) {
            delete current[currentUserId]
          } else {
            current[currentUserId] = emoji
          }
          nextReactions = current
          return { ...m, reactions: current }
        }),
      )

      if (supabase && !id.startsWith('temp-')) {
        await supabase
          .from('messages')
          .update({ reactions: nextReactions })
          .eq('id', id)
      }
    },
    [currentUserId],
  )

  const sendMedia = useCallback(
    async (file: File | Blob, mediaType: 'image' | 'audio', replyToId?: string | null) => {
      if (!supabase || !currentUserId) return
      const ext = mediaType === 'image' ? (file instanceof File ? file.name.split('.').pop() || 'jpg' : 'jpg') : 'webm'
      const path = `${currentUserId}/${Date.now()}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('chat-media')
        .upload(path, file, { contentType: file.type || (mediaType === 'image' ? 'image/jpeg' : 'audio/webm') })

      if (uploadError) return

      const { data: urlData } = supabase.storage.from('chat-media').getPublicUrl(path)
      const publicUrl = urlData.publicUrl

      const insertPayload: Record<string, unknown> = {
        sender_id: currentUserId,
        body: mediaType === 'image' ? 'Photo' : 'Audio message',
        media_url: publicUrl,
        media_type: mediaType,
      }
      if (replyToId) {
        insertPayload.reply_to = replyToId
      }

      const { data, error } = await supabase
        .from('messages')
        .insert(insertPayload)
        .select()
        .single()

      if (!error && data) {
        const saved = data as Message
        setMessages((prev) =>
          prev.some((m) => m.id === saved.id)
            ? prev
            : [...prev, { ...saved, status: 'delivered' }],
        )
      }
    },
    [currentUserId],
  )

  const togglePin = useCallback(async (id: string) => {
    let nextVal = false
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m
        nextVal = !m.is_pinned
        return { ...m, is_pinned: nextVal }
      }),
    )
    if (supabase && !id.startsWith('temp-')) {
      await supabase.from('messages').update({ is_pinned: nextVal }).eq('id', id)
    }
  }, [])

  const toggleStar = useCallback(async (id: string) => {
    let nextVal = false
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m
        nextVal = !m.is_starred
        return { ...m, is_starred: nextVal }
      }),
    )
    if (supabase && !id.startsWith('temp-')) {
      await supabase.from('messages').update({ is_starred: nextVal }).eq('id', id)
    }
  }, [])

  return {
    messages,
    hasMore,
    loading,
    loadMore,
    sendMessage,
    sendMedia,
    editMessage,
    unsendMessage,
    deleteForMe,
    toggleReaction,
    togglePin,
    toggleStar,
  }
}
