# MicroApp Host

## Overview
A web application that lets users paste React code from Google Gemini's Canvas tool, hosts it as a live interactive micro app, and provides embed code for use in Moodle, WordPress, or any other platform.

## Architecture

### Frontend (React + Vite)
- **Landing Page** (`/`) - Marketing page for unauthenticated users
- **Dashboard** (`/`) - Library of user's micro apps (authenticated)
- **Create App** (`/create`) - Paste React code form
- **View/Edit App** (`/app/:id`) - Preview, embed code, and edit

### Backend (Express)
- **Authentication** - Replit Auth (OpenID Connect) supporting Google, GitHub, etc.
- **API Routes** - CRUD for micro apps at `/api/micro-apps`
- **Standalone Render** - `/render/:slug` serves micro apps as standalone HTML pages
- **Preview** - `/preview/:id` for authenticated preview (even for private apps)

### Database (PostgreSQL)
- `users` - Auth users from Replit Auth
- `sessions` - Session storage
- `micro_apps` - User's micro apps (id, userId, title, description, code, slug, isPublic)

### Rendering Approach
Micro apps are rendered as standalone HTML pages using:
- Tailwind CSS Play CDN
- React/ReactDOM loaded from esm.sh (same source as lucide-react to avoid dual React instances)
- Babel standalone (from unpkg) for JSX transformation
- lucide-react from esm.sh with `?deps=react@18.3.1` for React deduplication
- Server-side `preprocessCode()` strips import/export statements and replaces them with global references
- User code is JSON-escaped, Babel-transformed in browser, injected as a script tag

## Key Dependencies
- Replit Auth (OpenID Connect via passport)
- Drizzle ORM (PostgreSQL)
- TanStack React Query
- Shadcn/ui components
- wouter for client routing

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
