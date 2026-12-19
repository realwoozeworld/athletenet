import { NextResponse, type NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured in .env.local. Add it to enable automatic stats extraction from screenshots.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!body.imageBase64) {
      return NextResponse.json(
        { error: "Missing imageBase64 payload." },
        { status: 400 }
      );
    }

    const mimeType = body.mimeType || "image/png";
    const prompt =
      "Extract basketball player statistics and career history from this image. Return ONLY valid JSON with this exact shape: {\"ppg\":\"21.4\",\"rpg\":\"8.7\",\"apg\":\"3.2\",\"spg\":\"1.8\",\"fg\":\"54.2%\",\"teams\":[{\"years\":\"2024–2026\",\"team\":\"Club Name\",\"league\":\"League\",\"stats\":\"21.4 PPG, 8.7 RPG\"}]}. Omit fields you cannot find.";

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: body.imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Vision API error: ${errText}` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(rawText);

    return NextResponse.json({ ok: true, data: parsed });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to extract stats.",
      },
      { status: 500 }
    );
  }
}
