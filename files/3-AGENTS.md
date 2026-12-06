# AGENTS.md

Instructions for AI coding agents working in this repo. Rename this file to `AGENTS.md` and place it in the project root.

## Project
A private, real-time, iOS-styled web chat for exactly two users. Small project. Keep everything simple.

Read these first:
- `docs/UI.md` for the visual and behavior spec
- `docs/TECHNICAL-INFORMATION.md` for the stack, schema, and security rules

## Stack
- React + Vite + TypeScript
- Tailwind CSS
- Supabase (Auth, Postgres, Realtime). No custom backend.
- Deploy on Vercel. PWA via `vite-plugin-pwa`.

## Commands
```bash
npm install        # install deps
npm run dev        # start dev server
npm run build      # production build
npm run lint       # lint
npm run typecheck  # tsc --noEmit
```
Run `lint` and `typecheck` before finishing any task.

## Rules

### Keep it simple
- Do not add new libraries without a clear need. Prefer the standard library, React, and Supabase.
- No state management library. Use React state, hooks, and context.
- No custom server, API routes, or ORMs.
- No premature abstraction. Small, readable components over clever ones.

### Code style
- TypeScript strict mode. Avoid `any`.
- Function components and hooks only.
- One component per file, PascalCase file names. Hooks in `hooks/`, named `useX`.
- Keep Supabase calls inside `lib/` and `hooks/`, never directly in UI components.
- Use Tailwind classes. No separate CSS except global styles in `styles/index.css`.

### UI
- Follow `docs/UI.md` exactly for colors, bubble shapes, spacing, and behavior.
- Mobile first (390px). Respect safe-area insets. Use `100dvh`.
- Support light and dark mode via `prefers-color-scheme`.
- Do not add features listed under "Out of scope".

### Security (do not break)
- Never commit secrets. `.env.local` stays in `.gitignore`.
- Only the Supabase anon key is allowed in the frontend. Never use or reference the service-role key.
- Public signup stays disabled. Do not add a signup screen.
- Keep RLS enabled on all tables. Any schema change must include matching RLS policies.
- Never log message contents to the console in production code.

### Data
- Schema changes go in `supabase/migrations/` as SQL files, never made only in the dashboard.
- Messages are never hard-deleted by the client.

## Workflow for agents
1. Read the relevant doc sections before coding.
2. Make the smallest change that solves the task.
3. Test manually in the browser at mobile width.
4. Run `npm run lint` and `npm run typecheck`.
5. Summarize what changed and anything left undone.

## Definition of done
- Works at 390px width and on desktop.
- Works in both light and dark mode.
- No TypeScript or lint errors.
- No secrets or debug logs left behind.
- Matches `docs/UI.md`.

## Ask first
Stop and ask the owner before:
- Adding a dependency
- Changing the database schema or RLS policies
- Changing the auth approach
- Adding any feature not in the docs
