import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useMessages } from './hooks/useMessages'
import { usePresence } from './hooks/usePresence'
import { useCall } from './hooks/useCall'
import { ChatHeader } from './components/ChatHeader'
import { MessageList } from './components/MessageList'
import { InputBar } from './components/InputBar'
import { CallOverlay } from './components/CallOverlay'
import {
  InstallBanner,
  type BeforeInstallPromptEvent,
} from './components/InstallBanner'
import { MediaGalleryModal } from './components/MediaGalleryModal'
import type { Message } from './types'

const THEMES = [
  { name: 'Classic', bubble: '#0A84FF', bg: '' },
  { name: 'Love', bubble: '#FF2D55', bg: 'linear-gradient(180deg, rgba(255,45,85,0.06) 0%, transparent 100%)' },
  { name: 'Sunset', bubble: '#FF9500', bg: 'linear-gradient(180deg, rgba(255,149,0,0.06) 0%, transparent 100%)' },
  { name: 'Ocean', bubble: '#32ADE6', bg: 'linear-gradient(180deg, rgba(50,173,230,0.06) 0%, transparent 100%)' },
  { name: 'Midnight', bubble: '#5E5CE6', bg: 'linear-gradient(180deg, rgba(94,92,230,0.08) 0%, transparent 100%)' },
] as const

type UserId = 'arshad' | 'pragya'

const STORAGE_KEY = 'chat_user_id'
const OPENED_SESSION_KEY = 'pragya_opened_notified'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function App() {
  const [currentUserId, setCurrentUserId] = useState<UserId | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'arshad' || saved === 'pragya' ? saved : null
  })
  const [pragyaStep, setPragyaStep] = useState<'email' | 'install' | 'chat'>(() =>
    localStorage.getItem(STORAGE_KEY) === 'pragya' ? 'email' : 'chat',
  )
  const [pragyaEmail, setPragyaEmail] = useState(
    () => localStorage.getItem('pragya_email') ?? '',
  )
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailSubmitting, setEmailSubmitting] = useState(false)
  const [regionAllowed, setRegionAllowed] = useState<boolean | null>(null)
  const [deferredInstall, setDeferredInstall] =
    useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredInstall(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  // Silent IP geolocation check for Pragya (Bihar only); Arshad bypasses
  useEffect(() => {
    if (currentUserId !== 'pragya') return

    let cancelled = false
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 4000)

    fetch('https://ipapi.co/json/', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Geolocation HTTP ${res.status}`)
        return res.json() as Promise<{
          error?: boolean
          region?: string
          region_code?: string
        }>
      })
      .then((data) => {
        if (cancelled) return
        if (data.error || (!data.region && !data.region_code)) {
          setRegionAllowed(true)
          return
        }
        const isBihar =
          data.region?.toLowerCase() === 'bihar' ||
          data.region_code?.toUpperCase() === 'BR'
        setRegionAllowed(isBihar)
      })
      .catch(() => {
        if (!cancelled) setRegionAllowed(true)
      })
      .finally(() => {
        window.clearTimeout(timeoutId)
      })

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [currentUserId])

  const selectUser = (id: UserId) => {
    localStorage.setItem(STORAGE_KEY, id)
    setCurrentUserId(id)
    setEmailError(null)
    if (id === 'pragya') {
      setRegionAllowed(null)
      setPragyaStep('email')
    } else {
      setRegionAllowed(null)
      setPragyaStep('chat')
    }
  }

  const handlePragyaContinue = async (e: React.FormEvent) => {
    e.preventDefault()
    if (emailSubmitting) return

    const trimmed = pragyaEmail.trim()
    setEmailError(null)

    if (trimmed && !EMAIL_REGEX.test(trimmed)) {
      setEmailError('Please enter a valid email address.')
      return
    }

    if (trimmed) {
      setPragyaEmail(trimmed)
      localStorage.setItem('pragya_email', trimmed)
      if (supabase) {
        setEmailSubmitting(true)
        try {
          const { error } = await supabase
            .from('profiles')
            .update({ email: trimmed })
            .eq('id', 'pragya')
          if (error) {
            setEmailError('Could not save email. Please try again.')
            return
          }
          supabase.functions
            .invoke('notify-telegram-', {
              body: { event: 'email', userId: 'pragya', email: trimmed },
            })
            .catch(() => {})
        } catch {
          setEmailError('Could not save email. Please try again.')
          return
        } finally {
          setEmailSubmitting(false)
        }
      }
    }

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    setPragyaStep(isStandalone ? 'chat' : 'install')
  }

  // Notify Telegram once per session when Pragya opens the app and is not blocked
  useEffect(() => {
    if (currentUserId !== 'pragya' || regionAllowed !== true || !supabase) return
    try {
      if (sessionStorage.getItem(OPENED_SESSION_KEY)) return
      sessionStorage.setItem(OPENED_SESSION_KEY, '1')
    } catch {
      // Ignore sessionStorage restrictions
    }
    supabase.functions
      .invoke('notify-telegram-', {
        body: { event: 'opened', userId: 'pragya' },
      })
      .catch(() => {})
  }, [currentUserId, regionAllowed])

  const [replyingTo, setReplyingTo] = useState<Message | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [mediaOpen, setMediaOpen] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [downloadingPhoto, setDownloadingPhoto] = useState(false)
  const [isVanish, setIsVanish] = useState(false)
  const [themeIndex, setThemeIndex] = useState(() => {
    const saved = Number(localStorage.getItem('chat_theme_index') ?? '0')
    return Number.isFinite(saved) && saved >= 0 && saved < THEMES.length ? saved : 0
  })

  useEffect(() => {
    if (!lightboxUrl) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxUrl])

  const activeTheme = THEMES[themeIndex]

  const cycleTheme = () => {
    const next = (themeIndex + 1) % THEMES.length
    setThemeIndex(next)
    localStorage.setItem('chat_theme_index', String(next))
  }

  // Gate chat hooks strictly so read receipts & presence only fire once Pragya enters chat and passes geolocation
  const activeChatUserId: UserId | null =
    currentUserId === 'arshad'
      ? 'arshad'
      : currentUserId === 'pragya' && pragyaStep === 'chat' && regionAllowed === true
        ? 'pragya'
        : null

  const {
    messages,
    hasMore,
    loading: messagesLoading,
    loadMore,
    sendMessage,
    sendMedia,
    editMessage,
    unsendMessage,
    deleteForMe,
    toggleReaction,
    togglePin,
    toggleStar,
    isUploading,
    error: messagesError,
    clearError: clearMessagesError,
    retryMessage,
  } = useMessages(activeChatUserId)
  const {
    partnerName,
    partnerLastSeen,
    isPartnerOnline,
    isPartnerTyping,
    sendTyping,
  } = usePresence(activeChatUserId)
  const {
    callState,
    callType,
    isMuted,
    localStream,
    remoteStream,
    startCall,
    acceptCall,
    endCall,
    toggleMute,
    callError,
    clearCallError,
  } = useCall(activeChatUserId)

  const handleDownloadLightbox = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!lightboxUrl || downloadingPhoto) return
    setDownloadingPhoto(true)
    try {
      const res = await fetch(lightboxUrl)
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const ext = blob.type.split('/')[1]?.split(';')[0] || 'jpg'
      const a = document.createElement('a')
      a.href = objectUrl
      a.download = `photo.${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch {
      window.open(lightboxUrl, '_blank', 'noopener,noreferrer')
    } finally {
      setDownloadingPhoto(false)
    }
  }

  if (!currentUserId) {
    return (
      <div className="flex flex-col min-h-[100dvh] bg-[var(--bg-primary)]">
        <InstallBanner />
        <div className="flex-1 flex flex-col items-center justify-center px-6">
          <div className="w-full max-w-[340px] flex flex-col gap-5 text-center">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-[var(--text-primary)]">
              Sorry Pragya
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              Who are you?
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => selectUser('arshad')}
              className="w-full py-3.5 rounded-[14px] bg-[#0A84FF] text-white font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer"
            >
              Arshad
            </button>
            <button
              type="button"
              onClick={() => selectUser('pragya')}
              className="w-full py-3.5 rounded-[14px] bg-[var(--bubble-received)] text-[var(--text-primary)] font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer"
            >
              Pragya
            </button>
          </div>
          </div>
        </div>
      </div>
    )
  }

  if (currentUserId === 'pragya' && regionAllowed === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 bg-[var(--bg-primary)] text-center">
        <div className="w-full max-w-[340px] flex flex-col gap-3">
          <h1 className="text-[22px] font-bold text-[var(--text-primary)]">
            Unavailable
          </h1>
          <p className="text-[14px] text-[var(--text-secondary)]">
            This site is only accessible in Bihar.
          </p>
        </div>
      </div>
    )
  }

  if (currentUserId === 'pragya' && pragyaStep === 'email') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 bg-[var(--bg-primary)]">
        <form
          onSubmit={handlePragyaContinue}
          noValidate
          className="w-full max-w-[340px] flex flex-col gap-4 text-center"
        >
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)]">
              Hi Pragya
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              Enter your email
            </p>
          </div>
          <div className="flex flex-col gap-1.5 text-left">
            <input
              type="email"
              value={pragyaEmail}
              onChange={(e) => {
                setPragyaEmail(e.target.value)
                if (emailError) setEmailError(null)
              }}
              placeholder="name@example.com"
              className="w-full px-4 py-3 rounded-[14px] border border-[var(--input-border)] bg-[var(--input-bg)] text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#0095F6]"
            />
            {emailError && (
              <p role="alert" className="text-[12px] text-red-500 px-1">
                {emailError}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={emailSubmitting}
            className="w-full py-3.5 rounded-[14px] bg-[#0095F6] text-white font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer disabled:opacity-60"
          >
            {emailSubmitting ? 'Saving…' : 'Continue'}
          </button>
        </form>
      </div>
    )
  }

  if (currentUserId === 'pragya' && pragyaStep === 'install') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 bg-[var(--bg-primary)] text-center">
        <div className="w-full max-w-[340px] flex flex-col gap-4">
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)]">
              Install App
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              {deferredInstall
                ? 'Install Sorry Pragya on your phone for the best experience.'
                : 'On iPhone: tap Share → Add to Home Screen.'}
            </p>
          </div>
          {deferredInstall && (
            <button
              type="button"
              onClick={async () => {
                await deferredInstall.prompt()
                setDeferredInstall(null)
              }}
              className="w-full py-3.5 rounded-[14px] bg-[#0095F6] text-white font-semibold text-[16px] active:scale-[0.99] transition-transform cursor-pointer"
            >
              Install App
            </button>
          )}
          <button
            type="button"
            onClick={() => setPragyaStep('chat')}
            className="w-full py-3 rounded-[14px] bg-[var(--bubble-received)] text-[var(--text-primary)] font-semibold text-[15px] active:scale-[0.99] transition-transform cursor-pointer"
          >
            Continue to Chat
          </button>
        </div>
      </div>
    )
  }

  if (currentUserId === 'pragya' && pragyaStep === 'chat' && regionAllowed === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 bg-[var(--bg-primary)] text-center">
        <span className="text-[14px] text-[var(--text-secondary)]">
          Opening chat…
        </span>
      </div>
    )
  }

  const filteredMessages = searchQuery.trim()
    ? messages.filter((m) =>
        m.body.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : messages

  const pinnedMessage = [...messages].reverse().find((m) => m.is_pinned) ?? null

  return (
    <div
      className="w-full max-w-[480px] mx-auto h-[100dvh] flex flex-col bg-[var(--bg-primary)] sm:border-x sm:border-[var(--hairline)]"
      style={{
        ['--bubble-sent' as string]: activeTheme.bubble,
        ['--bubble-sent-bg' as string]: activeTheme.bubble,
        backgroundImage: activeTheme.bg || undefined,
      }}
    >
      <ChatHeader
        name={partnerName}
        isOnline={isPartnerOnline}
        isTyping={isPartnerTyping}
        lastSeen={partnerLastSeen}
        isVanish={isVanish}
        onSwitchUser={() => {
          localStorage.removeItem(STORAGE_KEY)
          setCurrentUserId(null)
          setRegionAllowed(null)
          setEmailError(null)
          setReplyingTo(null)
          setSearchOpen(false)
          setSearchQuery('')
          setMediaOpen(false)
          setLightboxUrl(null)
          setIsVanish(false)
        }}
        onAudioCall={() => startCall('audio')}
        onVideoCall={() => startCall('video')}
        onToggleSearch={() => {
          setSearchOpen((prev) => !prev)
          setSearchQuery('')
        }}
        onOpenMedia={() => setMediaOpen(true)}
        onToggleVanish={() => setIsVanish((prev) => !prev)}
        onCycleTheme={cycleTheme}
      />
      <InstallBanner
        deferredPrompt={deferredInstall}
        onClearPrompt={() => setDeferredInstall(null)}
      />

      {searchOpen && (
        <div className="px-3 py-2 border-b-[0.5px] border-[var(--hairline)] bg-[var(--bg-header)] backdrop-blur-md">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages…"
            autoFocus
            className="w-full px-3 py-1.5 rounded-full border border-[var(--input-border)] bg-[var(--input-bg)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#0A84FF]"
          />
        </div>
      )}

      {pinnedMessage && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b-[0.5px] border-[var(--hairline)] bg-[var(--bg-header)] text-[12px]">
          <span className="truncate text-[var(--text-secondary)]">
            📌 <strong className="text-[var(--text-primary)] font-medium">Pinned:</strong> {pinnedMessage.body}
          </span>
          <button
            type="button"
            onClick={() => togglePin(pinnedMessage.id)}
            className="text-[11px] text-[#0A84FF] shrink-0 cursor-pointer"
          >
            Unpin
          </button>
        </div>
      )}

      {isVanish && (
        <div className="px-3 py-1 text-center text-[11px] text-[#0A84FF] bg-[#0A84FF]/10 border-b-[0.5px] border-[var(--hairline)]">
          👻 Vanish Mode is on
        </div>
      )}

      <MessageList
        messages={filteredMessages}
        currentUserId={activeChatUserId ?? currentUserId}
        isPartnerTyping={isPartnerTyping}
        loading={messagesLoading}
        hasMore={hasMore}
        onLoadMore={loadMore}
        onRetry={retryMessage}
        onEdit={editMessage}
        onUnsend={unsendMessage}
        onDelete={deleteForMe}
        onReply={(msg) => setReplyingTo(msg)}
        onReact={toggleReaction}
        onPin={togglePin}
        onStar={toggleStar}
        onImageClick={(url) => setLightboxUrl(url)}
      />
      <InputBar
        onSend={(text) => {
          sendMessage(text, replyingTo?.id ?? null, isVanish)
          setReplyingTo(null)
        }}
        onSendMedia={(file, mediaType) => {
          sendMedia(file, mediaType, replyingTo?.id ?? null)
          setReplyingTo(null)
        }}
        onTyping={sendTyping}
        isUploading={isUploading}
        error={messagesError}
        onClearError={clearMessagesError}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />
      <CallOverlay
        partnerName={partnerName}
        callState={callState}
        callType={callType}
        isMuted={isMuted}
        localStream={localStream}
        remoteStream={remoteStream}
        callError={callError}
        onClearError={clearCallError}
        onAccept={acceptCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
      />

      {mediaOpen && (
        <MediaGalleryModal
          messages={messages}
          onClose={() => setMediaOpen(false)}
          onImageClick={(url) => {
            setMediaOpen(false)
            setLightboxUrl(url)
          }}
        />
      )}

      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4"
        >
          <div
            className="absolute right-4 flex gap-3"
            style={{ top: 'calc(16px + env(safe-area-inset-top))' }}
          >
            <button
              type="button"
              onClick={handleDownloadLightbox}
              disabled={downloadingPhoto}
              className="px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              {downloadingPhoto ? 'Saving…' : 'Download'}
            </button>
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
          <img
            src={lightboxUrl}
            alt="Fullscreen"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85dvh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  )
}
