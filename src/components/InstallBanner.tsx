import { useEffect, useState } from 'react'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface InstallBannerProps {
  deferredPrompt?: BeforeInstallPromptEvent | null
  onClearPrompt?: () => void
}

export function InstallBanner({ deferredPrompt: externalPrompt, onClearPrompt }: InstallBannerProps = {}) {
  const [internalPrompt, setInternalPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const deferredPrompt = externalPrompt ?? internalPrompt
  const [showIosHint, setShowIosHint] = useState(false)
  const [dismissed, setDismissed] = useState(() =>
    Boolean(localStorage.getItem('install_banner_dismissed')),
  )
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    () => ('Notification' in window ? Notification.permission : 'denied'),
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
      setInternalPrompt(e as BeforeInstallPromptEvent)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [dismissed])

  const requestPermissions = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const res = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission)
      setNotifPermission(res)
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      stream.getTracks().forEach((t) => t.stop())
    } catch {
      // user may deny or device may lack camera
    }
  }

  const handleDismiss = () => {
    localStorage.setItem('install_banner_dismissed', '1')
    setDismissed(true)
  }

  const handleInstall = async () => {
    await requestPermissions()
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setInternalPrompt(null)
    onClearPrompt?.()
    handleDismiss()
  }

  const showInstall = !dismissed && (Boolean(deferredPrompt) || showIosHint)
  const showPerms = notifPermission === 'default'

  if (!showInstall && !showPerms) return null

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0095F6]/10 border-b-[0.5px] border-[var(--hairline)] text-[12px]">
      <span className="text-[var(--text-primary)] truncate">
        {showInstall
          ? showIosHint
            ? 'Install app: Share → Add to Home Screen'
            : 'Install Sorry Pragya as an app'
          : 'Enable notifications & call permissions'}
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        {showPerms && !deferredPrompt && (
          <button
            type="button"
            onClick={requestPermissions}
            className="px-2.5 py-1 rounded-full bg-[#0095F6] text-white text-[11px] font-medium cursor-pointer active:scale-95"
          >
            Allow
          </button>
        )}
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="px-2.5 py-1 rounded-full bg-[#0095F6] text-white text-[11px] font-medium cursor-pointer active:scale-95"
          >
            Install
          </button>
        )}
        {showInstall && (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss"
            className="px-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  )
}
