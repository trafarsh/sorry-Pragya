import { useState } from 'react'
import type { Message } from '../types'

interface MediaGalleryModalProps {
  messages: Message[]
  onClose: () => void
  onImageClick: (url: string) => void
}

type Tab = 'photos' | 'audio' | 'links' | 'starred'

export function MediaGalleryModal({
  messages,
  onClose,
  onImageClick,
}: MediaGalleryModalProps) {
  const [tab, setTab] = useState<Tab>('photos')

  const photos = messages.filter((m) => m.media_type === 'image' && m.media_url)
  const audios = messages.filter((m) => m.media_type === 'audio' && m.media_url)
  const links = messages.filter((m) => /https?:\/\/[^\s]+/.test(m.body))
  const starred = messages.filter((m) => m.is_starred)

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] max-w-[480px] mx-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b-[0.5px] border-[var(--hairline)]">
        <h2 className="text-[17px] font-semibold">Shared & Saved</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-[#0A84FF] text-[15px] font-medium cursor-pointer"
        >
          Done
        </button>
      </div>

      <div className="flex border-b-[0.5px] border-[var(--hairline)] text-[13px] font-medium">
        {(['photos', 'audio', 'links', 'starred'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 capitalize cursor-pointer ${
              tab === t
                ? 'text-[#0A84FF] border-b-2 border-[#0A84FF]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {tab === 'photos' && (
          photos.length === 0 ? (
            <p className="text-center text-sm text-[var(--text-secondary)] mt-10">No shared photos yet</p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {photos.map((m) => (
                <img
                  key={m.id}
                  src={m.media_url!}
                  alt="Shared"
                  onClick={() => onImageClick(m.media_url!)}
                  className="aspect-square w-full object-cover rounded-lg cursor-pointer"
                />
              ))}
            </div>
          )
        )}

        {tab === 'audio' && (
          audios.length === 0 ? (
            <p className="text-center text-sm text-[var(--text-secondary)] mt-10">No audio messages yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {audios.map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl bg-[var(--bubble-received)] flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-secondary)]">
                    {m.sender_id === 'arshad' ? 'Arshad' : 'Pragya'}
                  </span>
                  <audio src={m.media_url!} controls className="h-8 flex-1" />
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'links' && (
          links.length === 0 ? (
            <p className="text-center text-sm text-[var(--text-secondary)] mt-10">No shared links yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {links.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-[var(--bubble-received)] text-sm break-all">
                  {m.body}
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'starred' && (
          starred.length === 0 ? (
            <p className="text-center text-sm text-[var(--text-secondary)] mt-10">No starred messages yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {starred.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-[var(--bubble-received)] text-sm">
                  <span className="text-[11px] text-[var(--text-secondary)] block mb-0.5">
                    {m.sender_id === 'arshad' ? 'Arshad' : 'Pragya'}
                  </span>
                  {m.body}
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  )
}
