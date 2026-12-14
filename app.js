const $ = (s) => document.querySelector(s);
const messagesEl = $("#messages");
let history = [];
let recognition = null;
let voices = [];
let shortcuts = JSON.parse(localStorage.getItem("sexta.shortcuts") || "[]");

function setState(state, label) {
  document.body.classList.remove("listening","thinking","speaking");
  if (state) document.body.classList.add(state);
  $("#stateLabel").textContent = label || ({listening:"Estou ouvindo...",thinking:"Processando sua solicitação...",speaking:"Respondendo..."}[state] || "À sua disposição.");
  $("#statusText").textContent = state ? state.toUpperCase() : "ONLINE";
  $("#wave").classList.toggle("active", !!state);
}
function addMessage(role, text) {
  const row = document.createElement("div");
  row.className = `message ${role === "user" ? "user" : "bot"}`;
  const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = role === "user" ? "V" : "S";
  const bubble = document.createElement("div"); bubble.className = "bubble";
  const tag = document.createElement("small"); tag.textContent = role === "user" ? "VOCÊ" : "S.E.X.T.A.";
  const p = document.createElement("p"); p.textContent = text;
  bubble.append(tag,p); row.append(avatar,bubble); messagesEl.append(row); messagesEl.scrollTop = messagesEl.scrollHeight;
}
function speak(text) {
  if (!("speechSynthesis" in window) || !$("#autoSpeakToggle").checked) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pt-BR"; utterance.rate = 1.02; utterance.pitch = 1.08;
  voices = speechSynthesis.getVoices();
  const female = voices.find(v => /pt-BR/i.test(v.lang) && /female|luciana|francisca|brasil/i.test(v.name)) || voices.find(v => /pt-BR/i.test(v.lang));
  if (female) utterance.voice = female;
  utterance.onstart = () => setState("speaking","SEXTA-FEIRA está falando...");
  utterance.onend = () => setState("", "À sua disposição.");
  speechSynthesis.speak(utterance);
}
function localCommand(text) {
  const t = text.toLowerCase();
  if (t.includes("spotify")) { window.open("https://open.spotify.com/", "_blank", "noopener"); return "Abrindo o Spotify. Para controlar músicas e playlists diretamente, precisaremos configurar a integração oficial."; }
  if (t.includes("youtube")) { window.open("https://youtube.com/", "_blank", "noopener"); return "Abrindo o YouTube."; }
  if (t.includes("github")) { window.open("https://github.com/", "_blank", "noopener"); return "Abrindo o GitHub."; }
  return null;
}
async function sendMessage(text) {
  text = text.trim(); if (!text) return;
  addMessage("user", text); history.push({role:"user",content:text});
  $("#messageInput").value = "";
  const local = localCommand(text);
  if (local) { addMessage("bot",local); history.push({role:"model",content:local}); speak(local); return; }
  setState("thinking");
  try {
    const res = await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history})});
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Falha ao conversar com o servidor.");
    const answer = data.answer || "Não recebi uma resposta.";
    history.push({role:"model",content:answer}); addMessage("bot",answer); speak(answer);
  } catch (err) {
    const msg = `Não consegui acessar minha inteligência: ${err.message}`;
    addMessage("bot",msg); setState("", "Verifique a conexão do servidor.");
  } finally { if (!document.body.classList.contains("speaking")) setState(""); }
}
$("#chatForm").addEventListener("submit",e=>{e.preventDefault();sendMessage($("#messageInput").value);});
$("#micBtn").addEventListener("click",()=>{
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $("#voiceHint").textContent = "Este navegador não oferece reconhecimento de voz. Digite seu comando."; return; }
  if (recognition) { recognition.stop(); recognition = null; return; }
  recognition = new SR(); recognition.lang="pt-BR"; recognition.interimResults=false; recognition.maxAlternatives=1;
  recognition.onstart=()=>setState("listening");
  recognition.onresult=e=>{const text=e.results[0][0].transcript;$("#messageInput").value=text;sendMessage(text);};
  recognition.onerror=e=>{ $("#voiceHint").textContent = "Microfone: " + e.error; setState(""); };
  recognition.onend=()=>{recognition=null;if(!document.body.classList.contains("thinking"))setState("");};
  recognition.start();
});
$("#stopVoiceBtn").onclick=()=>{if("speechSynthesis"in window)speechSynthesis.cancel();if(recognition)recognition.stop();setState("");};
$("#clearChat").onclick=()=>{history=[];messagesEl.innerHTML="";addMessage("bot","Conversa limpa. Sistemas disponíveis.");};
function showView(view){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  document.querySelectorAll(".nav[data-view]").forEach(v=>v.classList.toggle("active",v.dataset.view===view));
  $("#"+view+"View").classList.add("active");
  $("#pageTitle").textContent=({assistant:"Assistente",apps:"Aplicativos",custom:"Personalização"})[view];
  $("#sidebar").classList.remove("open");
}
document.querySelectorAll(".nav[data-view]").forEach(b=>b.onclick=()=>showView(b.dataset.view));
$("#menuBtn").onclick=()=>$("#sidebar").classList.toggle("open");
const dlg=$("#settingsDialog"); $("#settingsBtn").onclick=()=>dlg.showModal(); $("#settingsTop").onclick=()=>dlg.showModal();
async function checkServer(){
  try{const r=await fetch("/api/health");const d=await r.json();$("#connectionText").textContent="Servidor conectado";$("#serverInfo").textContent="Conectado";$("#modelInfo").textContent=d.model||"Gemini";}catch(e){$("#connectionText").textContent="Servidor indisponível";$("#serverInfo").textContent="Não conectado";}
}
checkServer();
function applyColor(color){
  document.documentElement.style.setProperty("--accent",color);
  const n=color.slice(1);const rgb=[0,2,4].map(i=>parseInt(n.slice(i,i+2),16)).join(",");
  document.documentElement.style.setProperty("--accent-rgb",rgb);
  localStorage.setItem("sexta.color",color);
  document.querySelectorAll(".swatch").forEach(s=>s.classList.toggle("selected",s.dataset.color===color));
}
document.querySelectorAll(".swatch").forEach(s=>s.onclick=()=>applyColor(s.dataset.color));
applyColor(localStorage.getItem("sexta.color")||"#54d9ff");
$("#glowRange").oninput=e=>{document.documentElement.style.setProperty("--glow",e.target.value/100);localStorage.setItem("sexta.glow",e.target.value);};
$("#glowRange").value=localStorage.getItem("sexta.glow")||75;$("#glowRange").dispatchEvent(new Event("input"));
$("#animationToggle").onchange=e=>document.body.classList.toggle("no-motion",!e.target.checked);
$("#autoSpeakToggle").checked=localStorage.getItem("sexta.autoSpeak")!=="false";
$("#autoSpeakToggle").onchange=e=>localStorage.setItem("sexta.autoSpeak",e.target.checked);
$("#animationToggle").checked=localStorage.getItem("sexta.animations")!=="false";
$("#animationToggle").onchange=e=>{document.body.classList.toggle("no-motion",!e.target.checked);localStorage.setItem("sexta.animations",e.target.checked);};
document.body.classList.toggle("no-motion",!$("#animationToggle").checked);
$("#addShortcut").onclick=()=>$("#shortcutDialog").showModal();
$("#closeShortcut").onclick=()=>$("#shortcutDialog").close();
$("#shortcutForm").onsubmit=e=>{
  e.preventDefault();const name=$("#shortcutName").value.trim(),url=$("#shortcutUrl").value.trim();
  try{const u=new URL(url);if(u.protocol!=="https:")throw new Error();}catch{alert("Informe um endereço HTTPS válido.");return;}
  shortcuts.push({name,url});localStorage.setItem("sexta.shortcuts",JSON.stringify(shortcuts));renderShortcuts();$("#shortcutDialog").close();e.target.reset();
};
function renderShortcuts(){
  document.querySelectorAll(".custom-shortcut").forEach(x=>x.remove());
  shortcuts.forEach(s=>{const a=document.createElement("a");a.className="app-card custom-shortcut";a.href=s.url;a.target="_blank";a.rel="noopener";a.innerHTML='<span class="app-icon">↗</span>';const b=document.createElement("b");b.textContent=s.name;const sm=document.createElement("small");sm.textContent=s.url;a.append(b,sm);$(".app-grid").append(a);});
}
renderShortcuts();
if("serviceWorker"in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("/static/sw.js").catch(()=>{});
