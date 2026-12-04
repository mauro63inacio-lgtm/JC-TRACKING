const startButton = document.querySelector("#startButton");
const demoToggle = document.querySelector("#demoToggle");
const statusDot = document.querySelector("#statusDot");
const statusText = document.querySelector("#statusText");
const statusHelp = document.querySelector("#statusHelp");
const controllerInfo = document.querySelector("#controllerInfo");
const leftState = document.querySelector("#leftState");
const rightState = document.querySelector("#rightState");
const leftHand = document.querySelector("#leftHand");
const rightHand = document.querySelector("#rightHand");
const vrDemo = document.querySelector("#vrDemo");
const vrRoom = document.querySelector("#vrRoom");
const gyroStatus = document.querySelector("#gyroStatus");

let running = false;
let demo = false;
let gyroReady = false;
let lastGamma = 0;
let lastBeta = 0;

function setStatus(connected, title, help) {
  statusDot.classList.toggle("on", connected);
  statusText.textContent = title;
  statusHelp.textContent = help;
}

function resetHands() {
  leftHand.style.transform = "";
  rightHand.style.transform = "scaleX(-1)";
}

function setHandsWaiting() {
  leftState.textContent = "Aguardando Joy-Con";
  rightState.textContent = "Aguardando Joy-Con";
  leftHand.style.transform = "";
  rightHand.style.transform = "scaleX(-1)";
}

function handleOrientation(event) {
  if (!demo) return;
  if (typeof event.gamma !== "number" || typeof event.beta !== "number") return;
  gyroReady = true;
  lastGamma = Math.max(-45, Math.min(45, event.gamma));
  lastBeta = Math.max(-35, Math.min(35, event.beta - 45));
  // Move the room panorama in the opposite direction of the phone's rotation.
  vrRoom.style.setProperty("--look-x", (50 - lastGamma * 1.1) + "%");
  vrRoom.style.setProperty("--look-y", (50 - lastBeta * 0.7) + "%");
  gyroStatus.textContent = "Giroscópio detectado · mova a cabeça";
}

function startDemo() {
  // Keep the checkbox visibly enabled while demonstration mode is active.
  demoToggle.checked = true;
  running = false;
  demo = true;
  vrDemo.hidden = false;
  controllerInfo.textContent = "Modo demonstração: mãos paradas, aguardando os Joy-Cons. Nenhuma conexão real está sendo lida.";
  setHandsWaiting();
  setStatus(true, "Modo demonstração ativo", "Casa virtual aberta. As mãos estão aguardando os Joy-Cons.");
  gyroStatus.textContent = "Verificando giroscópio…";
  if ("DeviceOrientationEvent" in window) {
    window.addEventListener("deviceorientation", handleOrientation);
    setTimeout(() => {
      if (demo && !gyroReady) gyroStatus.textContent = "Giroscópio não detectado ou sem permissão";
    }, 1800);
  } else {
    gyroStatus.textContent = "Este aparelho/navegador não informa giroscópio";
  }
}

function readControllers() {
  if (!running || demo) return;
  const pads = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean);
  if (pads.length === 0) {
    controllerInfo.textContent = "Nenhum controle detectado. Se já conectou, aperte um botão no controle e tente novamente.";
    leftState.textContent = "Aguardando Joy-Con";
    rightState.textContent = "Aguardando Joy-Con";
    setStatus(false, "Teste ativo · aguardando controle", "Conecte o controle por Bluetooth e pressione um botão.");
    return;
  }
  controllerInfo.textContent = pads.map((pad, index) =>
    (index + 1) + ". " + (pad.id || "Controle sem identificação") + " · " + pad.buttons.length + " botões · " + pad.axes.length + " eixos"
  ).join("\n");
  leftState.textContent = pads[0] ? "Controle 1 conectado" : "Sem controle";
  rightState.textContent = pads[1] ? "Controle 2 conectado" : "Sem controle";
  setStatus(true, pads.length + " controle(s) detectado(s)", "Leitura básica pela Gamepad API. Sensores de movimento dos Joy-Cons ainda precisam ser implementados.");
  leftHand.style.transform = pads[0] && pads[0].buttons.some(button => button.pressed) ? "translateY(-8px)" : "";
  rightHand.style.transform = pads[1] && pads[1].buttons.some(button => button.pressed) ? "translateY(-8px) scaleX(-1)" : "scaleX(-1)";
}

startButton.addEventListener("click", () => {
  if (demoToggle.checked) {
    startDemo();
    return;
  }
  demo = false;
  running = true;
  vrDemo.hidden = true;
  window.removeEventListener("deviceorientation", handleOrientation);
  resetHands();
  setStatus(false, "Teste ativo · procurando controles", "Se o controle estiver conectado, pressione um botão.");
  readControllers();
});

demoToggle.addEventListener("change", () => {
  demo = false;
  running = false;
  vrDemo.hidden = true;
  gyroReady = false;
  window.removeEventListener("deviceorientation", handleOrientation);
  resetHands();
  leftState.textContent = "Sem controle";
  rightState.textContent = "Sem controle";
  if (demoToggle.checked) {
    setStatus(false, "Modo demonstração selecionado", "Agora toque em “Iniciar teste” para abrir a casa virtual.");
  } else {
    setStatus(false, "Modo de controle selecionado", "Toque em “Iniciar teste” para procurar Joy-Con.");
  }
});

window.addEventListener("gamepadconnected", readControllers);
window.addEventListener("gamepaddisconnected", readControllers);
setInterval(readControllers, 500);
