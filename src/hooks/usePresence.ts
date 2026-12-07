import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

export function usePresence(currentUserId: string | null) {
  const [isPartnerOnline, setIsPartnerOnline] = useState(false)
  const [isPartnerTyping, setIsPartnerTyping] = useState(false)
  const typingTimeoutRef = useRef<number | null>(null)
  const lastTypingSentRef = useRef<number>(0)
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null)

  const partnerName = currentUserId === 'arshad' ? 'Pragya' : 'Arshad'

  // Presence & typing broadcast channel
  useEffect(() => {
    if (!supabase || !currentUserId) return
    const client = supabase

    const channel = client.channel('chat', {
      config: { presence: { key: currentUserId } },
    })
    channelRef.current = channel

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const otherKeys = Object.keys(state).filter((k) => k !== currentUserId)
        setIsPartnerOnline(otherKeys.length > 0)
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.userId === currentUserId) return
        setIsPartnerTyping(true)
        if (typingTimeoutRef.current !== null) {
          clearTimeout(typingTimeoutRef.current)
        }
        typingTimeoutRef.current = window.setTimeout(() => {
          setIsPartnerTyping(false)
        }, 2500)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ online_at: new Date().toISOString() })
        }
      })

    return () => {
      if (typingTimeoutRef.current !== null) {
        clearTimeout(typingTimeoutRef.current)
      }
      client.removeChannel(channel)
      channelRef.current = null
    }
  }, [currentUserId])

  const sendTyping = useCallback(() => {
    if (!channelRef.current || !currentUserId) return
    const now = Date.now()
    if (now - lastTypingSentRef.current < 1500) return
    lastTypingSentRef.current = now
    channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: currentUserId },
    })
  }, [currentUserId])

  return {
    partnerName,
    partnerLastSeen: null,
    isPartnerOnline,
    isPartnerTyping,
    sendTyping,
  }
}
