export type MessageStatus = 'sending' | 'delivered' | 'read'

export interface Message {
  id: string
  sender_id: string
  body: string
  created_at: string
  delivered_at: string | null
  read_at: string | null
  edited_at?: string | null
  reactions?: Record<string, string>
  reply_to?: string | null
  media_url?: string | null
  media_type?: 'image' | 'audio' | null
  is_pinned?: boolean
  is_starred?: boolean
  is_vanish?: boolean
  status?: MessageStatus
}

export interface Profile {
  id: string
  name: string
  last_seen: string | null
}
