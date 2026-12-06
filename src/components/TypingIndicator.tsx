export function TypingIndicator() {
  return (
    <div className="flex justify-start mt-[10px] px-3 animate-message-in">
      <div className="relative flex items-center gap-1.5 px-3.5 py-2.5 rounded-[18px] bg-[var(--bubble-received)]">
        <span className="w-2 h-2 rounded-full bg-[var(--text-secondary)] typing-dot-1" />
        <span className="w-2 h-2 rounded-full bg-[var(--text-secondary)] typing-dot-2" />
        <span className="w-2 h-2 rounded-full bg-[var(--text-secondary)] typing-dot-3" />
      </div>
    </div>
  )
}
