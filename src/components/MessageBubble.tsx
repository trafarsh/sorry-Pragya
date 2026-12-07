import { memo, useEffect, useRef, useState } from 'react'
import type { Message } from '../types'

const TAPBACKS = ['❤️', '👍', '👎', '😂', '‼️', '❓'] as const

interface MessageBubbleProps {
  message: Message
  isSent: boolean
  isLastInGroup: boolean
  isFirstInGroup: boolean
  replyToMessage?: Message | null
  onEdit?: (id: string, newBody: string) => void
  onUnsend?: (id: string) => void
  onDelete?: (id: string) => void
  onReply?: (message: Message) => void
  onReact?: (id: string, emoji: string) => void
  onPin?: (id: string) => void
  onStar?: (id: string) => void
  onImageClick?: (url: string) => void
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function AudioPlayer({ src, isSent }: { src: string; isSent: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    const onTime = () => {
      if (el.duration) setProgress((el.currentTime / el.duration) * 100)
    }
    const onLoaded = () => {
      if (Number.isFinite(el.duration)) setDuration(el.duration)
    }
    const onEnded = () => {
      setPlaying(false)
      setProgress(0)
    }
    el.addEventListener('timeupdate', onTime)
    el.addEventListener('loadedmetadata', onLoaded)
    el.addEventListener('ended', onEnded)
    return () => {
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('loadedmetadata', onLoaded)
      el.removeEventListener('ended', onEnded)
    }
  }, [])

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation()
    const el = audioRef.current
    if (!el) return
    if (playing) {
      el.pause()
      setPlaying(false)
    } else {
      el.play().catch(() => {})
      setPlaying(true)
    }
  }

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60)
    const secs = Math.floor(s % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex items-center gap-2.5 min-w-[180px] py-0.5"
    >
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause audio' : 'Play audio'}
        className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 cursor-pointer active:scale-95 ${
          isSent ? 'bg-white text-[#0A84FF]' : 'bg-[#0A84FF] text-white'
        }`}
      >
        {playing ? (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <rect x="2" y="1.5" width="3" height="9" rx="1" />
            <rect x="7" y="1.5" width="3" height="9" rx="1" />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <path d="M3 1.8v8.4a.5.5 0 0 0 .76.43l6.8-4.2a.5.5 0 0 0 0-.86l-6.8-4.2A.5.5 0 0 0 3 1.8z" />
          </svg>
        )}
      </button>
      <div className="flex-1 flex flex-col gap-1">
        <div className="h-1.5 w-full rounded-full bg-current/20 overflow-hidden">
          <div
            className="h-full rounded-full bg-current transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-[10px] opacity-75 leading-none">
          {duration > 0 ? formatSec(duration) : 'Audio'}
        </span>
      </div>
    </div>
  )
}

function renderBodyWithLinks(text: string, isSent: boolean) {
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const parts = text.split(urlRegex)
  return parts.map((part, idx) => {
    if (urlRegex.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`underline break-all ${
            isSent ? 'text-white' : 'text-[#0A84FF]'
          }`}
        >
          {part}
        </a>
      )
    }
    return part
  })
}

export const MessageBubble = memo(function MessageBubble({
  message,
  isSent,
  isLastInGroup,
  isFirstInGroup,
  replyToMessage,
  onEdit,
  onUnsend,
  onDelete,
  onReply,
  onReact,
  onPin,
  onStar,
  onImageClick,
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

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.body).catch(() => {})
    setMenuOpen(false)
  }

  const reactionEntries = Object.values(message.reactions ?? {})

  return (
    <div
      className={`group relative flex flex-col ${menuOpen ? 'z-50' : 'z-0'} ${
        isSent ? 'items-end' : 'items-start'
      } ${isFirstInGroup ? 'mt-[10px]' : 'mt-[2px]'} ${
        reactionEntries.length > 0 ? 'mt-3.5 mb-1.5' : ''
      } px-3 animate-message-in`}
    >
      {replyToMessage && (
        <div
          className={`mb-1 px-3 py-1 rounded-[12px] text-[12px] max-w-[70%] truncate border-[0.5px] border-[var(--hairline)] ${
            isSent
              ? 'bg-[#0A84FF]/15 text-[var(--text-secondary)]'
              : 'bg-[var(--bubble-received)]/60 text-[var(--text-secondary)]'
          }`}
        >
          Replying to: {replyToMessage.body}
        </div>
      )}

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
            onDoubleClick={(e) => {
              e.stopPropagation()
              setMenuOpen(false)
              onReact?.(message.id, '❤️')
            }}
            onMouseEnter={() => setShowTimestamp(true)}
            onMouseLeave={() => setShowTimestamp(false)}
            onContextMenu={(e) => {
              e.preventDefault()
              setMenuOpen((prev) => !prev)
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            className={`relative rounded-[22px] text-[15px] leading-[1.35] break-words whitespace-pre-wrap select-text cursor-pointer ${
              message.media_type === 'image' ? 'p-1' : 'px-3.5 py-2'
            } ${
              isSent
                ? 'text-white'
                : 'bg-[var(--bubble-received)] text-[var(--text-primary)]'
            }`}
            style={isSent ? { background: 'var(--bubble-sent)' } : undefined}
          >
            {message.media_type === 'image' && message.media_url ? (
              <img
                src={message.media_url}
                alt="Shared photo"
                onClick={(e) => {
                  e.stopPropagation()
                  onImageClick?.(message.media_url!)
                }}
                className="max-w-[220px] rounded-[12px] object-cover cursor-zoom-in"
              />
            ) : message.media_type === 'audio' && message.media_url ? (
              <AudioPlayer src={message.media_url} isSent={isSent} />
            ) : (
              renderBodyWithLinks(message.body, isSent)
            )}

            {/* Tapback reactions badge */}
            {reactionEntries.length > 0 && (
              <div
                className={`absolute -top-2.5 ${
                  isSent ? '-left-2' : '-right-2'
                } flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--bg-primary)] border border-[var(--hairline)] shadow-sm text-[12px] leading-none`}
              >
                {reactionEntries.map((emoji, i) => (
                  <span key={`${emoji}-${i}`}>{emoji}</span>
                ))}
              </div>
            )}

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

      {(showTimestamp || message.edited_at || message.is_pinned || message.is_starred || message.is_vanish) && !isEditing && (
        <span className="mt-0.5 px-1 text-[11px] text-[var(--text-secondary)]">
          {message.is_vanish ? '👻 ' : ''}
          {message.is_pinned ? '📌 ' : ''}
          {message.is_starred ? '⭐ ' : ''}
          {message.edited_at ? 'Edited · ' : ''}
          {showTimestamp ? formatTime(message.created_at) : ''}
        </span>
      )}

      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen(false)
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[320px] rounded-[20px] bg-[var(--bg-primary)] border border-[var(--hairline)] shadow-2xl overflow-hidden"
          >
            {/* Tapback bar */}
            <div className="flex items-center justify-between px-3 py-2.5 border-b-[0.5px] border-[var(--hairline)]">
              {TAPBACKS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onReact?.(message.id, emoji)
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/15 text-[16px] transition-transform active:scale-125 cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="flex flex-col py-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuOpen(false)
                  onReply?.(message)
                }}
                className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
              >
                Reply
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuOpen(false)
                  onPin?.(message.id)
                }}
                className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
              >
                {message.is_pinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuOpen(false)
                  onStar?.(message.id)
                }}
                className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
              >
                {message.is_starred ? 'Unstar' : 'Star'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleCopy()
                }}
                className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
              >
                Copy
              </button>
              {isSent && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpen(false)
                      setEditText(message.body)
                      setIsEditing(true)
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpen(false)
                      onUnsend?.(message.id)
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-red-500 hover:bg-black/5 dark:hover:bg-white/10 border-b-[0.5px] border-[var(--hairline)] cursor-pointer"
                  >
                    Unsend
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuOpen(false)
                  onDelete?.(message.id)
                }}
                className="w-full px-4 py-2.5 text-left text-[14px] font-medium text-red-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})
