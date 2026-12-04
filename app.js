const $ = (selector) => document.querySelector(selector);
const startButton = $("#startButton");
const demoToggle = $("#demoToggle");
const statusDot = $("#statusDot");
const statusText = $("#statusText");
const statusHelp = $("#statusHelp");
const controllerInfo = $("#controllerInfo");
const vrDemo = $("#vrDemo");
const gyroStatus = $("#gyroStatus");
const directionName = $("#directionName");
const directionAngles = $("#directionAngles");
const fullscreenButton = $("#fullscreenButton");
let demo = false;
let orientationSeen = false;
let yaw = 0;
let pitch = 0;
let baseYaw = null;
let basePitch = null;
let smoothYaw = 0;
let smoothPitch = 0;
let lastDirection = "Frente";

function setStatus(active, title, help) {
  statusDot.classList.toggle("on", active);
  statusText.textContent = title;
  statusHelp.textContent = help;
}
function wrapAngle(value) {
  return ((value + 180) % 360 + 360) % 360 - 180;
}
function directionFromAngles() {
  if (pitch < -32) return "Cima";
  if (pitch > 38) return "Baixo";
  if (Math.abs(yaw) > 125) return "Atrás";
  if (yaw < -32) return "Esquerda";
  if (yaw > 32) return "Direita";
  return "Frente";
}
function showDirection(direction) {
  if (direction === lastDirection) return;
  lastDirection = direction;
  directionName.textContent = direction;
  document.querySelectorAll(".scene").forEach((scene) => {
    scene.dataset.direction = direction.toLowerCase();
  });
}
function screenAngle() {
  const a = screen.orientation && Number.isFinite(screen.orientation.angle)
    ? screen.orientation.angle
    : (typeof window.orientation === "number" ? window.orientation : 0);
  return ((a % 360) + 360) % 360;
}
function handleOrientation(event) {
  if (!demo || typeof event.beta !== "number" || typeof event.gamma !== "number") return;
  orientationSeen = true;

  // Em paisagem, beta acompanha principalmente a rotação horizontal do visor no Cardboard.
  const landscape = screenAngle() === 90 || screenAngle() === 270;
  const rawYaw = landscape ? event.beta : (typeof event.alpha === "number" ? event.alpha : event.gamma);
  const rawPitch = landscape ? event.gamma : event.beta;

  if (baseYaw === null || basePitch === null) {
    baseYaw = rawYaw;
    basePitch = rawPitch;
    smoothYaw = 0;
    smoothPitch = 0;
    gyroStatus.textContent = "Giroscópio ativo · calibrado";
    return;
  }
  const targetYaw = wrapAngle(rawYaw - baseYaw);
  const targetPitch = Math.max(-90, Math.min(90, rawPitch - basePitch));
  smoothYaw += wrapAngle(targetYaw - smoothYaw) * 0.22;
  smoothPitch += (targetPitch - smoothPitch) * 0.22;
  yaw = Math.round(smoothYaw);
  pitch = Math.round(smoothPitch);
  showDirection(directionFromAngles());
  directionAngles.textContent = "Yaw " + yaw + "° · Pitch " + pitch + "°";
  gyroStatus.textContent = "Giroscópio ativo · olhe ao redor";
}
async function startDemo() {
  demo = true;
  orientationSeen = false;
  baseYaw = basePitch = null;
  yaw = pitch = smoothYaw = smoothPitch = 0;
  lastDirection = "";
  vrDemo.hidden = false;
  showDirection("Frente");
  directionAngles.textContent = "Yaw 0° · Pitch 0°";
  controllerInfo.textContent = "Aguardando controles Bluetooth. O celular controla a direção da visão.";
  setStatus(true, "Mansão carregada", "Mova a cabeça para olhar ao redor da mansão.");
  gyroStatus.textContent = "Calibrando posição inicial…";
  window.removeEventListener("deviceorientation", handleOrientation, true);
  if (typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function") {
    try {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== "granted") {
        gyroStatus.textContent = "Permissão do sensor não concedida";
        setStatus(false, "Sensor bloqueado", "Permita o acesso aos sensores de movimento no navegador.");
        return;
      }
    } catch {
      gyroStatus.textContent = "Não foi possível acessar o sensor";
      return;
    }
  }
  window.addEventListener("deviceorientation", handleOrientation, true);
  setTimeout(() => {
    if (demo && !orientationSeen) {
      gyroStatus.textContent = "Sensor indisponível";
      setStatus(false, "Aguardando giroscópio", "Verifique a permissão de movimento do navegador.");
    }
  }, 3000);
}
function readControllers() {
  if (!navigator.getGamepads) return;
  const pads = Array.from(navigator.getGamepads()).filter(Boolean);
  controllerInfo.textContent = pads.length
    ? pads.map((pad, i) => (i + 1) + ". " + (pad.id || "Controle") + " · " + pad.buttons.length + " botões · " + pad.axes.length + " eixos").join(" | ")
    : "Nenhum Joy-Con detectado. Conecte por Bluetooth e pressione um botão.";
}
async function toggleVrFullscreen() {
  if (document.fullscreenElement || vrDemo.classList.contains("vr-fullscreen")) {
    if (document.fullscreenElement && document.exitFullscreen) {
      try { await document.exitFullscreen(); } catch {}
    }
    vrDemo.classList.remove("vr-fullscreen");
    fullscreenButton.textContent = "Entrar em tela cheia de VR";
    return;
  }
  try {
    if (vrDemo.requestFullscreen) await vrDemo.requestFullscreen({ navigationUI: "hide" });
    else vrDemo.classList.add("vr-fullscreen");
    fullscreenButton.textContent = "Sair da tela cheia";
    if (screen.orientation && screen.orientation.lock) {
      try { await screen.orientation.lock("landscape"); } catch {}
    }
  } catch {
    vrDemo.classList.add("vr-fullscreen");
    fullscreenButton.textContent = "Sair da tela cheia";
  }
}
fullscreenButton.addEventListener("click", toggleVrFullscreen);
document.addEventListener("fullscreenchange", () => {
  const active = document.fullscreenElement === vrDemo;
  if (!active) vrDemo.classList.remove("vr-fullscreen");
  fullscreenButton.textContent = active || vrDemo.classList.contains("vr-fullscreen")
    ? "Sair da tela cheia" : "Entrar em tela cheia de VR";
});
startButton.addEventListener("click", () => {
  window.removeEventListener("deviceorientation", handleOrientation, true);
  vrDemo.hidden = true;
  if (demoToggle.checked) startDemo();
  else {
    demo = false;
    setStatus(false, "Teste de controles", "Conecte os Joy-Con por Bluetooth e pressione um botão.");
    readControllers();
  }
});
demoToggle.addEventListener("change", () => {
  demo = false;
  window.removeEventListener("deviceorientation", handleOrientation, true);
  baseYaw = basePitch = null;
  vrDemo.hidden = true;
  setStatus(false, demoToggle.checked ? "Demonstração selecionada" : "Modo controles selecionado", "Toque em Entrar no teste para continuar.");
});
window.addEventListener("gamepadconnected", readControllers);
window.addEventListener("gamepaddisconnected", readControllers);
setInterval(readControllers, 700);
