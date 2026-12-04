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
let sensorSource = "deviceorientation";

function setStatus(active, title, help) {
  statusDot.classList.toggle("on", active);
  statusText.textContent = title;
  statusHelp.textContent = help;
}

function wrapAngle(value) {
  return ((value + 180) % 360 + 360) % 360 - 180;
}

function directionFromAngles() {
  if (pitch < -28) return "Cima";
  if (pitch > 35) return "Baixo";
  if (yaw < -32) return "Esquerda";
  if (yaw > 32) return "Direita";
  return "Frente";
}

function showDirection(direction) {
  const key = direction.toLowerCase();
  directionName.textContent = direction;
  document.querySelectorAll(".scene").forEach((scene) => {
    scene.dataset.direction = key;
  });
}

function getScreenAngle() {
  const angle = screen.orientation && typeof screen.orientation.angle === "number"
    ? screen.orientation.angle
    : (typeof window.orientation === "number" ? window.orientation : 0);
  return ((angle % 360) + 360) % 360;
}

function handleOrientation(event) {
  if (!demo || typeof event.beta !== "number" || typeof event.gamma !== "number") return;
  orientationSeen = true;

  // Compensa a rotação física da tela: no VR Box o telefone normalmente fica em paisagem.
  const screenAngle = getScreenAngle();
  let rawYaw;
  let rawPitch;
  if (screenAngle === 90 || screenAngle === 270) {
    rawYaw = screenAngle === 90 ? event.beta : -event.beta;
    rawPitch = screenAngle === 90 ? event.gamma : -event.gamma;
  } else {
    rawYaw = typeof event.alpha === "number" ? event.alpha : event.gamma;
    rawPitch = event.beta;
  }

  if (baseYaw === null || basePitch === null) {
    baseYaw = rawYaw;
    basePitch = rawPitch;
    smoothYaw = 0;
    smoothPitch = 0;
    gyroStatus.textContent = "Giroscópio ativo · posição inicial calibrada";
    return;
  }

  const targetYaw = wrapAngle(rawYaw - baseYaw);
  const targetPitch = Math.max(-90, Math.min(90, rawPitch - basePitch));
  // Suavização leve para reduzir tremores sem atrasar o movimento da cabeça.
  smoothYaw += (targetYaw - smoothYaw) * 0.28;
  smoothPitch += (targetPitch - smoothPitch) * 0.28;
  yaw = Math.round(smoothYaw);
  pitch = Math.round(smoothPitch);

  showDirection(directionFromAngles());
  directionAngles.textContent = "Yaw " + yaw + "° · Pitch " + pitch + "°";
  gyroStatus.textContent = "Giroscópio ativo · movimento relativo";
}

async function startDemo() {
  demo = true;
  orientationSeen = false;
  baseYaw = null;
  basePitch = null;
  yaw = 0;
  pitch = 0;
  smoothYaw = 0;
  smoothPitch = 0;
  vrDemo.hidden = false;
  showDirection("Frente");
  directionAngles.textContent = "Yaw 0° · Pitch 0°";
  controllerInfo.textContent = "Aguardando controles Bluetooth. A orientação do celular controla a perspectiva.";
  setStatus(true, "Mansão de referência carregada", "Visão estéreo. Mova a cabeça/celular para mudar de perspectiva.");
  gyroStatus.textContent = "Calibrando posição inicial…";

  window.removeEventListener("deviceorientation", handleOrientation, true);
  window.removeEventListener("deviceorientationabsolute", handleOrientation, true);

  if (typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function") {
    try {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== "granted") {
        gyroStatus.textContent = "Permissão do sensor não concedida";
        setStatus(false, "Sensor bloqueado", "Permita o acesso aos sensores de movimento nas configurações do navegador.");
        return;
      }
    } catch {
      gyroStatus.textContent = "Não foi possível acessar o sensor";
      return;
    }
  }

  // Usa o evento absoluto quando disponível e mantém o evento padrão como compatibilidade.
  window.addEventListener("deviceorientationabsolute", handleOrientation, true);
  window.addEventListener("deviceorientation", handleOrientation, true);
  setTimeout(() => {
    if (demo && !orientationSeen) {
      gyroStatus.textContent = "Sensor indisponível — verifique a permissão e o navegador";
      setStatus(false, "Aguardando giroscópio", "O navegador ainda não entregou dados de orientação.");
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
    if (vrDemo.requestFullscreen) {
      await vrDemo.requestFullscreen({ navigationUI: "hide" });
    } else {
      vrDemo.classList.add("vr-fullscreen");
    }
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
  window.removeEventListener("deviceorientationabsolute", handleOrientation, true);
  vrDemo.hidden = true;
  if (demoToggle.checked) {
    startDemo();
  } else {
    demo = false;
    setStatus(false, "Teste de controles", "Conecte os Joy-Con por Bluetooth e pressione um botão.");
    readControllers();
  }
});

demoToggle.addEventListener("change", () => {
  demo = false;
  window.removeEventListener("deviceorientation", handleOrientation, true);
  window.removeEventListener("deviceorientationabsolute", handleOrientation, true);
  baseYaw = null;
  basePitch = null;
  vrDemo.hidden = true;
  setStatus(false, demoToggle.checked ? "Demonstração selecionada" : "Modo controles selecionado", "Toque em Entrar no teste para continuar.");
});

window.addEventListener("gamepadconnected", readControllers);
window.addEventListener("gamepaddisconnected", readControllers);
setInterval(readControllers, 700);
