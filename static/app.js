
const $ = selector => document.querySelector(selector);

let registerMode = false;
let recognition = null;
let listening = false;
let cameraStream = null;
let faceTimer = null;

const auth = $("#auth");
const app = $("#app");
const messages = $("#messages");


async function api(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await res.json().catch(() => ({
        error: "Resposta inválida do servidor."
    }));

    if (!res.ok) {
        throw new Error(data.error || "Falha na solicitação.");
    }

    return data;
}


function showApp(username) {
    auth.classList.add("hidden");
    app.classList.remove("hidden");

    $("#userLabel").textContent = username;

    loadHistory();
}


function addMessage(role, text) {
    const el = document.createElement("div");

    el.className =
        "message " + (role === "user" ? "user" : "assistant");

    const label = document.createElement("small");

    label.textContent =
        role === "user" ? "VOCÊ" : "S.E.X.T.A.-FEIRA";

    const p = document.createElement("p");

    p.textContent = text;

    el.append(label, p);

    messages.append(el);

    messages.scrollTop = messages.scrollHeight;
}


async function loadHistory() {
    try {
        const data = await api("/api/history");

        messages.innerHTML = "";

        if (!data.messages.length) {
            addMessage(
                "assistant",
                "Sistemas inicializados. Como posso ajudar?"
            );
        }

        data.messages.forEach(message => {
            addMessage(message.role, message.content);
        });

    } catch (error) {
        addMessage("assistant", error.message);
    }
}


// AUTENTICAÇÃO

$("#toggleAuth").onclick = () => {
    registerMode = !registerMode;

    $("#authSubmit").textContent =
        registerMode ? "CRIAR CONTA" : "ENTRAR";

    $("#toggleAuth").textContent =
        registerMode ? "Já tenho uma conta" : "Criar uma conta";

    $("#authError").textContent = "";

    $("#password").autocomplete =
        registerMode ? "new-password" : "current-password";
};


$("#authForm").onsubmit = async event => {
    event.preventDefault();

    $("#authError").textContent = "";

    const username = $("#username").value.trim();
    const password = $("#password").value;

    try {
        const data = await api(
            registerMode ? "/api/register" : "/api/login",
            {
                method: "POST",
                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        showApp(data.username);

    } catch (error) {
        $("#authError").textContent = error.message;
    }
};


// SAIR

$("#logout").onclick = async () => {
    stopCamera();
    stopVoice();

    await api("/api/logout", {
        method: "POST"
    });

    app.classList.add("hidden");
    auth.classList.remove("hidden");
};


// CHAT COM GEMINI

async function send(text) {
    const prompt = text.trim();

    if (!prompt) return;

    addMessage("user", prompt);

    $("#prompt").value = "";

    $("#typing").textContent = "PROCESSING";

    $("#faceCore").style.transform = "scale(1.05)";

    try {
        const data = await api("/api/chat", {
            method: "POST",
            body: JSON.stringify({
                message: prompt
            })
        });

        addMessage("assistant", data.reply);

        speak(data.reply);

    } catch (error) {
        addMessage("assistant", error.message);

    } finally {
        $("#typing").textContent = "READY";
        $("#faceCore").style.transform = "";
    }
}


$("#chatForm").onsubmit = event => {
    event.preventDefault();

    send($("#prompt").value);
};


document.querySelectorAll("[data-command]").forEach(button => {
    button.onclick = () => {
        send(button.dataset.command);
    };
});


// SPOTIFY

$("#spotify").onclick = () => {
    window.open(
        "https://open.spotify.com/",
        "_blank",
        "noopener"
    );
};


// LIMPAR CONVERSA VISUAL

$("#clearChat").onclick = () => {
    messages.innerHTML = "";

    addMessage(
        "assistant",
        "Conversa limpa da tela. O histórico salvo permanece no servidor."
    );
};


// VOZ SINTETIZADA

function speak(text) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "pt-BR";
    utterance.rate = 1.02;

    const voices = window.speechSynthesis.getVoices();

    utterance.voice =
        voices.find(v =>
            /pt-BR/i.test(v.lang) &&
            /female|feminina|Luciana|Francisca/i.test(v.name)
        ) ||
        voices.find(v => /pt-BR/i.test(v.lang)) ||
        null;

    utterance.onstart = () => {
        $("#voiceState").textContent = "SPEAKING";

        $("#faceCore").classList.add("speaking");
    };

    utterance.onend = () => {
        $("#voiceState").textContent =
            listening ? "LISTENING" : "STANDBY";

        $("#faceCore").classList.remove("speaking");
    };

    window.speechSynthesis.speak(utterance);
}


// RECONHECIMENTO DE VOZ

function startVoice() {
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        addMessage(
            "assistant",
            "Este navegador não oferece reconhecimento de voz. Use Chrome ou Edge atualizado."
        );

        return;
    }

    recognition = new SpeechRecognition();

    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = event => {
        const transcript =
            event.results[event.results.length - 1][0].transcript.trim();

        if (transcript.toUpperCase().includes("SEXTA-FEIRA")) {
            const command = transcript
                .replace(/sexta[- ]feira[, ]*/i, "")
                .trim();

            if (command) {
                send(command);
            } else {
                speak("Estou ouvindo.");
            }

        } else if (listening) {
            send(transcript);
        }
    };

    recognition.onerror = () => {
        $("#voiceState").textContent = "VOICE ERROR";
    };

    recognition.onend = () => {
        if (listening) {
            try {
                recognition.start();
            } catch (_) {}
        }
    };

    listening = true;

    recognition.start();

    $("#voiceState").textContent = "LISTENING";

    $("#voiceBtn").textContent =
        "DESATIVAR COMANDO DE VOZ";
}


function stopVoice() {
    listening = false;

    if (recognition) {
        recognition.stop();
    }

    recognition = null;

    $("#voiceState").textContent = "STANDBY";

    $("#voiceBtn").textContent =
        "ATIVAR COMANDO DE VOZ";
}


$("#voiceBtn").onclick = () => {
    listening ? stopVoice() : startVoice();
};


// RECONHECIMENTO FACIAL

async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
        addMessage(
            "assistant",
            "Câmera indisponível neste navegador."
        );

        return;
    }

    try {
        cameraStream =
            await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user"
                },
                audio: false
            });

        $("#camera").srcObject = cameraStream;

        $("#cameraOverlay").classList.add("hidden");

        $("#cameraState").textContent = "ACTIVE";

        $("#faceStatus").textContent =
            "CARREGANDO MODELO FACIAL";

        await faceapi.nets.tinyFaceDetector.loadFromUri(
            "https://justadudewhohacks.github.io/face-api.js/models"
        );

        faceTimer = setInterval(async () => {
            const video = $("#camera");

            if (video.readyState < 2) return;

            const result =
                await faceapi.detectAllFaces(
                    video,
                    new faceapi.TinyFaceDetectorOptions()
                );

            $("#faceStatus").textContent =
                result.length
                    ? "ROSTO DETECTADO"
                    : "NENHUM ROSTO DETECTADO";

            $("#cameraState").textContent =
                result.length
                    ? "FACE FOUND"
                    : "SCANNING";

        }, 900);

        $("#cameraBtn").textContent =
            "DESATIVAR DETECÇÃO FACIAL";

    } catch (error) {
        stopCamera();

        addMessage(
            "assistant",
            "Não foi possível iniciar a câmera ou carregar o modelo facial. Verifique a permissão e a conexão."
        );
    }
}


function stopCamera() {
    if (faceTimer) {
        clearInterval(faceTimer);
    }

    faceTimer = null;

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => {
            track.stop();
        });
    }

    cameraStream = null;

    $("#camera").srcObject = null;

    $("#cameraOverlay").classList.remove("hidden");

    $("#cameraState").textContent = "OFFLINE";

    $("#faceStatus").textContent =
        "INTERFACE EM ESPERA";

    $("#cameraBtn").textContent =
        "ATIVAR DETECÇÃO FACIAL";
}


$("#cameraBtn").onclick = () => {
    cameraStream ? stopCamera() : startCamera();
};


// RELÓGIO

function tick() {
    const date = new Date();

    $("#clock").textContent =
        date.toLocaleTimeString("pt-BR");

    $("#date").textContent =
        date.toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "2-digit",
            month: "long"
        });
}

setInterval(tick, 1000);

tick();


// INICIALIZAÇÃO

(async () => {
    if ("serviceWorker" in navigator) {
        navigator.serviceWorker
            .register("/static/sw.js")
            .catch(() => {});
    }

    try {
        const data = await api("/api/me");

        if (data.authenticated) {
            showApp(data.username);
        }

    } catch (_) {}
})();
