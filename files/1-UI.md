# UI Spec: Two-Person iOS-Style Chat

A small, private web chat for two people. It should feel like iMessage with WhatsApp's familiarity, and work well on an iPhone when added to the home screen.

## Design principles

- Mobile first. Design for a 390px wide screen, then let it scale up to desktop in a centered column (max-width 480px).
- Calm and minimal. No sidebars, no menus, no settings maze. One conversation, one screen.
- Native feel: smooth, soft, quick. Nothing should feel like a website.

## Screens

1. **Login**: App name - Sorry Pragya , no login 
2. **Chat**: The only real screen. Header, message list, input bar.

## Chat screen layout

```
┌──────────────────────────┐
│ ‹   [avatar] Name        │  header (blurred, translucent)
│        online / typing…  │
├──────────────────────────┤
│                          │
│        Today 9:41 PM     │  date separator
│  ┌────────────┐          │
│  │ Hey!       │          │  received (left, grey)
│  └────────────┘          │
│          ┌────────────┐  │
│          │ Hi there   │  │  sent (right, blue)
│          └────────────┘  │
│                Delivered │
│  ● ● ●                   │  typing indicator
├──────────────────────────┤
│ [ + ] [ Message      ] ↑ │  input bar (pinned)
└──────────────────────────┘
```

## Components

### Header

- Height 56px plus the safe-area top inset.
- Background: translucent white/black with `backdrop-filter: blur(20px)`.
- Contains: back chevron (decorative), avatar, name, status line (online / last seen / typing…).
- 0.5px bottom hairline border.

### Message bubble

- Max width 75% of the screen.
- Radius 18px. Tail on the last bubble of a group only.
- Sent: iOS blue `#0A84FF`, white text, right aligned.
- Received: light grey `#E9E9EB` (dark mode `#262629`), left aligned.
- Consecutive messages from the same sender: 2px gap. New sender: 10px gap.
- Font: system font stack, 16px, line-height 1.35.
- Long press or hover reveals the timestamp.

### Status under last sent message

- "Sending…", "Delivered", "Read" in small grey text (11px), under the latest sent bubble only.

### Typing indicator

- Three grey dots in a received-style bubble, with a gentle pulse animation.

### Input bar

- Pinned to the bottom with safe-area bottom inset.
- Pill-shaped text field (auto-grows up to 5 lines), grey border.
- Send button: round blue arrow, appears only when there is text.
- Enter sends on desktop. On mobile, Enter makes a new line.

### Date separators

- Small centered grey text ("Today", "Yesterday", "Mon 12 Oct").

## Behavior

- New message: bubble slides and fades in (150ms).
- Auto-scroll to the bottom when you are already near the bottom. Otherwise show a small "↓ New message" pill.
- Messages load the latest 50, with older ones loaded on scroll up.
- Optimistic send: your bubble appears instantly as "Sending…", then switches to "Delivered".

## Theme

| Token           | Light       | Dark        |
| --------------- | ----------- | ----------- |
| Background      | `#FFFFFF` | `#000000` |
| Sent bubble     | `#0A84FF` | `#0A84FF` |
| Received bubble | `#E9E9EB` | `#262629` |
| Text            | `#000000` | `#FFFFFF` |
| Secondary text  | `#8E8E93` | `#8E8E93` |
| Hairline        | `#D1D1D6` | `#38383A` |

Follow the system light/dark setting using `prefers-color-scheme`.

## Fonts

```
-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif
```

## PWA / home screen feel

- `viewport-fit=cover` and safe-area insets for the notch and home bar.
- `display: standalone` in the manifest, so there is no browser bar.
- App icon 180x180, theme color matching the header.
- Disable the rubber-band overscroll on the page body. Only the message list scrolls.
- Use `100dvh`, not `100vh`, so the iOS keyboard doesn't break the layout.

## Out of scope (v1)

Voice notes, calls, stickers, reactions, group chats, stories, search.

## Nice-to-have (v2)

Emoji reactions (double tap), image sharing, reply-to-message, push notifications.
