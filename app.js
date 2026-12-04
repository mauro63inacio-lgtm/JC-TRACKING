const $ = (selector) => document.querySelector(selector);
const startButton = $("#startButton");
const demoToggle = $("#demoToggle");
const statusDot = $("#statusDot");
const statusText = $("#statusText");
const statusHelp = $("#statusHelp");
const controllerInfo = $("#controllerInfo");
const leftState = $("#leftState");
const rightState = $("#rightState");
const vrDemo = $("#vrDemo");
const gyroStatus = $("#gyroStatus");
const directionName = $("#directionName");
const directionAngles = $("#directionAngles");

let running = false;
let demo = false;
let orientationSeen = false;
let yaw = 0;
let pitch = 0;

function setStatus(connected, title, help) {
  statusDot.classList.toggle("on", connected);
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

function handleOrientation(event) {
  if (!demo) return;
  if (typeof event.alpha !== "number" || typeof event.beta !== "number" || typeof event.gamma !== "number") return;
  orientationSeen = true;
  yaw = Math.round(event.gamma);
  pitch = Math.round(event.beta - 45);
  const direction = directionFromAngles();
  directionName.textContent = direction;
  directionAngles.textContent = "Yaw " + yaw + "° · Pitch " + pitch + "°";
  gyroStatus.textContent = "Orientação detectada · mova o celular";
  document.querySelectorAll(".scene").forEach((scene) => {
    scene.style.setProperty("--look-x", Math.max(0, Math.min(100, 50 + yaw * 0.8)) + "%");
    scene.style.setProperty("--look-y", Math.max(0, Math.min(100, 50 + pitch * 0.6)) + "%");
    scene.dataset.direction = direction.toLowerCase();
  });
}

function startDemo() {
  demo = true;
  running = false;
  orientationSeen = false;
  vrDemo.hidden = false;
  controllerInfo.textContent = "Demonstração visual ativa. Nenhum sensor de movimento dos Joy-Con está sendo lido.";
  leftState.textContent = "Visual flutuante · sem conexão";
  rightState.textContent = "Visual flutuante · sem conexão";
  setStatus(true, "Demonstração aberta", "Mansão virtual em visão estéreo. A orientação depende do sensor do celular.");
  gyroStatus.textContent = "Verificando sensor do celular…";
  if ("DeviceOrientationEvent" in window) {
    window.addEventListener("deviceorientation", handleOrientation);
    setTimeout(() => {
      if (demo && !orientationSeen) gyroStatus.textContent = "Sensor indisponível ou sem permissão";
    }, 2000);
  } else {
    gyroStatus.textContent = "Este navegador não oferece orientação";
  }
}

function readControllers() {
  if (!running || demo || !navigator.getGamepads) return;
  const pads = Array.from(navigator.getGamepads()).filter(Boolean);
  if (!pads.length) {
    controllerInfo.textContent = "Nenhum controle detectado. Pressione um botão no Joy-Con depois de conectá-lo.";
    leftState.textContent = "Aguardando Joy-Con";
    rightState.textContent = "Aguardando Joy-Con";
    setStatus(false, "Procurando controles", "A Gamepad API ainda não encontrou um controle.");
    return;
  }
  controllerInfo.textContent = pads.map((pad, index) => (index + 1) + ". " + (pad.id || "Controle") + " · " + pad.buttons.length + " botões · " + pad.axes.length + " eixos").join("\n");
  leftState.textContent = pads[0] ? "Controle 1 detectado" : "Aguardando controle";
  rightState.textContent = pads[1] ? "Controle 2 detectado" : "Aguardando controle";
  setStatus(true, pads.length + " controle(s) detectado(s)", "Leitura básica de botões/eixos. Movimento dos Joy-Con ainda não implementado.");
  $("#leftHand").classList.toggle("pressed", !!pads[0]?.buttons.some((button) => button.pressed));
  $("#rightHand").classList.toggle("pressed", !!pads[1]?.buttons.some((button) => button.pressed));
}

startButton.addEventListener("click", () => {
  window.removeEventListener("deviceorientation", handleOrientation);
  vrDemo.hidden = true;
  if (demoToggle.checked) {
    startDemo();
  } else {
    demo = false;
    running = true;
    setStatus(false, "Teste de controles ativo", "Conecte os Joy-Con e pressione um botão.");
    readControllers();
  }
});

demoToggle.addEventListener("change", () => {
  demo = false;
  running = false;
  window.removeEventListener("deviceorientation", handleOrientation);
  vrDemo.hidden = true;
  setStatus(false, demoToggle.checked ? "Demonstração selecionada" : "Modo de controles selecionado", "Toque em “Entrar no teste” para continuar.");
});

window.addEventListener("gamepadconnected", readControllers);
window.addEventListener("gamepaddisconnected", readControllers);
setInterval(readControllers, 500);