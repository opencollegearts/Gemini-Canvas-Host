# MicroApp Host

## Overview
A web application that lets users paste code from Google Gemini's Canvas tool (React, plain HTML, or vanilla JS), hosts it as a live interactive micro app, and provides embed code for use in Moodle, WordPress, or any other platform.

## Architecture

### Frontend (React + Vite)
- **Landing Page** (`/`) - Marketing page for unauthenticated users
- **Dashboard** (`/`) - Library of user's micro apps (authenticated)
- **Create App** (`/create`) - Paste React code form with category selector
- **View/Edit App** (`/app/:id`) - Preview, embed code, edit, and publish to community
- **Community Gallery** (`/community`) - Browse community-published apps with category filtering

### Backend (Express)
- **Authentication** - Replit Auth (OpenID Connect) supporting Google, GitHub, etc.
- **API Routes** - CRUD for micro apps at `/api/micro-apps`, community apps at `/api/community-apps`
- **Standalone Render** - `/render/:slug` serves micro apps, `/render/community/:slug` serves community apps
- **Preview** - `/preview/:id` for authenticated preview (even for private apps)

### Database (PostgreSQL)
- `users` - Auth users from Replit Auth
- `sessions` - Session storage
- `micro_apps` - User's micro apps (id, userId, title, description, code, slug, isPublic, category)
- `community_apps` - Immutable copies published to community gallery (id, originalAppId, userId, authorName, title, description, code, slug, category, createdAt)

### Community Apps
- Categories: Creative, STEM, Languages, English, Humanities, Computing, Music, Other (defined in `shared/schema.ts` as `CATEGORIES`)
- Publishing creates an immutable copy — duplicate protection prevents re-publishing the same app
- Community render uses `/render/community/:slug` with same multi-format rendering pipeline
- Schema models in `shared/models/microApps.ts` and `shared/models/communityApps.ts`

### Rendering Approach
The system auto-detects code type (`detectCodeType()`) and renders accordingly:
- **HTML** - Full HTML documents (starting with `<!DOCTYPE html>` or `<html>`) are served directly as-is
- **React/JSX** - Uses Tailwind CSS CDN, React/ReactDOM from esm.sh, Babel standalone for JSX, lucide-react from esm.sh with `?deps=react@18.3.1`. Server-side `preprocessCode()` strips imports/exports and replaces with globals. Handles `as` aliases in imports.
- **Plain JS** - Vanilla JavaScript wrapped in a minimal HTML shell with Tailwind CSS
- Markdown code fence backticks (```) are stripped from all code types during preprocessing

## Key Dependencies
- Replit Auth (OpenID Connect via passport)
- Drizzle ORM (PostgreSQL)
- TanStack React Query
- Shadcn/ui components
- wouter for client routing

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
