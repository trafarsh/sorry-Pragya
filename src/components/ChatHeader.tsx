interface ChatHeaderProps {
  name: string
  isOnline: boolean
  isTyping: boolean
  lastSeen?: string | null
  isVanish?: boolean
  onSwitchUser?: () => void
  onAudioCall?: () => void
  onVideoCall?: () => void
  onToggleSearch?: () => void
  onOpenMedia?: () => void
  onToggleVanish?: () => void
  onCycleTheme?: () => void
}

function formatLastSeen(iso?: string | null): string {
  if (!iso) return 'offline'
  const date = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)

  if (diffMins < 1) return 'last seen just now'
  if (diffMins < 60) return `last seen ${diffMins}m ago`
  return `last seen ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
}

export function ChatHeader({
  name,
  isOnline,
  isTyping,
  lastSeen,
  isVanish = false,
  onSwitchUser,
  onAudioCall,
  onVideoCall,
  onToggleSearch,
  onOpenMedia,
  onToggleVanish,
  onCycleTheme,
}: ChatHeaderProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const statusText = isTyping
    ? 'typing…'
    : isOnline
      ? 'online'
      : formatLastSeen(lastSeen)

  return (
    <header
      className="sticky top-0 z-20 flex items-center gap-2.5 px-3 border-b-[0.5px] border-[var(--hairline)] bg-[var(--bg-header)] backdrop-blur-[20px]"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        height: 'calc(56px + env(safe-area-inset-top))',
      }}
    >
      {/* iOS back chevron (switch user) */}
      <button
        type="button"
        onClick={onSwitchUser}
        aria-label="Switch user"
        className="flex items-center justify-center w-8 h-8 text-[#0A84FF] select-none cursor-pointer active:opacity-60"
      >
        <svg width="12" height="20" viewBox="0 0 12 20" fill="none">
          <path
            d="M10.5 1.5L2 10L10.5 18.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Avatar */}
      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-b from-[#9AA8D6] to-[#7B8AC4] text-white font-semibold text-[16px] shrink-0 select-none">
        {initial}
      </div>

      {/* Name & Status */}
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[16px] font-semibold leading-tight text-[var(--text-primary)] truncate">
          {name}
        </span>
        <span
          className={`text-[12px] leading-tight truncate ${
            isTyping ? 'text-[#0A84FF]' : 'text-[var(--text-secondary)]'
          }`}
        >
          {statusText}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onToggleSearch}
          aria-label="Search messages"
          title="Search"
          className="flex items-center justify-center w-8 h-8 rounded-full text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onOpenMedia}
          aria-label="Shared media"
          title="Shared Media & Starred"
          className="flex items-center justify-center w-8 h-8 rounded-full text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="2" />
            <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
            <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onToggleVanish}
          aria-label="Vanish mode"
          title="Vanish Mode"
          className={`flex items-center justify-center w-8 h-8 rounded-full text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95 ${
            isVanish ? 'bg-[#0A84FF]/20' : ''
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2a7 7 0 0 0-7 7v11l2.5-2 2.5 2 2-2 2 2 2.5-2 2.5 2V9a7 7 0 0 0-7-7z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="9.5" cy="10" r="1" fill="currentColor" />
            <circle cx="14.5" cy="10" r="1" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onCycleTheme}
          aria-label="Change theme"
          title="Chat Theme"
          className="flex items-center justify-center w-8 h-8 rounded-full text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <circle cx="9" cy="10" r="1.2" fill="currentColor" />
            <circle cx="15" cy="10" r="1.2" fill="currentColor" />
            <circle cx="12" cy="15" r="1.2" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onAudioCall}
          aria-label="Audio call"
          className="flex items-center justify-center w-8 h-8 rounded-full text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={onVideoCall}
          aria-label="Video call"
          className="flex items-center justify-center w-8 h-8 rounded-full text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer active:scale-95"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M23 7l-7 5 7 5V7z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="1"
              y="5"
              width="15"
              height="14"
              rx="2"
              ry="2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </header>
  )
}
