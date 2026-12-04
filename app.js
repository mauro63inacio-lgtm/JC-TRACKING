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

function setStatus(active, title, help) {
  statusDot.classList.toggle("on", active);
  statusText.textContent = title;
  statusHelp.textContent = help;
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

function handleOrientation(event) {
  if (!demo || typeof event.beta !== "number" || typeof event.gamma !== "number") return;
  orientationSeen = true;
  yaw = Math.round(event.gamma);
  pitch = Math.round(event.beta - 45);
  const direction = directionFromAngles();
  showDirection(direction);
  directionAngles.textContent = "Yaw " + yaw + "° · Pitch " + pitch + "°";
  gyroStatus.textContent = "Sensor ativo · " + direction;
}

async function startDemo() {
  demo = true;
  orientationSeen = false;
  vrDemo.hidden = false;
  showDirection("Frente");
  directionAngles.textContent = "Yaw 0° · Pitch 0°";
  controllerInfo.textContent = "A imagem original de seis direções está carregada. A demonstração usa o sensor de orientação do celular.";
  setStatus(true, "Mansão de referência carregada", "Visão estéreo com a imagem aprovada. Mova o celular para mudar de perspectiva.");
  gyroStatus.textContent = "Solicitando orientação do celular…";
  window.removeEventListener("deviceorientation", handleOrientation);
  if (typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function") {
    try {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== "granted") {
        gyroStatus.textContent = "Permissão do sensor não concedida";
        return;
      }
    } catch {
      gyroStatus.textContent = "Não foi possível acessar o sensor";
      return;
    }
  }
  window.addEventListener("deviceorientation", handleOrientation, true);
  setTimeout(() => {
    if (demo && !orientationSeen) gyroStatus.textContent = "Sensor indisponível neste navegador/aparelho";
  }, 2500);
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
  vrDemo.hidden = true;
  setStatus(false, demoToggle.checked ? "Demonstração selecionada" : "Modo controles selecionado", "Toque em Entrar no teste para continuar.");
});

window.addEventListener("gamepadconnected", readControllers);
window.addEventListener("gamepaddisconnected", readControllers);
setInterval(readControllers, 700);
