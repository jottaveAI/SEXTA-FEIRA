import os
import requests
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder="static", static_url_path="/static")

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
SYSTEM_PROMPT = """
Você é S.E.X.T.A. (Sexta-Feira), uma assistente pessoal digital.
Fale sempre em português brasileiro, com voz textual feminina, natural, objetiva e inteligente.
Seu nome de ativação é SEXTA-FEIRA. Não diga que executou ações no dispositivo se apenas explicou como fazê-las.
Quando um pedido exigir permissões Android, acesso a aplicativos instalados, biometria ou controle do PC,
explique claramente os limites do navegador e indique que isso requer o aplicativo nativo/serviço autorizado.
Nunca peça ao usuário para enviar chaves API, senhas ou códigos de autenticação no chat.
Seja concisa e prática.
"""

@app.get("/")
def index():
    return send_from_directory("static", "index.html")

@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "SEXTA-FEIRA", "model": MODEL})

@app.post("/api/chat")
def chat():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return jsonify({"error": "O servidor ainda não tem GEMINI_API_KEY configurada."}), 503

    data = request.get_json(silent=True) or {}
    messages = data.get("messages", [])
    if not isinstance(messages, list) or not messages:
        return jsonify({"error": "Envie ao menos uma mensagem."}), 400

    contents = []
    for item in messages[-16:]:
        role = item.get("role")
        content = item.get("content", "")
        if role not in ("user", "model") or not isinstance(content, str):
            continue
        content = content.strip()[:8000]
        if content:
            contents.append({"role": role, "parts": [{"text": content}]})

    if not contents or contents[-1]["role"] != "user":
        return jsonify({"error": "A última mensagem precisa ser do usuário."}), 400

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    payload = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {"maxOutputTokens": 900}
    }
    try:
        response = requests.post(
            url,
            params={"key": api_key},
            json=payload,
            timeout=45
        )
        if not response.ok:
            try:
                detail = response.json().get("error", {}).get("message", "Falha no provedor Gemini.")
            except Exception:
                detail = "Falha no provedor Gemini."
            return jsonify({"error": detail}), response.status_code

        result = response.json()
        parts = result.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        answer = "\n".join(p.get("text", "") for p in parts if p.get("text"))
        if not answer:
            answer = "Não consegui gerar uma resposta. Tente novamente."
        return jsonify({"answer": answer})
    except requests.Timeout:
        return jsonify({"error": "O Gemini demorou demais para responder. Tente novamente."}), 504
    except requests.RequestException:
        return jsonify({"error": "Não foi possível alcançar o serviço Gemini."}), 502

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)
