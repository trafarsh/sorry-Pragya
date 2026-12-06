import { useState, useRef } from 'react'
import type { Message } from '../types'

interface MessageBubbleProps {
  message: Message
  isSent: boolean
  isLastInGroup: boolean
  isFirstInGroup: boolean
  onEdit?: (id: string, newBody: string) => void
  onUnsend?: (id: string) => void
  onDelete?: (id: string) => void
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
  onEdit,
  onUnsend,
  onDelete,
}: MessageBubbleProps) {
  const [showTimestamp, setShowTimestamp] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(message.body)
  const longPressTimer = useRef<number | null>(null)

  const handleTouchStart = () => {
    longPressTimer.current = window.setTimeout(() => {
      setMenuOpen(true)
    }, 450)
  }

  const handleTouchEnd = () => {
    if (longPressTimer.current !== null) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  const handleSaveEdit = () => {
    const trimmed = editText.trim()
    if (trimmed && trimmed !== message.body) {
      onEdit?.(message.id, trimmed)
    }
    setIsEditing(false)
  }

  return (
    <div
      className={`group relative flex flex-col ${menuOpen ? 'z-50' : 'z-0'} ${
        isSent ? 'items-end' : 'items-start'
      } ${isFirstInGroup ? 'mt-[10px]' : 'mt-[2px]'} px-3 animate-message-in`}
    >
      {isEditing ? (
        <div className="flex flex-col gap-1.5 max-w-[75%] w-full items-end">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSaveEdit()
              } else if (e.key === 'Escape') {
                setEditText(message.body)
                setIsEditing(false)
              }
            }}
            rows={2}
            autoFocus
            className="w-full px-3.5 py-2 rounded-[18px] border border-[#0A84FF] bg-[var(--input-bg)] text-[var(--text-primary)] text-[16px] leading-[1.35] focus:outline-none resize-none"
          />
          <div className="flex gap-2 text-[12px]">
            <button
              type="button"
              onClick={() => {
                setEditText(message.body)
                setIsEditing(false)
              }}
              className="px-2.5 py-1 rounded-full text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="px-3 py-1 rounded-full bg-[#0A84FF] text-white font-medium cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`flex items-center gap-1.5 max-w-[85%] ${
            isSent ? 'flex-row' : 'flex-row-reverse'
          }`}
        >
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Message actions"
            className="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity px-1.5 py-1 rounded-full text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10 text-[13px] leading-none cursor-pointer shrink-0"
          >
            •••
          </button>

          <div
            onClick={() => setMenuOpen((prev) => !prev)}
            onMouseEnter={() => setShowTimestamp(true)}
            onMouseLeave={() => setShowTimestamp(false)}
            onContextMenu={(e) => {
              e.preventDefault()
              setMenuOpen((prev) => !prev)
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            className={`relative px-3.5 py-2 rounded-[18px] text-[16px] leading-[1.35] break-words whitespace-pre-wrap select-text ${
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
                  isSent
                    ? '-right-[5px] text-[var(--bubble-sent)]'
                    : '-left-[5px] text-[var(--bubble-received)] scale-x-[-1]'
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
        </div>
      )}

      {(showTimestamp || message.edited_at) && !isEditing && (
        <span className="mt-0.5 px-1 text-[11px] text-[var(--text-secondary)]">
          {message.edited_at ? 'Edited · ' : ''}
          {showTimestamp ? formatTime(message.created_at) : ''}
        </span>
      )}

      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setMenuOpen(false)}
          />
          <div
            className={`absolute z-40 top-full mt-1.5 min-w-[140px] rounded-[14px] bg-[var(--bg-header)] backdrop-blur-xl border-[0.5px] border-[var(--hairline)] shadow-lg overflow-hidden ${
              isSent ? 'right-3' : 'left-3'
            }`}
          >
            {isSent && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setEditText(message.body)
                    setIsEditing(true)
                  }}
                  className="w-full px-4 py-2.5 text-left text-[14px] text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onUnsend?.(message.id)
                  }}
                  className="w-full px-4 py-2.5 text-left text-[14px] text-red-500 hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
                >
                  Unsend
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                onDelete?.(message.id)
              }}
              className="w-full px-4 py-2.5 text-left text-[14px] text-red-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  )
}
