export default async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const apiKey = Netlify.env.get("GEMINI_API_KEY");
  if (!apiKey) return Response.json({ error: "GEMINI_API_KEY fehlt in den Netlify-Umgebungsvariablen." }, { status: 500 });
  try {
    const body = await req.json();
    const message = String(body.message || "").trim();
    if (!message || message.length > 6000) return Response.json({ error: "Nachricht fehlt oder ist zu lang." }, { status: 400 });
    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const system = typeof body.system === "string" ? body.system.slice(0, 2500) : "Du bist ein hilfreicher Assistent.";
    const transcript = history.map(x => `${x.role === "assistant" ? "MONEYMAKER" : "NUTZER"}: ${String(x.text || "").slice(0, 4000)}`).join("\n");
    const prompt = `${system}\n\nBISHERIGER CHAT:\n${transcript}\n\nNUTZER: ${message}`;
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" }, body: JSON.stringify({ model: "gemini-3.8-flash", input: prompt, store: false }) });
    const data = await upstream.json();
    if (!upstream.ok) return Response.json({ error: data.error?.message || `Gemini API Fehler (${upstream.status})` }, { status: 502 });
    const output = data.output_text || (data.steps || []).filter(s => s.type === "model_output").flatMap(s => s.content || []).filter(c => c.type === "text").map(c => c.text).join("\n");
    return Response.json({ reply: output || "Ich habe leider keine Textantwort erhalten." });
  } catch (e) { return Response.json({ error: "Interner Fehler beim Verarbeiten der Anfrage." }, { status: 500 }); }
};
