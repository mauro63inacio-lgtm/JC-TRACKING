import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const $=s=>document.querySelector(s);
const startButton=$("#startButton"),demoToggle=$("#demoToggle"),statusDot=$("#statusDot"),statusText=$("#statusText"),statusHelp=$("#statusHelp"),controllerInfo=$("#controllerInfo"),vrDemo=$("#vrDemo"),gyroStatus=$("#gyroStatus"),directionName=$("#directionName"),directionAngles=$("#directionAngles"),fullscreenButton=$("#fullscreenButton"),canvas=$("#vrCanvas"),loading=$("#vrLoading");
let demo=false,sensorSeen=false,sensorEventCount=0,sensorSource="";let renderer,scene,leftCamera,rightCamera,animationFrame=0,baseQuaternion=null;
const cameraQuaternion=new THREE.Quaternion(),sensorQuaternion=new THREE.Quaternion(),relativeQuaternion=new THREE.Quaternion();
const euler=new THREE.Euler(0,0,0,"YXZ"),screenAxis=new THREE.Vector3(0,0,1);
const deviceCorrection=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
let yaw=0,pitch=0,lastSensorTime=0,textureLoader=null;
function setStatus(active,title,help){statusDot.classList.toggle("on",active);statusText.textContent=title;statusHelp.textContent=help;}
function wrap(v){return ((v+180)%360+360)%360-180;}
function direction(){if(pitch < -32)return "Cima";if(pitch>38)return "Baixo";if(Math.abs(yaw)>135)return "Atrás";if(yaw < -32)return "Esquerda";if(yaw>32)return "Direita";return "Frente";}
function screenAngle(){const a=screen.orientation?.angle??window.orientation??0;return THREE.MathUtils.degToRad(a);}
function buildVr(){
 if(renderer)return;
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();
 const geometry=new THREE.SphereGeometry(40,128,96);geometry.scale(-1,1,1);
 textureLoader=new THREE.TextureLoader();
 textureLoader.load(new URL("./assets/mansion-360.webp",import.meta.url).href,
  texture=>{texture.colorSpace=THREE.SRGBColorSpace;scene.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture})));loading.hidden=true;gyroStatus.textContent="Panorama carregado · aguardando movimento";},
  undefined,
  ()=>{loading.hidden=false;loading.textContent="Imagem 360° ainda não publicada em assets/mansion-360.webp";gyroStatus.textContent="Falta o arquivo da mansão no GitHub";});
 leftCamera=new THREE.PerspectiveCamera(90,1,.01,100);rightCamera=new THREE.PerspectiveCamera(90,1,.01,100);resizeVr();window.addEventListener("resize",resizeVr);
}
function resizeVr(){if(!renderer)return;const w=canvas.clientWidth||640,h=canvas.clientHeight||320;renderer.setSize(w,h,false);leftCamera.aspect=(w/2)/h;rightCamera.aspect=(w/2)/h;leftCamera.updateProjectionMatrix();rightCamera.updateProjectionMatrix();}
function onOrientation(ev){
 if(!demo)return;
 sensorEventCount++;
 sensorSource=ev.type||"deviceorientation";
 if(ev.alpha==null||ev.beta==null||ev.gamma==null){
  gyroStatus.textContent="Evento do sensor recebido, mas sem valores completos ("+sensorSource+")";
  return;
 }
 sensorSeen=true;lastSensorTime=performance.now();
 // Converte a orientação do aparelho para a câmera VR e corrige a rotação da tela.
 euler.set(THREE.MathUtils.degToRad(ev.beta),THREE.MathUtils.degToRad(ev.alpha),-THREE.MathUtils.degToRad(ev.gamma),"YXZ");
 sensorQuaternion.setFromEuler(euler).multiply(deviceCorrection);
 const screenQ=new THREE.Quaternion().setFromAxisAngle(screenAxis,-screenAngle());
 sensorQuaternion.multiply(screenQ);
 if(!baseQuaternion){baseQuaternion.copy(sensorQuaternion).invert();gyroStatus.textContent="Sensor de orientação detectado · posição inicial calibrada";}
 relativeQuaternion.copy(baseQuaternion).multiply(sensorQuaternion);
 cameraQuaternion.slerp(relativeQuaternion,.35);
 leftCamera.quaternion.copy(cameraQuaternion);rightCamera.quaternion.copy(cameraQuaternion);
 const viewEuler=new THREE.Euler().setFromQuaternion(cameraQuaternion,"YXZ");
 yaw=Math.round(wrap(THREE.MathUtils.radToDeg(viewEuler.y)));pitch=Math.round(THREE.MathUtils.radToDeg(viewEuler.x));
 directionName.textContent=direction();directionAngles.textContent="Yaw "+yaw+"° · Pitch "+pitch+"°";
 gyroStatus.textContent="Giroscópio/orientação detectado · "+sensorSource+" · "+sensorEventCount+" leituras";
}
async function startDemo(){
 demo=true;sensorSeen=false;sensorEventCount=0;sensorSource="";baseQuaternion=null;cameraQuaternion.identity();yaw=pitch=0;vrDemo.hidden=false;loading.hidden=false;loading.textContent="Carregando panorama 360°…";
 setStatus(true,"Verificando giroscópio","Permita o acesso aos sensores de movimento e mova o celular suavemente.");
 gyroStatus.textContent="Procurando sensor de orientação…";
 controllerInfo.textContent="O movimento do celular controla a visão VR. A detecção do sensor depende do navegador.";
 buildVr();if(!animationFrame)render();
 window.removeEventListener("deviceorientation",onOrientation,true);
 window.removeEventListener("deviceorientationabsolute",onOrientation,true);
 if(!window.isSecureContext){gyroStatus.textContent="Sensor bloqueado: abra o site HTTPS";setStatus(false,"Conexão não segura","Abra o JC Tracking pelo endereço https://mauro63inacio-lgtm.github.io/JC-TRACKING/.");return;}
 if(typeof DeviceOrientationEvent==="undefined"){gyroStatus.textContent="Este navegador não oferece DeviceOrientation";setStatus(false,"Sensor não suportado","Abra o site no Chrome atualizado do Android.");return;}
 if(typeof DeviceOrientationEvent.requestPermission==="function"){
  try{const permission=await DeviceOrientationEvent.requestPermission();if(permission!=="granted"){gyroStatus.textContent="Permissão do sensor recusada";setStatus(false,"Sensor bloqueado","Autorize o movimento do dispositivo e tente novamente.");return;}}
  catch{gyroStatus.textContent="Não foi possível pedir permissão ao sensor";setStatus(false,"Permissão indisponível","Recarregue a página e permita o acesso ao movimento.");return;}
 }
 window.addEventListener("deviceorientation",onOrientation,true);
 window.addEventListener("deviceorientationabsolute",onOrientation,true);
 setTimeout(()=>{
  if(!demo)return;
  if(!sensorSeen){
   gyroStatus.textContent=sensorEventCount?"Sensor enviou eventos sem valores completos":"Nenhum giroscópio/orientação detectado pelo navegador";
   setStatus(false,"Sensor não detectado","No Android, confira se o Chrome pode acessar sensores de movimento. Desative economia de bateria, recarregue o site e toque em Entrar no teste.");
  }else{
   setStatus(true,"Giroscópio detectado","Movimente o celular para olhar ao redor da mansão.");
  }
 },3500);
}
function render(){
 animationFrame=requestAnimationFrame(render);if(!renderer||!leftCamera)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,half=Math.floor(w/2);if(!w||!h)return;
 renderer.setScissorTest(true);
 renderer.setViewport(0,0,half,h);renderer.setScissor(0,0,half,h);leftCamera.position.set(-.032,0,0);renderer.render(scene,leftCamera);
 renderer.setViewport(half,0,w-half,h);renderer.setScissor(half,0,w-half,h);rightCamera.position.set(.032,0,0);renderer.render(scene,rightCamera);
 renderer.setScissorTest(false);
}
function readControllers(){if(!navigator.getGamepads)return;const pads=Array.from(navigator.getGamepads()).filter(Boolean);controllerInfo.textContent=pads.length?pads.map((p,i)=>(i+1)+". "+(p.id||"Controle")+" · "+p.buttons.length+" botões").join(" | "):"Nenhum Joy-Con detectado. Conecte por Bluetooth e pressione um botão.";}
async function toggleFullscreen(){
 if(document.fullscreenElement||vrDemo.classList.contains("vr-fullscreen")){if(document.fullscreenElement)try{await document.exitFullscreen();}catch{}vrDemo.classList.remove("vr-fullscreen");fullscreenButton.textContent="Entrar em tela cheia de VR";resizeVr();return;}
 try{if(vrDemo.requestFullscreen)await vrDemo.requestFullscreen({navigationUI:"hide"});else vrDemo.classList.add("vr-fullscreen");fullscreenButton.textContent="Sair da tela cheia";if(screen.orientation?.lock)try{await screen.orientation.lock("landscape");}catch{}}
 catch{vrDemo.classList.add("vr-fullscreen");fullscreenButton.textContent="Sair da tela cheia";}resizeVr();
}
fullscreenButton.addEventListener("click",toggleFullscreen);
document.addEventListener("fullscreenchange",()=>{const active=document.fullscreenElement===vrDemo;if(!active)vrDemo.classList.remove("vr-fullscreen");fullscreenButton.textContent=active||vrDemo.classList.contains("vr-fullscreen")?"Sair da tela cheia":"Entrar em tela cheia de VR";resizeVr();});
startButton.addEventListener("click",()=>{window.removeEventListener("deviceorientation",onOrientation,true);window.removeEventListener("deviceorientationabsolute",onOrientation,true);vrDemo.hidden=true;if(demoToggle.checked)startDemo();else{demo=false;setStatus(false,"Teste de controles","Conecte os Joy-Con por Bluetooth e pressione um botão.");readControllers();}});
demoToggle.addEventListener("change",()=>{demo=false;window.removeEventListener("deviceorientation",onOrientation,true);window.removeEventListener("deviceorientationabsolute",onOrientation,true);baseQuaternion=null;vrDemo.hidden=true;setStatus(false,"Modo alterado","Toque em Entrar no teste para continuar.");});
window.addEventListener("gamepadconnected",readControllers);window.addEventListener("gamepaddisconnected",readControllers);setInterval(readControllers,900);
