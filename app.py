
import os
import sqlite3
import secrets
import requests

from functools import wraps
from flask import Flask, request, jsonify, session, send_from_directory
from werkzeug.security import generate_password_hash, check_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get(
    "DATABASE_PATH",
    os.path.join(BASE_DIR, "sexta.db")
)

app = Flask(__name__, static_folder="static", static_url_path="/static")

app.secret_key = os.environ.get("SECRET_KEY", secrets.token_hex(32))

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.environ.get("RENDER", "") == "true",
    PERMANENT_SESSION_LIFETIME=60 * 60 * 24 * 30
)


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id)
            )
        """)


init_db()


def login_required(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        if not session.get("user_id"):
            return jsonify(error="Faça login para continuar."), 401

        return fn(*args, **kwargs)

    return wrapped


@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/health")
def health():
    return jsonify(
        status="ok",
        app="SEXTA-FEIRA"
    )


@app.post("/api/register")
def register():
    data = request.get_json(silent=True) or {}

    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if len(username) < 3 or len(username) > 32:
        return jsonify(
            error="O usuário deve ter entre 3 e 32 caracteres."
        ), 400

    if len(password) < 8:
        return jsonify(
            error="A senha precisa ter pelo menos 8 caracteres."
        ), 400

    try:
        with db() as conn:
            cur = conn.execute(
                "INSERT INTO users(username,password_hash) VALUES(?,?)",
                (username, generate_password_hash(password))
            )

            user_id = cur.lastrowid

        session.clear()
        session["user_id"] = user_id
        session["username"] = username
        session.permanent = True

        return jsonify(
            ok=True,
            username=username
        )

    except sqlite3.IntegrityError:
        return jsonify(
            error="Esse nome de usuário já está em uso."
        ), 409


@app.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}

    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    with db() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE username=?",
            (username,)
        ).fetchone()

    if not user or not check_password_hash(
        user["password_hash"], password
    ):
        return jsonify(
            error="Usuário ou senha incorretos."
        ), 401

    session.clear()
    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session.permanent = True

    return jsonify(
        ok=True,
        username=user["username"]
    )


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@app.get("/api/me")
def me():
    if not session.get("user_id"):
        return jsonify(authenticated=False)

    return jsonify(
        authenticated=True,
        username=session.get("username")
    )


@app.get("/api/history")
@login_required
def history():
    with db() as conn:
        rows = conn.execute("""
            SELECT role, content
            FROM messages
            WHERE user_id=?
            ORDER BY id DESC
            LIMIT 40
        """, (session["user_id"],)).fetchall()

    return jsonify(
        messages=[
            {
                "role": row["role"],
                "content": row["content"]
            }
            for row in reversed(rows)
        ]
    )


@app.post("/api/chat")
@login_required
def chat():
    data = request.get_json(silent=True) or {}

    prompt = str(data.get("message", "")).strip()

    if not prompt:
        return jsonify(error="Digite uma mensagem."), 400

    if len(prompt) > 8000:
        return jsonify(error="Mensagem muito longa."), 413

    api_key = os.environ.get("GEMINI_API_KEY")

    if not api_key:
        return jsonify(
            error="GEMINI_API_KEY não foi configurada no servidor."
        ), 503

    with db() as conn:
        prior = conn.execute("""
            SELECT role, content
            FROM messages
            WHERE user_id=?
            ORDER BY id DESC
            LIMIT 12
        """, (session["user_id"],)).fetchall()

    contents = []

    for row in reversed(prior):
        contents.append({
            "role": "model" if row["role"] == "assistant" else "user",
            "parts": [{"text": row["content"]}]
        })

    contents.append({
        "role": "user",
        "parts": [{"text": prompt}]
    })

    system = (
        "Você é S.E.X.T.A.-FEIRA, uma assistente virtual pessoal "
        "em português do Brasil. Fale de forma objetiva, inteligente "
        "e natural. Sua personalidade é inspirada em uma assistente "
        "futurista. Não afirme controlar dispositivos ou executar "
        "ações que não realizou."
    )

    url = (
        "https://generativelanguage.googleapis.com/"
        "v1beta/models/gemini-2.5-flash:generateContent"
    )

    try:
        response = requests.post(
            url,
            params={"key": api_key},
            json={
                "system_instruction": {
                    "parts": [{"text": system}]
                },
                "contents": contents,
                "generationConfig": {
                    "temperature": 0.7,
                    "maxOutputTokens": 1200
                }
            },
            timeout=45
        )

        response.raise_for_status()

        payload = response.json()

        answer = payload["candidates"][0]["content"]["parts"][0]["text"].strip()

    except requests.Timeout:
        return jsonify(
            error="O serviço de IA demorou demais para responder."
        ), 504

    except (
        requests.RequestException,
        KeyError,
        IndexError,
        ValueError
    ):
        return jsonify(
            error="Não foi possível obter resposta do Gemini. "
                  "Verifique a chave e tente novamente."
        ), 502

    with db() as conn:
        conn.execute(
            "INSERT INTO messages(user_id,role,content) VALUES(?,?,?)",
            (session["user_id"], "user", prompt)
        )

        conn.execute(
            "INSERT INTO messages(user_id,role,content) VALUES(?,?,?)",
            (session["user_id"], "assistant", answer)
        )

    return jsonify(reply=answer)


@app.get("/<path:path>")
def static_files(path):
    return send_from_directory(app.static_folder, path)


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
    )
