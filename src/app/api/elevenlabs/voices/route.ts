import { NextResponse } from "next/server";

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1/voices";

export async function GET() {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "ELEVENLABS_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const res = await fetch(ELEVENLABS_API_URL, {
      headers: { "xi-api-key": apiKey },
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: "ElevenLabs API error: " + text },
        { status: res.status }
      );
    }

    const data = await res.json();

    const voices = (data.voices || []).map((v: Record<string, unknown>) => ({
      id: v.voice_id,
      name: v.name,
      category: v.category ?? "unknown",
      previewUrl: v.preview_url ?? null,
    }));

    return NextResponse.json({ voices });
  } catch (error) {
    console.error("Failed to fetch voices:", error);
    return NextResponse.json(
      { error: "Failed to fetch voices" },
      { status: 500 }
    );
  }
}
