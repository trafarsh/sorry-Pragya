import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [showIosHint, setShowIosHint] = useState(false)
  const [dismissed, setDismissed] = useState(() =>
    Boolean(localStorage.getItem('install_banner_dismissed')),
  )

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true

    if (isStandalone || dismissed) return

    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent)
    if (isIos) {
      setShowIosHint(true)
      return
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [dismissed])

  if (dismissed || (!deferredPrompt && !showIosHint)) return null

  const handleDismiss = () => {
    localStorage.setItem('install_banner_dismissed', '1')
    setDismissed(true)
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    handleDismiss()
  }

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0A84FF]/10 border-b-[0.5px] border-[var(--hairline)] text-[13px]">
      <span className="text-[var(--text-primary)] truncate">
        {showIosHint
          ? 'Install app: tap Share → Add to Home Screen'
          : 'Install Sorry Pragya as an app'}
      </span>
      <div className="flex items-center gap-2 shrink-0">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="px-3 py-1 rounded-full bg-[#0A84FF] text-white text-[12px] font-medium cursor-pointer active:scale-95"
          >
            Install
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss"
          className="px-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
