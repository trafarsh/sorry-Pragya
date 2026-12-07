interface ChatHeaderProps {
  name: string
  isOnline: boolean
  isTyping: boolean
  lastSeen?: string | null
  onSwitchUser?: () => void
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

export function ChatHeader({ name, isOnline, isTyping, lastSeen, onSwitchUser }: ChatHeaderProps) {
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
      <div className="flex flex-col min-w-0">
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
    </header>
  )
}
