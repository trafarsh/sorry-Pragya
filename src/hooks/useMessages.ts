import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Message } from '../types'

const PAGE_SIZE = 50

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
  const [loading, setLoading] = useState(true)

  // Initial load of latest 50 messages
  useEffect(() => {
    if (!supabase || !currentUserId) {
      setLoading(false)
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

  // Realtime subscription for INSERT and UPDATE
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
    async (body: string) => {
      if (!supabase || !currentUserId) return
      const tempId = `temp-${Date.now()}`
      const optimistic: Message = {
        id: tempId,
        sender_id: currentUserId,
        body,
        created_at: new Date().toISOString(),
        delivered_at: null,
        read_at: null,
        status: 'sending',
      }

      setMessages((prev) => [...prev, optimistic])

      const { data, error } = await supabase
        .from('messages')
        .insert({ sender_id: currentUserId, body })
        .select()
        .single()

      if (error || !data) {
        // Keep the message visible if Supabase insert fails (e.g., table not created yet)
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

  return {
    messages,
    hasMore,
    loading,
    loadMore,
    sendMessage,
    editMessage,
    unsendMessage,
    deleteForMe,
  }
}
