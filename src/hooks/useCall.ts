import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

export type CallType = 'audio' | 'video'
export type CallState = 'idle' | 'calling' | 'ringing' | 'connected'

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

export function useCall(currentUserId: string | null) {
  const [callState, setCallState] = useState<CallState>('idle')
  const [callType, setCallType] = useState<CallType>('audio')
  const [isMuted, setIsMuted] = useState(false)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)

  const pcRef = useRef<RTCPeerConnection | null>(null)
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null)
  const pendingOfferRef = useRef<{ sdp: RTCSessionDescriptionInit; type: CallType } | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)

  const cleanup = useCallback(() => {
    pcRef.current?.close()
    pcRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    setLocalStream(null)
    setRemoteStream(null)
    setIsMuted(false)
    setCallState('idle')
    pendingOfferRef.current = null
  }, [])

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS)
    const remote = new MediaStream()
    setRemoteStream(remote)

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => {
        remote.addTrack(track)
      })
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && channelRef.current && currentUserId) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'ice-candidate',
          payload: { from: currentUserId, candidate: event.candidate },
        })
      }
    }

    pcRef.current = pc
    return pc
  }, [currentUserId])

  useEffect(() => {
    if (!supabase || !currentUserId) return
    const client = supabase

    const channel = client.channel('call-signaling')
    channelRef.current = channel

    channel
      .on('broadcast', { event: 'call-offer' }, ({ payload }) => {
        if (payload?.from === currentUserId) return
        pendingOfferRef.current = { sdp: payload.sdp, type: payload.callType }
        setCallType(payload.callType)
        setCallState('ringing')
      })
      .on('broadcast', { event: 'call-answer' }, async ({ payload }) => {
        if (payload?.from === currentUserId || !pcRef.current) return
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp))
        setCallState('connected')
      })
      .on('broadcast', { event: 'ice-candidate' }, async ({ payload }) => {
        if (payload?.from === currentUserId || !pcRef.current || !payload?.candidate) return
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate))
        } catch {
          // ignore stale candidate
        }
      })
      .on('broadcast', { event: 'call-end' }, ({ payload }) => {
        if (payload?.from === currentUserId) return
        cleanup()
      })
      .subscribe()

    return () => {
      client.removeChannel(channel)
      channelRef.current = null
    }
  }, [currentUserId, cleanup])

  const startCall = useCallback(
    async (type: CallType) => {
      if (!channelRef.current || !currentUserId) return
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === 'video',
        })
        localStreamRef.current = stream
        setLocalStream(stream)
        setCallType(type)
        setCallState('calling')

        const pc = createPeerConnection()
        stream.getTracks().forEach((track) => pc.addTrack(track, stream))

        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)

        channelRef.current.send({
          type: 'broadcast',
          event: 'call-offer',
          payload: { from: currentUserId, sdp: offer, callType: type },
        })
      } catch {
        cleanup()
      }
    },
    [currentUserId, createPeerConnection, cleanup],
  )

  const acceptCall = useCallback(async () => {
    const pending = pendingOfferRef.current
    if (!pending || !channelRef.current || !currentUserId) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: pending.type === 'video',
      })
      localStreamRef.current = stream
      setLocalStream(stream)

      const pc = createPeerConnection()
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))

      await pc.setRemoteDescription(new RTCSessionDescription(pending.sdp))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)

      channelRef.current.send({
        type: 'broadcast',
        event: 'call-answer',
        payload: { from: currentUserId, sdp: answer },
      })
      setCallState('connected')
    } catch {
      cleanup()
    }
  }, [currentUserId, createPeerConnection, cleanup])

  const endCall = useCallback(() => {
    if (channelRef.current && currentUserId) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'call-end',
        payload: { from: currentUserId },
      })
    }
    cleanup()
  }, [currentUserId, cleanup])

  const toggleMute = useCallback(() => {
    const next = !isMuted
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next
    })
    setIsMuted(next)
  }, [isMuted])

  return {
    callState,
    callType,
    isMuted,
    localStream,
    remoteStream,
    startCall,
    acceptCall,
    endCall,
    toggleMute,
  }
}
