import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $ = (s) => document.querySelector(s);
const startButton=$("#startButton"), demoToggle=$("#demoToggle");
const statusDot=$("#statusDot"), statusText=$("#statusText"), statusHelp=$("#statusHelp");
const controllerInfo=$("#controllerInfo"), vrDemo=$("#vrDemo"), gyroStatus=$("#gyroStatus");
const directionName=$("#directionName"), directionAngles=$("#directionAngles");
const fullscreenButton=$("#fullscreenButton"), canvas=$("#vrCanvas"), loading=$("#vrLoading");
let demo=false, sensorSeen=false, renderer, scene, leftCamera, rightCamera, panoramaMesh;
let animationFrame=0, baseQuaternion=null, currentQuaternion=new THREE.Quaternion();
let yaw=0,pitch=0,alpha=0,beta=0,gamma=0;
const screenAxis=new THREE.Vector3(0,0,1), cameraCorrection=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
const sensorEuler=new THREE.Euler(0,0,0,"YXZ"), sensorQuaternion=new THREE.Quaternion();
const screenQuaternion=new THREE.Quaternion(), relativeQuaternion=new THREE.Quaternion();
function setStatus(active,title,help){statusDot.classList.toggle("on",active);statusText.textContent=title;statusHelp.textContent=help;}
function wrap(v){return ((v+180)%360+360)%360-180;}
function direction(){
 if(pitch < -32)return "Cima";
 if(pitch > 38)return "Baixo";
 if(Math.abs(yaw)>135)return "Atrás";
 if(yaw < -32)return "Esquerda";
 if(yaw > 32)return "Direita";
 return "Frente";
}
function screenAngle(){return THREE.MathUtils.degToRad(screen.orientation?.angle ?? window.orientation ?? 0);}
function buildVr(){
 if(renderer)return;
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();
 const geometry=new THREE.SphereGeometry(40,96,64);
 geometry.scale(-1,1,1);
 const texture=new THREE.TextureLoader().load("assets/mansion-360.webp",()=>{
   loading.hidden=true;
   gyroStatus.textContent="Panorama 360° carregado · aguardando giroscópio";
 },undefined,()=>{
   loading.textContent="Não foi possível carregar assets/mansion-360.webp";
   gyroStatus.textContent="Arquivo panorama 360° não encontrado";
 });
 texture.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshBasicMaterial({map:texture});
 panoramaMesh=new THREE.Mesh(geometry,material);
 scene.add(panoramaMesh);
 leftCamera=new THREE.PerspectiveCamera(90,1,.01,100);
 rightCamera=new THREE.PerspectiveCamera(90,1,.01,100);
 resizeVr();
 window.addEventListener("resize",resizeVr);
}
function resizeVr(){
 if(!renderer||!canvas)return;
 const w=canvas.clientWidth||640,h=canvas.clientHeight||320;
 renderer.setSize(w,h,false);
 leftCamera.aspect=(w/2)/h;rightCamera.aspect=(w/2)/h;
 leftCamera.updateProjectionMatrix();rightCamera.updateProjectionMatrix();
}
function onOrientation(e){
 if(!demo||e.alpha===null||e.beta===null||e.gamma===null)return;
 sensorSeen=true;alpha=e.alpha;beta=e.beta;gamma=e.gamma;
 sensorEuler.set(THREE.MathUtils.degToRad(beta),THREE.MathUtils.degToRad(alpha),-THREE.MathUtils.degToRad(gamma),"YXZ");
 sensorQuaternion.setFromEuler(sensorEuler);
 screenQuaternion.setFromAxisAngle(screenAxis,-screenAngle());
 sensorQuaternion.multiply(screenQuaternion).multiply(cameraCorrection);
 if(!baseQuaternion){
   baseQuaternion=sensorQuaternion.clone().invert();
   gyroStatus.textContent="Giroscópio ativo · posição inicial calibrada";
 }
 relativeQuaternion.copy(baseQuaternion).multiply(sensorQuaternion);
 currentQuaternion.slerp(relativeQuaternion,.32);
 leftCamera.quaternion.copy(currentQuaternion);
 rightCamera.quaternion.copy(currentQuaternion);
 const euler=new THREE.Euler().setFromQuaternion(currentQuaternion,"YXZ");
 yaw=Math.round(THREE.MathUtils.radToDeg(euler.y));
 pitch=Math.round(THREE.MathUtils.radToDeg(euler.x));
 directionName.textContent=direction();
 directionAngles.textContent="Yaw "+yaw+"° · Pitch "+pitch+"°";
 gyroStatus.textContent="Giroscópio ativo · visão 360° contínua";
}
function render(){
 animationFrame=requestAnimationFrame(render);
 if(!renderer||!leftCamera)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,half=Math.floor(w/2);
 renderer.setScissorTest(true);
 renderer.setViewport(0,0,half,h);renderer.setScissor(0,0,half,h);
 leftCamera.position.set(-.032,0,0);renderer.render(scene,leftCamera);
 renderer.setViewport(half,0,w-half,h);renderer.setScissor(half,0,w-half,h);
 rightCamera.position.set(.032,0,0);renderer.render(scene,rightCamera);
 renderer.setScissorTest(false);
}
async function startDemo(){
 demo=true;sensorSeen=false;baseQuaternion=null;yaw=pitch=0;
 vrDemo.hidden=false;loading.hidden=false;loading.textContent="Carregando panorama 360°…";
 setStatus(true,"Mansão 360°","Vire a cabeça para olhar continuamente ao redor da mansão.");
 gyroStatus.textContent="Solicitando giroscópio…";
 controllerInfo.textContent="A orientação do celular controla a câmera 360°.";
 buildVr();
 if(!animationFrame)render();
 window.removeEventListener("deviceorientation",onOrientation,true);
 if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"){
  try{const p=await DeviceOrientationEvent.requestPermission();if(p!=="granted"){gyroStatus.textContent="Permissão do sensor negada";setStatus(false,"Sensor bloqueado","Autorize o acesso ao movimento no navegador.");return;}}
  catch{gyroStatus.textContent="Falha ao pedir permissão do sensor";return;}
 }
 window.addEventListener("deviceorientation",onOrientation,true);
 setTimeout(()=>{if(demo&&!sensorSeen){gyroStatus.textContent="Nenhum dado do giroscópio recebido";setStatus(false,"Giroscópio indisponível","Confira a permissão de sensores do navegador.");}},3500);
}
function readControllers(){
 if(!navigator.getGamepads)return;
 const pads=Array.from(navigator.getGamepads()).filter(Boolean);
 controllerInfo.textContent=pads.length?pads.map((p,i)=>(i+1)+". "+(p.id||"Controle")+" · "+p.buttons.length+" botões").join(" | "):"Nenhum Joy-Con detectado. Conecte por Bluetooth e pressione um botão.";
}
async function toggleFullscreen(){
 if(document.fullscreenElement||vrDemo.classList.contains("vr-fullscreen")){
  if(document.fullscreenElement)try{await document.exitFullscreen();}catch{}
  vrDemo.classList.remove("vr-fullscreen");fullscreenButton.textContent="Entrar em tela cheia de VR";resizeVr();return;
 }
 try{if(vrDemo.requestFullscreen)await vrDemo.requestFullscreen({navigationUI:"hide"});else vrDemo.classList.add("vr-fullscreen");
  fullscreenButton.textContent="Sair da tela cheia";
  if(screen.orientation?.lock)try{await screen.orientation.lock("landscape");}catch{}
 }catch{vrDemo.classList.add("vr-fullscreen");fullscreenButton.textContent="Sair da tela cheia";}
 resizeVr();
}
fullscreenButton.addEventListener("click",toggleFullscreen);
document.addEventListener("fullscreenchange",()=>{const active=document.fullscreenElement===vrDemo;if(!active)vrDemo.classList.remove("vr-fullscreen");fullscreenButton.textContent=active||vrDemo.classList.contains("vr-fullscreen")?"Sair da tela cheia":"Entrar em tela cheia de VR";resizeVr();});
startButton.addEventListener("click",()=>{window.removeEventListener("deviceorientation",onOrientation,true);vrDemo.hidden=true;if(demoToggle.checked)startDemo();else{demo=false;setStatus(false,"Teste de controles","Conecte os Joy-Con por Bluetooth e pressione um botão.");readControllers();}});
demoToggle.addEventListener("change",()=>{demo=false;window.removeEventListener("deviceorientation",onOrientation,true);baseQuaternion=null;vrDemo.hidden=true;setStatus(false,"Modo alterado","Toque em Entrar no teste para continuar.");});
window.addEventListener("gamepadconnected",readControllers);window.addEventListener("gamepaddisconnected",readControllers);
setInterval(readControllers,900);
