# Technical Information

## Goal

A private, real-time chat for exactly two users, with no custom backend to write or host.

## Tech stack (kept simple)

| Layer    | Choice                           | Why                                                            |
| -------- | -------------------------------- | -------------------------------------------------------------- |
| Frontend | React + Vite + TypeScript        | Fast setup, easy to learn                                      |
| Styling  | Tailwind CSS                     | Quick to build the iOS look                                    |
| Backend  | **Supabase** (hosted)      | Gives database, auth, and realtime in one, with no server code |
| Database | Supabase Postgres                | Included                                                       |
| Realtime | Supabase Realtime                | Included, pushes new messages instantly                        |
| Auth     | Supabase Auth (email + password) | Only two accounts, created manually                            |
| Hosting  | Vercel (frontend)                | Free tier, deploys from GitHub                                 |
| PWA      | `vite-plugin-pwa`              | Add to iPhone home screen                                      |

There is no custom server. The browser talks directly to Supabase, and security is enforced with Row Level Security (RLS).

## Architecture

```
Browser (React PWA)  <──────►  Supabase
   UI + state                  ├─ Auth
                               ├─ Postgres (messages, profiles)
                               └─ Realtime (live updates)
```

## Database

### `profiles`

| Column    | Type        | Notes                         |
| --------- | ----------- | ----------------------------- |
| id        | uuid (PK)   | References `auth.users.id`  |
| name      | text        | Display name                  |
| last_seen | timestamptz | Updated while the app is open |

### `messages`

| Column       | Type        | Notes                                 |
| ------------ | ----------- | ------------------------------------- |
| id           | uuid (PK)   | `gen_random_uuid()`                 |
| sender_id    | uuid        | References `profiles.id`            |
| body         | text        | Message text                          |
| created_at   | timestamptz | Default `now()`                     |
| delivered_at | timestamptz | Set when the other client receives it |
| read_at      | timestamptz | Set when the other client views it    |

Add an index on `messages (created_at)`.

## Security (important)

- **No public signup.** Disable sign-ups in Supabase Auth settings and create the two users manually in the dashboard.
- Turn on **RLS** for both tables.
- Policies:
  - `messages`: select and insert only for authenticated users; insert only where `sender_id = auth.uid()`.
  - `messages` update: only the recipient (not the sender) may set `delivered_at` and `read_at`.
  - `profiles`: anyone authenticated can read; users can update only their own row.
- Only the public anon key goes in the frontend. Never ship the service-role key.

## Realtime features

- **New messages:** subscribe to `postgres_changes` INSERT events on `messages`.
- **Typing indicator:** Supabase Realtime *broadcast* on a channel such as `chat`. Events are not stored.
- **Online status:** Supabase Realtime *presence* on the same channel.
- **Read receipts:** when the chat is visible and a message arrives, update `read_at`. The sender sees the change via an UPDATE subscription.

## Frontend structure

```
src/
  main.tsx
  App.tsx              # auth gate: Login or Chat
  lib/supabase.ts      # client setup
  hooks/
    useMessages.ts     # load, send, subscribe
    usePresence.ts     # typing + online
  components/
    Login.tsx
    ChatHeader.tsx
    MessageList.tsx
    MessageBubble.tsx
    TypingIndicator.tsx
    InputBar.tsx
  styles/index.css
```

## Environment variables

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Keep these in `.env.local`. Add the same ones in Vercel's project settings.

## Build order

1. Scaffold the Vite + React + TS + Tailwind project.
2. Build the full chat UI using fake local data.
3. Create the Supabase project, tables, and RLS policies.
4. Create the two users manually and add the login screen.
5. Load and send real messages.
6. Add realtime subscription, then typing and presence.
7. Add delivered/read receipts.
8. Add PWA manifest and icons. Deploy to Vercel.

## Deployment

- Push to GitHub, import into Vercel, add the env vars, deploy.
- Open the URL on iPhone Safari, then Share, then Add to Home Screen.

## Limits and notes

- Free tiers are enough for two people.
- Messages are protected by login and RLS, but not end-to-end encrypted. Don't treat it as a vault.
- iOS web push needs the app installed to the home screen (iOS 16.4+). Treat it as a v2 feature.
