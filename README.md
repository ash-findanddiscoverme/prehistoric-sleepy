# Prehistoric Sleepy

A local-first admin tool for creating sleepy educational YouTube videos about prehistoric Earth.

Built with Next.js 14, TypeScript, Tailwind CSS, Prisma (SQLite), and Remotion.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment config
cp .env.example .env

# 3. Generate Prisma client and push schema to SQLite
npm run db:generate
npm run db:push

# 4. (Optional) Seed sample projects
npm run db:seed

# 5. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll land on the dashboard.

## Project Structure

```
src/
├── app/                        # Next.js App Router pages & API routes
│   ├── api/projects/           # REST endpoints (list, create)
│   │   └── [id]/               # Per-project endpoints (get, update, delete)
│   │       └── scenes/         # Scene endpoints
│   ├── dashboard/              # Main dashboard
│   ├── projects/
│   │   ├── new/                # Create project form
│   │   └── [id]/               # Project detail view
│   ├── layout.tsx              # Root layout with sidebar
│   └── globals.css
├── components/
│   ├── layout/                 # Sidebar, navigation
│   ├── projects/               # Project-specific components
│   └── ui/                     # Shared UI primitives
├── lib/
│   ├── db/                     # Prisma client + data access layer
│   │   ├── projects.ts         # Project CRUD with storage integration
│   │   ├── scenes.ts           # Scene CRUD with bulk operations
│   │   ├── audio-assets.ts     # Audio file storage + DB records
│   │   ├── transcripts.ts      # Versioned transcript management
│   │   ├── generated-images.ts # Image generation tracking + storage
│   │   └── render-jobs.ts      # Render job lifecycle management
│   ├── storage/                # Filesystem abstraction layer
│   │   ├── types.ts            # StorageProvider interface
│   │   ├── local-storage-provider.ts  # Local filesystem implementation
│   │   ├── filenames.ts        # Safe filename generation utilities
│   │   └── index.ts            # Singleton + barrel export
│   └── utils/                  # Validation, formatting, status machine
├── services/                   # Provider adapter layer
│   ├── transcription/          # TTS & speech-to-text interface
│   ├── llm/                    # Script & prompt generation interface
│   ├── image-generation/       # Image gen interface
│   └── rendering/              # Video render interface
├── remotion/                   # Remotion compositions (video templates)
└── types/                      # Shared TypeScript types & DTOs

data/                           # Local asset storage (gitignored)
└── projects/
    └── {project-slug}/
        ├── audio/              # Narration, music, SFX files
        ├── transcripts/        # Versioned transcript JSON snapshots
        ├── prompts/            # Scene prompt JSON files
        ├── images/             # Generated scene images
        ├── renders/            # Video render outputs
        ├── exports/            # Final delivery files
        └── manifest.json       # Project asset manifest
```

## Architecture

**Storage layer** — All file I/O goes through a `StorageProvider` interface (`src/lib/storage/types.ts`). The default `LocalStorageProvider` writes to `./data/projects/{slug}/`. To swap to S3 later, implement the same interface and set `STORAGE_PROVIDER=s3` in `.env`.

**Data access layer** — Each model has its own module in `src/lib/db/` with typed CRUD operations. These modules integrate storage (writing files) with Prisma (tracking metadata), so route handlers stay thin.

**Status machine** — Projects move through a defined pipeline: draft → scripting → generating → rendering → complete, with guarded transitions and an "error" escape state. See `src/lib/utils/project-status.ts`.

**Service layer** — Provider adapter pattern for transcription, LLM, image gen, and rendering. Each defines a TypeScript interface with a mock implementation for local dev.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:seed` | Seed sample project data |
| `npm run db:reset` | Reset DB and re-seed |
| `npm run db:studio` | Open Prisma Studio GUI |
| `npm run remotion:studio` | Open Remotion Studio |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/projects` | List all projects |
| POST | `/api/projects` | Create a project |
| GET | `/api/projects/:id` | Get project detail |
| PATCH | `/api/projects/:id` | Update project fields |
| DELETE | `/api/projects/:id` | Delete project + assets |
| GET | `/api/projects/:id/scenes` | List scenes |
| POST | `/api/projects/:id/scenes` | Create a scene |

## Data Model

Six core models: **Project** (with slug, tone, status machine), **AudioAsset** (with storage path tracking), **Transcript** (versioned with JSON snapshots), **Scene** (ordered with transition types), **GeneratedImage** (with dimensions, status tracking), **RenderJob** (with resolution, fps, export path). See `prisma/schema.prisma` for the full schema.

## What's Next

This step delivered persistence and local asset storage. Upcoming work:

1. Wire up a real LLM provider for script generation
2. Implement TTS with word-level timestamps
3. Add image generation with scene-matched prompts
4. Build Remotion compositions for the final video render
5. Create a pipeline orchestrator tying it all together
