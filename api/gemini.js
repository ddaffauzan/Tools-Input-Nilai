export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!apiKey) {
    return res.status(503).json({ error: "GEMINI_API_KEY belum diatur pada Environment Variables Vercel." });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  } catch {
    return res.status(400).json({ error: "Format JSON permintaan tidak valid." });
  }

  const { prompt, parts } = body;
  if (typeof prompt !== "string" || !Array.isArray(parts) || parts.length < 1 || parts.length > 6) {
    return res.status(400).json({ error: "Format permintaan tidak valid. Kirim prompt dan 1–6 bagian gambar/teks." });
  }

  const modelParts = [{ text: prompt }];
  for (const part of parts) {
    if (part && typeof part.data === "string" && typeof part.mimeType === "string") {
      if (!/^image\/(jpeg|png|webp)$/i.test(part.mimeType)) {
        return res.status(400).json({ error: "Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP." });
      }
      if (part.data.length > 2800000) {
        return res.status(413).json({ error: "Gambar terlalu besar setelah encoding. Kirim satu halaman dengan resolusi lebih rendah." });
      }
      modelParts.push({ inline_data: { mime_type: part.mimeType, data: part.data } });
    } else if (part && typeof part.text === "string") {
      modelParts.push({ text: part.text.slice(0, 20000) });
    }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: modelParts }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
      })
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = result?.error?.message || `Gemini API gagal (${upstream.status}).`;
      console.error("[api/gemini] upstream", upstream.status, message);
      return res.status(upstream.status).json({ error: message, model });
    }

    const text = result?.candidates?.[0]?.content?.parts
      ?.map((item) => item.text || "")
      .join("")
      .trim() || "";

    if (!text) {
      const reason = result?.candidates?.[0]?.finishReason || "EMPTY_RESPONSE";
      return res.status(502).json({ error: "Gemini tidak mengembalikan isi jawaban (" + reason + ").", model });
    }

    return res.status(200).json({ text, model });
  } catch (error) {
    const message = error.name === "AbortError"
      ? "Permintaan Gemini melewati batas waktu 25 detik. Coba satu halaman per foto."
      : (error.message || "Terjadi kesalahan pada server Gemini.");
    console.error("[api/gemini]", message);
    return res.status(500).json({ error: message, model });
  } finally {
    clearTimeout(timeout);
  }
}
