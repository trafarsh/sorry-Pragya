import { useRef, useState, type KeyboardEvent, type ChangeEvent } from 'react'
import type { Message } from '../types'

interface InputBarProps {
  onSend: (text: string) => void
  onSendMedia?: (file: File | Blob, mediaType: 'image' | 'audio') => void
  onTyping?: () => void
  disabled?: boolean
  replyingTo?: Message | null
  onCancelReply?: () => void
}

export function InputBar({
  onSend,
  onSendMedia,
  onTyping,
  disabled = false,
  replyingTo,
  onCancelReply,
}: InputBarProps) {
  const [text, setText] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const adjustHeight = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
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
    const isMobile = window.matchMedia('(pointer: coarse)').matches
    if (e.key === 'Enter' && !e.shiftKey && !isMobile) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleImagePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && onSendMedia) {
      onSendMedia(file, 'image')
    }
    e.target.value = ''
  }

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data)
      }
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        if (blob.size > 0) {
          onSendMedia?.(blob, 'audio')
        }
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
    } catch {
      // Microphone permission denied
    }
  }

  const hasText = text.trim().length > 0

  return (
    <div
      className="sticky bottom-0 z-20 flex flex-col bg-[var(--bg-header)] backdrop-blur-[20px] border-t-[0.5px] border-[var(--hairline)]"
      style={{
        paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
      }}
    >
      {replyingTo && (
        <div className="flex items-center justify-between px-4 py-1.5 border-b-[0.5px] border-[var(--hairline)] text-[12px] text-[var(--text-secondary)]">
          <span className="truncate pr-2">
            Replying to:{' '}
            <strong className="font-medium text-[var(--text-primary)]">
              {replyingTo.body}
            </strong>
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="text-[14px] px-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex items-end gap-2 px-3 pt-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Share image"
          className="flex items-center justify-center w-8 h-8 mb-[2px] rounded-full bg-[var(--bubble-received)] text-[var(--text-secondary)] shrink-0 cursor-pointer active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 3V13M3 8H13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="flex-1 flex items-end rounded-[20px] border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-1.5 min-h-[36px] focus-within:border-[#0A84FF] transition-colors">
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={isRecording ? 'Recording audio…' : 'iMessage'}
            disabled={disabled || isRecording}
            className="w-full resize-none bg-transparent text-[16px] leading-[1.35] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none max-h-[120px]"
          />
        </div>

        {hasText ? (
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
        ) : (
          <button
            type="button"
            onClick={toggleRecording}
            aria-label={isRecording ? 'Stop recording' : 'Record audio'}
            className={`flex items-center justify-center w-8 h-8 mb-[2px] rounded-full shrink-0 transition-transform active:scale-95 cursor-pointer ${
              isRecording
                ? 'bg-red-500 text-white animate-pulse'
                : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="9" y="2" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="2" />
              <path
                d="M5 10V11C5 14.866 8.13401 18 12 18C15.866 18 19 14.866 19 11V10M12 18V22M8 22H16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
