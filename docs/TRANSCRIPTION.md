# Transcription Pipeline

## Overview

The transcription pipeline converts uploaded narration audio into structured transcript data with optional word-level timing. It uses a provider adapter pattern so you can develop locally with a mock provider and swap in a real API (ElevenLabs, Whisper, etc.) when ready.

## Architecture

```
Audio Upload → [Transcription Service] → [Provider] → Transcript + Timings
                      │                       │
                      │                       ├── MockProvider (default)
                      │                       └── ElevenLabsProvider
                      │
                      └── Stores: DB record + JSON snapshots in storage
```

### Key Files

| File | Purpose |
|------|---------|
| `src/lib/providers/transcription/types.ts` | Provider interface and data types |
| `src/lib/providers/transcription/mock-provider.ts` | Mock provider + transcript cleaning utilities |
| `src/lib/providers/transcription/elevenlabs-provider.ts` | ElevenLabs STT adapter (placeholder) |
| `src/lib/providers/transcription/index.ts` | Singleton factory, barrel export |
| `src/lib/services/transcription-service.ts` | Orchestration: reads audio → calls provider → stores result |
| `src/app/api/projects/[id]/transcribe/route.ts` | API route (POST to transcribe, GET to fetch) |
| `src/components/projects/transcription-panel.tsx` | UI: trigger button + transcript display + timing table |

## Using Mock Mode (Default)

No setup required. The app defaults to the mock provider which returns realistic prehistoric-themed transcript text with simulated word-level timing.

```env
TRANSCRIPTION_PROVIDER=mock   # or just omit it
```

## Plugging in ElevenLabs

1. Get an API key from [ElevenLabs](https://elevenlabs.io)
2. Update your `.env`:

```env
TRANSCRIPTION_PROVIDER=elevenlabs
ELEVENLABS_API_KEY=your_key_here
```

3. The ElevenLabs adapter in `elevenlabs-provider.ts` is functional but may need adjustment depending on the exact API response format. Check the `parseElevenLabsSegments()` function and update it to match the response shape from ElevenLabs' current STT API.

## Adding a New Provider

1. Create `src/lib/providers/transcription/your-provider.ts`
2. Implement the `TranscriptionProvider` interface:

```typescript
import type { TranscriptionProvider, TranscriptionInput, TranscriptionResult } from "./types";

export class YourProvider implements TranscriptionProvider {
  readonly name = "your-provider";

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    // Call your API, return structured result
  }
}
```

3. Register it in the factory switch in `index.ts`:

```typescript
case "your-provider":
  return new YourProvider();
```

4. Set `TRANSCRIPTION_PROVIDER=your-provider` in `.env`

## Data Storage

Each transcription produces:

- **DB record** (`Transcript` model): `fullText`, `provider`, `wordTimings` (JSON), `version`
- **JSON snapshot** at `transcripts/v{N}.json`: versioned snapshot of the transcript
- **Detailed file** at `transcripts/detailed-v{N}.json`: includes raw text, cleaned text, full JSON data, all segments, and metadata

Re-transcribing increments the version number and creates new snapshot files while updating the DB record in place.

## Transcript Cleaning

The `cleanTranscript()` function in `mock-provider.ts` applies a simple pipeline:

1. **normalizeWhitespace** — collapse multiple spaces, normalize line breaks
2. **fixCommonTranscriptionErrors** — remove filler words (uh, um, like, you know)
3. **normalizePunctuation** — fix spacing around punctuation, capitalize after periods

This pipeline is intentionally simple and modular. Add new cleaning steps as pure functions.

## API Reference

### POST `/api/projects/:id/transcribe`

Triggers transcription. Body is optional.

```json
{
  "audioAssetId": "optional-specific-asset-id",
  "language": "en"
}
```

If `audioAssetId` is omitted, uses the first narration-type audio asset.

Returns the updated transcript on success.

### GET `/api/projects/:id/transcribe`

Returns the current transcript for a project, or `{ transcript: null }` if none exists.
