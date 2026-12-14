# S.E.X.T.A. — assistente pessoal

## O que está incluído
- Interface web responsiva estilo central holográfica, com rosto animado em CSS/SVG.
- Chat com backend Flask + Gemini.
- Voz do navegador/Android (Web Speech API), quando suportada.
- Reconhecimento de fala quando suportado pelo navegador.
- Voz premium opcional via ElevenLabs (chaves somente no servidor).
- PWA instalável e fallback de interface offline.
- `normalize.css` local para reduzir diferenças de estilo entre navegadores.
- Projeto Android nativo inicial com autenticação biométrica do sistema e serviço em primeiro plano demonstrativo.

## Publicação
1. Envie o conteúdo deste projeto para a raiz do repositório GitHub.
2. No Render, crie um Web Service conectado ao repositório. O `render.yaml` já define build e start.
3. Configure `GEMINI_API_KEY` como variável secreta no Render.
4. Opcional: configure `ELEVENLABS_API_KEY` e `ELEVENLABS_VOICE_ID` para TTS premium.
5. Abra a URL HTTPS do Render. Para instalar como PWA, use "Adicionar à tela inicial".

## Voz
A voz original dos filmes da Marvel não é fornecida por este projeto. A voz do navegador depende das vozes instaladas no dispositivo. ElevenLabs é opcional e requer conta, chave e voz licenciada/permitida. Nunca coloque chaves no JavaScript ou no GitHub.

## Compatibilidade real
A interface e o chat funcionam em navegadores modernos. Reconhecimento de fala e vozes variam por navegador/OS; Safari/iOS e alguns navegadores podem não oferecer `SpeechRecognition`. O botão de digitação continua disponível.
A PWA não pode manter microfone ou palavra de ativação permanentemente em segundo plano em todos os navegadores. Para tarefas contínuas é necessário app nativo, permissões e serviço em primeiro plano, sujeito às regras do Android.
Biometria facial não é acessível diretamente pelo HTML. O módulo Android usa `BiometricPrompt`, que aceita o método biométrico seguro configurado no aparelho (rosto, impressão digital ou PIN conforme o dispositivo). Não captura nem armazena fotos do rosto.
O serviço Android incluído é uma base de integração, não um agente completo de comandos de PC nem um hotword sempre ativo. Teste e adapte antes de uso diário.

## Desenvolvimento local
`python -m venv .venv`, ative o ambiente, `pip install -r requirements.txt`, configure `GEMINI_API_KEY` e execute `python app.py`.
