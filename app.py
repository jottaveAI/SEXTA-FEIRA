import os, requests
from flask import Flask, request, jsonify, send_from_directory
from pathlib import Path

ROOT = Path(__file__).parent
app = Flask(__name__, static_folder="static", static_url_path="")

@app.get("/")
def home():
    return send_from_directory(ROOT / "static", "index.html")

@app.get("/api/health")
def health():
    return jsonify({"ok": True, "assistant": "SEXTA-FEIRA"})

@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True) or {}
    message = str(data.get("message", "")).strip()
    history = data.get("history", [])
    if not message:
        return jsonify({"error": "Mensagem vazia."}), 400
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        return jsonify({"reply": "A interface está funcionando, mas falta configurar GEMINI_API_KEY no servidor."})
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    prompt = (
        "Você é S.E.X.T.A. (SEXTA-FEIRA), uma assistente pessoal em português brasileiro. "
        "Seja objetiva, competente e natural. Não afirme executar ações que não executou. "
        "Ajude o usuário com tecnologia, organização e tarefas autorizadas.\n\n"
        f"Histórico recente: {history[-12:]}\nUsuário: {message}"
    )
    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        r = requests.post(url, params={"key": key},
            json={"contents":[{"parts":[{"text":prompt}]}],
                  "generationConfig":{"temperature":0.7,"maxOutputTokens":700}}, timeout=45)
        r.raise_for_status()
        result = r.json()["candidates"][0]["content"]["parts"][0]["text"]
        return jsonify({"reply": result})
    except Exception as exc:
        return jsonify({"error": "Falha ao consultar a IA.", "detail": str(exc)[:240]}), 502

@app.post("/api/voice")
def voice():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", "")).strip()[:3000]
    api_key = os.getenv("ELEVENLABS_API_KEY")
    voice_id = os.getenv("ELEVENLABS_VOICE_ID")
    if not api_key or not voice_id:
        return jsonify({"error": "Voz premium não configurada."}), 503
    try:
        r = requests.post(
            f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
            headers={"xi-api-key": api_key, "Content-Type": "application/json",
                     "Accept": "audio/mpeg"},
            json={"text": text, "model_id": "eleven_multilingual_v2",
                  "voice_settings": {"stability": 0.48, "similarity_boost": 0.78}},
            timeout=45)
        r.raise_for_status()
        from flask import Response
        return Response(r.content, mimetype="audio/mpeg")
    except Exception as exc:
        return jsonify({"error": "Falha na voz premium.", "detail": str(exc)[:200]}), 502

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")))
