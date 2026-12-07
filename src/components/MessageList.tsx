import { useEffect, useMemo, useRef, useState } from 'react'
import type { Message } from '../types'
import { MessageBubble } from './MessageBubble'
import { TypingIndicator } from './TypingIndicator'

interface MessageListProps {
  messages: Message[]
  currentUserId: string
  isPartnerTyping: boolean
  hasMore?: boolean
  onLoadMore?: () => void
  onEdit?: (id: string, newBody: string) => void
  onUnsend?: (id: string) => void
  onDelete?: (id: string) => void
  onReply?: (message: Message) => void
  onReact?: (id: string, emoji: string) => void
  onPin?: (id: string) => void
  onStar?: (id: string) => void
  onImageClick?: (url: string) => void
}

function formatDateSeparator(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000)

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function isSameDay(a: string, b: string): boolean {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

function getStatusLabel(msg: Message): string {
  if (msg.status === 'sending') return 'Sending…'
  if (msg.read_at) return 'Read'
  if (msg.delivered_at || msg.status === 'delivered') return 'Delivered'
  return 'Delivered'
}

export function MessageList({
  messages,
  currentUserId,
  isPartnerTyping,
  hasMore = false,
  onLoadMore,
  onEdit,
  onUnsend,
  onDelete,
  onReply,
  onReact,
  onPin,
  onStar,
  onImageClick,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [showNewPill, setShowNewPill] = useState(false)
  const prevCountRef = useRef(messages.length)

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior })
    setShowNewPill(false)
  }

  // Initial scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'instant' })
  }, [])

  // Handle new messages arriving
  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      if (isNearBottom) {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      } else {
        setShowNewPill(true)
      }
    }
    prevCountRef.current = messages.length
  }, [messages.length, isNearBottom])

  const messageMap = useMemo(
    () => new Map(messages.map((m) => [m.id, m])),
    [messages],
  )

  const handleScroll = () => {
    const el = containerRef.current
    if (!el) return

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const near = distanceFromBottom < 100
    setIsNearBottom(near)
    if (near) setShowNewPill(false)

    if (el.scrollTop < 40 && hasMore && onLoadMore) {
      onLoadMore()
    }
  }

  // Find index of the latest sent message
  let lastSentIndex = -1
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].sender_id === currentUserId) {
      lastSentIndex = i
      break
    }
  }

  return (
    <div className="relative flex-1 overflow-hidden flex flex-col">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto no-scrollbar py-3 overscroll-contain"
      >
        {messages.map((msg, index) => {
          const prev = index > 0 ? messages[index - 1] : null
          const next = index < messages.length - 1 ? messages[index + 1] : null

          const showDate = !prev || !isSameDay(prev.created_at, msg.created_at)
          const isSent = msg.sender_id === currentUserId
          const isFirstInGroup = !prev || prev.sender_id !== msg.sender_id || showDate
          const nextShowsDate = next ? !isSameDay(msg.created_at, next.created_at) : false
          const isLastInGroup = !next || next.sender_id !== msg.sender_id || nextShowsDate

          return (
            <div key={msg.id}>
              {showDate && (
                <div className="flex justify-center my-3">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {formatDateSeparator(msg.created_at)}
                  </span>
                </div>
              )}

              <MessageBubble
                message={msg}
                isSent={isSent}
                isFirstInGroup={isFirstInGroup}
                isLastInGroup={isLastInGroup}
                replyToMessage={
                  msg.reply_to ? messageMap.get(msg.reply_to) ?? null : null
                }
                onEdit={onEdit}
                onUnsend={onUnsend}
                onDelete={onDelete}
                onReply={onReply}
                onReact={onReact}
                onPin={onPin}
                onStar={onStar}
                onImageClick={onImageClick}
              />

              {index === lastSentIndex && (
                <div className="flex justify-end px-4 mt-0.5">
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {getStatusLabel(msg)}
                  </span>
                </div>
              )}
            </div>
          )
        })}

        {isPartnerTyping && <TypingIndicator />}

        <div ref={bottomRef} className="h-1" />
      </div>

      {showNewPill ? (
        <button
          type="button"
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[var(--bg-header)] backdrop-blur-md border-[0.5px] border-[var(--hairline)] text-[12px] font-medium text-[#0A84FF] shadow-sm cursor-pointer"
        >
          ↓ New message
        </button>
      ) : !isNearBottom ? (
        <button
          type="button"
          onClick={() => scrollToBottom('smooth')}
          aria-label="Scroll to bottom"
          className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-[var(--bg-header)] backdrop-blur-md border-[0.5px] border-[var(--hairline)] text-[14px] font-medium text-[#0A84FF] shadow-sm cursor-pointer flex items-center justify-center"
        >
          ↓
        </button>
      ) : null}
    </div>
  )
}
