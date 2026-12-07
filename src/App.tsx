import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useMessages } from './hooks/useMessages'
import { usePresence } from './hooks/usePresence'
import { useCall } from './hooks/useCall'
import { ChatHeader } from './components/ChatHeader'
import { MessageList } from './components/MessageList'
import { InputBar } from './components/InputBar'
import { CallOverlay } from './components/CallOverlay'
import { InstallBanner } from './components/InstallBanner'
import type { Message } from './types'

type UserId = 'arshad' | 'pragya'

const STORAGE_KEY = 'chat_user_id'

export default function App() {
  const [currentUserId, setCurrentUserId] = useState<UserId | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'arshad' || saved === 'pragya' ? saved : null
  })
  const [askPragyaEmail, setAskPragyaEmail] = useState(false)
  const [pragyaEmail, setPragyaEmail] = useState('')

  const selectUser = (id: UserId) => {
    if (id === 'pragya' && !localStorage.getItem('pragya_email_done')) {
      setAskPragyaEmail(true)
      return
    }
    localStorage.setItem(STORAGE_KEY, id)
    setCurrentUserId(id)
  }

  const handlePragyaContinue = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = pragyaEmail.trim()
    if (trimmed && supabase) {
      await supabase
        .from('profiles')
        .update({ email: trimmed })
        .eq('id', 'pragya')
      supabase.functions
        .invoke('notify-telegram-', {
          body: { event: 'email', userId: 'pragya', email: trimmed },
        })
        .catch(() => {})
    }
    localStorage.setItem('pragya_email_done', '1')
    localStorage.setItem(STORAGE_KEY, 'pragya')
    setAskPragyaEmail(false)
    setCurrentUserId('pragya')
  }

  useEffect(() => {
    if (currentUserId === 'pragya' && supabase) {
      supabase.functions
        .invoke('notify-telegram-', {
          body: { event: 'opened', userId: 'pragya' },
        })
        .catch(() => {})
    }
  }, [currentUserId])

  const [replyingTo, setReplyingTo] = useState<Message | null>(null)

  const {
    messages,
    hasMore,
    loadMore,
    sendMessage,
    sendMedia,
    editMessage,
    unsendMessage,
    deleteForMe,
    toggleReaction,
  } = useMessages(currentUserId)
  const {
    partnerName,
    partnerLastSeen,
    isPartnerOnline,
    isPartnerTyping,
    sendTyping,
  } = usePresence(currentUserId)
  const {
    callState,
    callType,
    isMuted,
    localStream,
    remoteStream,
    startCall,
    acceptCall,
    endCall,
    toggleMute,
  } = useCall(currentUserId)

  if (!currentUserId) {
    if (askPragyaEmail) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 bg-[var(--bg-primary)]">
          <form
            onSubmit={handlePragyaContinue}
            className="w-full max-w-[340px] flex flex-col gap-4 text-center"
          >
            <div>
              <h1 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)]">
                Hi Pragya
              </h1>
              <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
                Enter your email
              </p>
            </div>
            <input
              type="email"
              value={pragyaEmail}
              onChange={(e) => setPragyaEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-4 py-3 rounded-[14px] border border-[var(--input-border)] bg-[var(--input-bg)] text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#0A84FF]"
            />
            <button
              type="submit"
              className="w-full py-3.5 rounded-[14px] bg-[#0A84FF] text-white font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer"
            >
              Continue
            </button>
          </form>
        </div>
      )
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 bg-[var(--bg-primary)]">
        <div className="w-full max-w-[340px] flex flex-col gap-5 text-center">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-[var(--text-primary)]">
              Sorry Pragya
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              Who are you?
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => selectUser('arshad')}
              className="w-full py-3.5 rounded-[14px] bg-[#0A84FF] text-white font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer"
            >
              Arshad
            </button>
            <button
              type="button"
              onClick={() => selectUser('pragya')}
              className="w-full py-3.5 rounded-[14px] bg-[var(--bubble-received)] text-[var(--text-primary)] font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer"
            >
              Pragya
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-[480px] mx-auto h-[100dvh] flex flex-col bg-[var(--bg-primary)] sm:border-x sm:border-[var(--hairline)]">
      <ChatHeader
        name={partnerName}
        isOnline={isPartnerOnline}
        isTyping={isPartnerTyping}
        lastSeen={partnerLastSeen}
        onSwitchUser={() => {
          localStorage.removeItem(STORAGE_KEY)
          setCurrentUserId(null)
        }}
        onAudioCall={() => startCall('audio')}
        onVideoCall={() => startCall('video')}
      />
      <InstallBanner />
      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        isPartnerTyping={isPartnerTyping}
        hasMore={hasMore}
        onLoadMore={loadMore}
        onEdit={editMessage}
        onUnsend={unsendMessage}
        onDelete={deleteForMe}
        onReply={(msg) => setReplyingTo(msg)}
        onReact={toggleReaction}
      />
      <InputBar
        onSend={(text) => {
          sendMessage(text, replyingTo?.id ?? null)
          setReplyingTo(null)
        }}
        onSendMedia={(file, mediaType) => {
          sendMedia(file, mediaType, replyingTo?.id ?? null)
          setReplyingTo(null)
        }}
        onTyping={sendTyping}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />
      <CallOverlay
        partnerName={partnerName}
        callState={callState}
        callType={callType}
        isMuted={isMuted}
        localStream={localStream}
        remoteStream={remoteStream}
        onAccept={acceptCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
      />
    </div>
  )
}
