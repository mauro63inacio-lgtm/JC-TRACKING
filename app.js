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

let running = false;
let demo = false;
let demoTick = 0;
let demoLoopRunning = false;

function setStatus(connected, title, help) {
  statusDot.classList.toggle("on", connected);
  statusText.textContent = title;
  statusHelp.textContent = help;
}

function resetHands() {
  leftHand.style.transform = "";
  rightHand.style.transform = "scaleX(-1)";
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
  setStatus(true, pads.length + " controle(s) detectado(s)", "Leitura básica pela Gamepad API. Sensores de movimento ainda não estão ativos.");
  leftHand.style.transform = pads[0] && pads[0].buttons.some(button => button.pressed) ? "translateY(-8px)" : "";
  rightHand.style.transform = pads[1] && pads[1].buttons.some(button => button.pressed) ? "translateY(-8px) scaleX(-1)" : "scaleX(-1)";
}

function animateDemo() {
  if (!demo) {
    demoLoopRunning = false;
    return;
  }
  demoTick += 0.08;
  leftHand.style.transform = "translateY(" + Math.sin(demoTick) * 10 + "px) rotate(" + Math.sin(demoTick) * 7 + "deg)";
  rightHand.style.transform = "translateY(" + Math.sin(demoTick + 1.5) * 10 + "px) scaleX(-1) rotate(" + Math.sin(demoTick + 1.5) * 7 + "deg)";
  leftState.textContent = "Demonstração ativa";
  rightState.textContent = "Demonstração ativa";
  controllerInfo.textContent = "Modo demonstração: nenhuma conexão real está sendo lida.";
  setStatus(true, "Modo demonstração ativo", "Animação ilustrativa. Isso não representa movimento real dos Joy-Con.");
  requestAnimationFrame(animateDemo);
}

startButton.addEventListener("click", () => {
  if (demoToggle.checked) {
    running = false;
    demo = true;
    demoTick = 0;
    if (!demoLoopRunning) {
      demoLoopRunning = true;
      animateDemo();
    }
    return;
  }

  demo = false;
  running = true;
  resetHands();
  setStatus(false, "Teste ativo · procurando controles", "Se o controle estiver conectado, pressione um botão.");
  readControllers();
});

demoToggle.addEventListener("change", () => {
  demo = false;
  running = false;
  resetHands();
  leftState.textContent = "Sem controle";
  rightState.textContent = "Sem controle";
  if (demoToggle.checked) {
    setStatus(false, "Modo demonstração selecionado", "Agora toque em “Iniciar teste” para começar a animação.");
  } else {
    setStatus(false, "Modo de controle selecionado", "Toque em “Iniciar teste” para procurar Joy-Con.");
  }
});

window.addEventListener("gamepadconnected", readControllers);
window.addEventListener("gamepaddisconnected", readControllers);
setInterval(readControllers, 500);
