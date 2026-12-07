import { useEffect, useRef } from 'react'
import type { CallState, CallType } from '../hooks/useCall'

interface CallOverlayProps {
  partnerName: string
  callState: CallState
  callType: CallType
  isMuted: boolean
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  onAccept: () => void
  onEnd: () => void
  onToggleMute: () => void
}

export function CallOverlay({
  partnerName,
  callState,
  callType,
  isMuted,
  localStream,
  remoteStream,
  onAccept,
  onEnd,
  onToggleMute,
}: CallOverlayProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const remoteAudioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
    }
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream
    }
  }, [remoteStream])

  if (callState === 'idle') return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/95 text-white p-6">
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {callType === 'video' && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
      )}

      {callType === 'video' && localStream && (
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="absolute top-12 right-4 w-24 h-36 rounded-2xl object-cover border border-white/20 shadow-lg z-10"
        />
      )}

      <div className="relative z-10 flex flex-col items-center mt-12 text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-b from-[#9AA8D6] to-[#7B8AC4] flex items-center justify-center text-3xl font-semibold mb-3">
          {partnerName.charAt(0).toUpperCase()}
        </div>
        <h2 className="text-2xl font-semibold">{partnerName}</h2>
        <p className="text-sm text-white/70 mt-1">
          {callState === 'calling' && 'Calling…'}
          {callState === 'ringing' && `Incoming ${callType} call…`}
          {callState === 'connected' && 'Connected'}
        </p>
      </div>

      <div className="relative z-10 flex items-center gap-6 mb-10">
        {callState === 'ringing' ? (
          <>
            <button
              type="button"
              onClick={onEnd}
              className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-sm font-semibold cursor-pointer active:scale-95"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center text-sm font-semibold cursor-pointer active:scale-95"
            >
              Accept
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onToggleMute}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-xs font-medium cursor-pointer active:scale-95 ${
                isMuted ? 'bg-white text-black' : 'bg-white/20 text-white'
              }`}
            >
              {isMuted ? 'Unmute' : 'Mute'}
            </button>
            <button
              type="button"
              onClick={onEnd}
              className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-sm font-semibold cursor-pointer active:scale-95"
            >
              End
            </button>
          </>
        )}
      </div>
    </div>
  )
}
