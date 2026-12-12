export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diatur pada Environment Variables Vercel." });
  }
  if (!model) {
    return res.status(500).json({ error: "GEMINI_MODEL belum diatur pada Environment Variables Vercel." });
  }

  try {
    const { prompt, parts } = req.body || {};
    if (typeof prompt !== "string" || !Array.isArray(parts)) {
      return res.status(400).json({ error: "Format permintaan tidak valid." });
    }

    const modelParts = [{ text: prompt }];
    for (const part of parts) {
      if (part && typeof part.data === "string" && typeof part.mimeType === "string") {
        modelParts.push({
          inline_data: { mime_type: part.mimeType, data: part.data }
        });
      } else if (part && typeof part.text === "string") {
        modelParts.push({ text: part.text });
      }
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: modelParts }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
      })
    });

    const result = await upstream.json();
    if (!upstream.ok) {
      const message = result?.error?.message || `Gemini API gagal (${upstream.status}).`;
      return res.status(upstream.status).json({ error: message });
    }

    const text = result?.candidates?.[0]?.content?.parts
      ?.map((item) => item.text || "")
      .join("") || "";

    if (!text) {
      return res.status(502).json({ error: "Gemini tidak mengembalikan isi jawaban." });
    }

    return res.status(200).json({ text });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Terjadi kesalahan pada server Gemini." });
  }
}