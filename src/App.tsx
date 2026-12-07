import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useMessages } from './hooks/useMessages'
import { usePresence } from './hooks/usePresence'
import { ChatHeader } from './components/ChatHeader'
import { MessageList } from './components/MessageList'
import { InputBar } from './components/InputBar'
import type { Message } from './types'

type UserId = 'arshad' | 'pragya'

const STORAGE_KEY = 'chat_user_id'

export default function App() {
  const [currentUserId, setCurrentUserId] = useState<UserId | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'arshad' || saved === 'pragya' ? saved : null
  })

  const selectUser = (id: UserId) => {
    localStorage.setItem(STORAGE_KEY, id)
    setCurrentUserId(id)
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

  if (!currentUserId) {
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
      />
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
        onTyping={sendTyping}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />
    </div>
  )
}
