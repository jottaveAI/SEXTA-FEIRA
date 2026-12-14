
# S.E.X.T.A.-FEIRA

Assistente pessoal virtual com interface futurista, integração Gemini, contas de usuário, histórico, voz e detecção facial.

## Estrutura

SEXTA-FEIRA/
├── app.py
├── requirements.txt
├── render.yaml
├── README.md
└── static/
    ├── index.html
    ├── style.css
    ├── app.js
    ├── manifest.json
    └── sw.js

## Executar localmente

1. Instale Python 3.11 ou superior.
2. Crie um ambiente virtual:

python -m venv .venv

3. Instale as dependências:

pip install -r requirements.txt

4. Configure GEMINI_API_KEY e SECRET_KEY.
5. Execute:

python app.py

6. Acesse:

http://localhost:5000

## Render

Build Command:

pip install -r requirements.txt

Start Command:

gunicorn app:app

Configure GEMINI_API_KEY como variável secreta.

O render.yaml prevê um disco persistente para o banco SQLite. Confirme a disponibilidade do disco no plano contratado.

## Recursos

- Gemini API no servidor.
- Cadastro e login.
- Senhas armazenadas com hash.
- Histórico individual por usuário.
- Reconhecimento de voz pelo navegador.
- Síntese de voz.
- Detecção facial.
- Interface responsiva.
- Instalação como PWA.

## Limitações

O reconhecimento de voz depende do navegador e não garante funcionamento contínuo em segundo plano.

A detecção facial detecta rostos, mas não identifica pessoas.

O Spotify abre o aplicativo ou site. Controle completo exige integração OAuth oficial.
