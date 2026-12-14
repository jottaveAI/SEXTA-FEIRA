# S.E.X.T.A. — Assistente Pessoal

Primeira versão web da S.E.X.T.A., com interface futurista, animação de estado, chat com Gemini, voz do navegador, temas e atalhos.

## Arquitetura

- Front-end: HTML, CSS e JavaScript.
- Back-end: Python + Flask.
- IA: Gemini API chamada pelo servidor.
- Hospedagem sugerida: Render (serviço Python conectado ao repositório GitHub).
- PWA: pode ser instalada pelo navegador quando publicada em HTTPS.

**Importante:** GitHub Pages sozinho não executa Python. Este projeto usa o GitHub como repositório e o Render para executar o servidor Flask e servir a interface.

## Rodar localmente

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS/Termux:
source .venv/bin/activate

pip install -r requirements.txt
```

Configure a variável `GEMINI_API_KEY` no ambiente e rode:

```bash
python app.py
```

Abra `http://127.0.0.1:5000`.

## Publicar

1. Crie um repositório GitHub novo, por exemplo `sexta-feira`.
2. Envie todos os arquivos desta pasta para a raiz do repositório.
3. No Render, crie um **New Web Service** e conecte o repositório.
4. O arquivo `render.yaml` já define build, inicialização e variáveis.
5. No painel do Render, adicione `GEMINI_API_KEY` com sua chave real. Não coloque a chave no código, no HTML ou no GitHub.
6. Faça o deploy e abra a URL HTTPS gerada.

Modelo padrão configurado: `gemini-3.8-flash`. Se sua chave/projeto não tiver acesso a esse modelo, altere `GEMINI_MODEL` nas variáveis do serviço para um modelo disponível na sua conta.

## O que já funciona nesta versão

- Interface responsiva para celular e PC.
- Animação visual do núcleo e estados de ouvindo, pensando e falando.
- Chat com Gemini via servidor Python.
- Fala e reconhecimento de voz quando suportados pelo navegador.
- Seleção automática de uma voz pt-BR disponível no dispositivo.
- Personalização de cor, brilho e animações.
- Atalhos web personalizados e abertura do Spotify/YouTube/GitHub.
- Histórico temporário da conversa enquanto a página permanece aberta.

## O que requer etapas adicionais

- **Controle completo do Spotify:** integrar OAuth e Spotify Web API; o atalho atual apenas abre o Spotify.
- **Abrir APKs e listar aplicativos instalados:** requer um app Android nativo (Kotlin) com permissões explícitas. Uma página HTML não pode enumerar apps instalados.
- **Reconhecimento facial/biometria segura:** requer integração nativa com `BiometricPrompt` do Android. Esta versão não captura nem armazena imagens faciais.
- **Controle do PC:** requer um agente desktop separado, instalado e autorizado no computador.
- **Ativação contínua por palavra-chave:** depende de serviço nativo e permissões de microfone; o navegador só reconhece voz quando iniciado pelo usuário.
- **Contas e memória persistente multiusuário:** ainda não incluídas; precisam de autenticação e banco de dados.

## Segurança

- Nunca commite `.env` ou chaves de API.
- Configure `GEMINI_API_KEY` somente nas variáveis secretas do host.
- Não exponha um agente de controle do PC diretamente à internet sem autenticação forte.
- Não use reconhecimento facial caseiro para substituir a biometria segura do Android.
