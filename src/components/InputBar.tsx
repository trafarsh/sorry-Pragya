import { useRef, useState, type KeyboardEvent, type ChangeEvent } from 'react'

interface InputBarProps {
  onSend: (text: string) => void
  onTyping?: () => void
  disabled?: boolean
}

export function InputBar({ onSend, onTyping, disabled = false }: InputBarProps) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const adjustHeight = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    // Up to 5 lines (~22px line-height * 5 + padding)
    const maxHeight = 120
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
  }

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value)
    adjustHeight()
    onTyping?.()
  }

  const handleSend = () => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends on desktop; on mobile (coarse pointer / touch), Enter makes a new line
    const isMobile = window.matchMedia('(pointer: coarse)').matches
    if (e.key === 'Enter' && !e.shiftKey && !isMobile) {
      e.preventDefault()
      handleSend()
    }
  }

  const hasText = text.trim().length > 0

  return (
    <div
      className="sticky bottom-0 z-20 flex items-end gap-2 px-3 py-2 bg-[var(--bg-header)] backdrop-blur-[20px] border-t-[0.5px] border-[var(--hairline)]"
      style={{
        paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
      }}
    >
      <div className="flex-1 flex items-end rounded-[20px] border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-1.5 min-h-[36px]">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="iMessage"
          disabled={disabled}
          className="w-full resize-none bg-transparent text-[16px] leading-[1.35] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none max-h-[120px]"
        />
      </div>

      {hasText && (
        <button
          type="button"
          onClick={handleSend}
          aria-label="Send message"
          className="flex items-center justify-center w-8 h-8 mb-[2px] rounded-full bg-[#0A84FF] text-white shrink-0 transition-transform active:scale-95 cursor-pointer"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 13V3M8 3L3.5 7.5M8 3L12.5 7.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  )
}
