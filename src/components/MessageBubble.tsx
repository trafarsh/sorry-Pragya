import { useState, useRef } from 'react'
import type { Message } from '../types'

interface MessageBubbleProps {
  message: Message
  isSent: boolean
  isLastInGroup: boolean
  isFirstInGroup: boolean
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function MessageBubble({
  message,
  isSent,
  isLastInGroup,
  isFirstInGroup,
}: MessageBubbleProps) {
  const [showTimestamp, setShowTimestamp] = useState(false)
  const longPressTimer = useRef<number | null>(null)

  const handleTouchStart = () => {
    longPressTimer.current = window.setTimeout(() => {
      setShowTimestamp((prev) => !prev)
    }, 400)
  }

  const handleTouchEnd = () => {
    if (longPressTimer.current !== null) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  return (
    <div
      className={`group flex flex-col ${isSent ? 'items-end' : 'items-start'} ${
        isFirstInGroup ? 'mt-[10px]' : 'mt-[2px]'
      } px-3 animate-message-in`}
    >
      <div
        onMouseEnter={() => setShowTimestamp(true)}
        onMouseLeave={() => setShowTimestamp(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className={`relative max-w-[75%] px-3.5 py-2 rounded-[18px] text-[16px] leading-[1.35] break-words whitespace-pre-wrap select-text ${
          isSent
            ? 'bg-[var(--bubble-sent)] text-white'
            : 'bg-[var(--bubble-received)] text-[var(--text-primary)]'
        }`}
      >
        {message.body}

        {/* iOS-style tail on the last bubble of a group */}
        {isLastInGroup && (
          <svg
            width="12"
            height="16"
            viewBox="0 0 12 16"
            fill="none"
            className={`absolute bottom-0 ${
              isSent ? '-right-[5px] text-[var(--bubble-sent)]' : '-left-[5px] text-[var(--bubble-received)] scale-x-[-1]'
            }`}
            aria-hidden="true"
          >
            <path
              d="M0 16C4.5 16 8.5 13.5 10.5 9.5C11.2 8.1 11.5 6.5 11.5 4.5V0C11.5 5.5 8 11 0 16Z"
              fill="currentColor"
            />
          </svg>
        )}
      </div>

      {showTimestamp && (
        <span className="mt-0.5 px-1 text-[11px] text-[var(--text-secondary)]">
          {formatTime(message.created_at)}
        </span>
      )}
    </div>
  )
}
