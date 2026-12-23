import * as THREE from "three";
import * as CANNON from "cannon-es";

const loading = document.querySelector("#loading");
const speedText = document.querySelector("#speed");
const gearText = document.querySelector("#gear");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9cbd5);
scene.fog = new THREE.FogExp2(0xb9cbd5, 0.008);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 700);
camera.position.set(0, 4, 9);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe7f4ff, 0x52616b, 2.0));
const sun = new THREE.DirectionalLight(0xfff1d9, 2.5);
sun.position.set(-35, 65, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-65; sun.shadow.camera.right=65;
sun.shadow.camera.top=65; sun.shadow.camera.bottom=-65;
scene.add(sun);

const world = new CANNON.World({gravity:new CANNON.Vec3(0,-9.82,0)});
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = true;
world.defaultContactMaterial.friction = 0.55;
const groundMat = new CANNON.Material("snow");
const tireMat = new CANNON.Material("tire");
world.addContactMaterial(new CANNON.ContactMaterial(groundMat,tireMat,{friction:0.72,restitution:0.02}));

const ground = new CANNON.Body({mass:0,material:groundMat,shape:new CANNON.Plane()});
ground.quaternion.setFromEuler(-Math.PI/2,0,0);
world.addBody(ground);

const snow = new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:0xe8eef0,roughness:1}));
snow.rotation.x=-Math.PI/2; snow.position.y=-0.06; snow.receiveShadow=true; scene.add(snow);

const road = new THREE.Mesh(new THREE.PlaneGeometry(10,600),new THREE.MeshStandardMaterial({color:0x68747a,roughness:1}));
road.rotation.x=-Math.PI/2; road.position.y=-0.035; road.receiveShadow=true; scene.add(road);
const edgeMat = new THREE.MeshStandardMaterial({color:0xd7e0e2,roughness:1});
for(const x of [-5.15,5.15]){
 const edge=new THREE.Mesh(new THREE.BoxGeometry(.18,.12,600),edgeMat);
 edge.position.set(x,.015,0); edge.receiveShadow=true; scene.add(edge);
}
const dashMat = new THREE.MeshStandardMaterial({color:0xe4e8e7});
for(let z=-290;z<300;z+=13){
 const dash=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,5),dashMat);
 dash.position.set(0,.01,z); scene.add(dash);
}

function makeTree(x,z,scale=1){
 const group=new THREE.Group();
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12*scale,.2*scale,1.5*scale,7),new THREE.MeshStandardMaterial({color:0x59483a}));
 trunk.position.y=.75*scale; trunk.castShadow=true; group.add(trunk);
 for(let i=0;i<3;i++){
  const h=(2.5-i*.35)*scale, r=(1.35-i*.3)*scale;
  const crown=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),new THREE.MeshStandardMaterial({color:i===0?0x25483e:0x315b4b,roughness:1}));
  crown.position.y=(1.6+i*.85)*scale; crown.castShadow=true; group.add(crown);
 }
 const cap=new THREE.Mesh(new THREE.ConeGeometry(1.12*scale,.35*scale,7),new THREE.MeshStandardMaterial({color:0xe7eef0}));
 cap.position.y=4.1*scale; group.add(cap);
 group.position.set(x,0,z); scene.add(group);
}
let seed=9217;
function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let z=-290;z<300;z+=8){
 for(const side of [-1,1]){
  const x=side*(9+rand()*25);
  makeTree(x,z+(rand()-.5)*7,.75+rand()*.65);
 }
}

const car = new CANNON.Body({mass:1150,position:new CANNON.Vec3(0,1.35,0),material:tireMat,linearDamping:.04,angularDamping:.45});
car.addShape(new CANNON.Box(new CANNON.Vec3(.88,.42,1.95)),new CANNON.Vec3(0,.15,0));
world.addBody(car);
const vehicle = new CANNON.RaycastVehicle({chassisBody:car, indexRightAxis:0,indexUpAxis:1,indexForwardAxis:2});
const wheelOptions={radius:.36,directionLocal:new CANNON.Vec3(0,-1,0),suspensionStiffness:32,suspensionRestLength:0.34,frictionSlip:2.4,dampingRelaxation:2.3,dampingCompression:4.4,maxSuspensionForce:100000,rollInfluence:.08, axleLocal:new CANNON.Vec3(-1,0,0), chassisConnectionPointLocal:new CANNON.Vec3(), maxSuspensionTravel:0.28};
for(const p of [[-.83,.05,1.28],[.83,.05,1.28],[-.83,.05,-1.28],[.83,.05,-1.28]]){
 const o={...wheelOptions,chassisConnectionPointLocal:new CANNON.Vec3(...p)};
 vehicle.addWheel(o);
}
vehicle.addToWorld(world);

const carVisual=new THREE.Group(); scene.add(carVisual);
const red=new THREE.MeshStandardMaterial({color:0x9f2424,metalness:.25,roughness:.42});
const dark=new THREE.MeshStandardMaterial({color:0x171d22,roughness:.7});
const glass=new THREE.MeshStandardMaterial({color:0x344b58,metalness:.2,roughness:.22});
function part(geo,mat,pos,rot){
 const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(rot)m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;carVisual.add(m);return m;
}
part(new THREE.BoxGeometry(1.78,.55,3.95),red,[0,.75,0]);
part(new THREE.BoxGeometry(1.62,.62,1.78),red,[0,1.28,-.15]);
part(new THREE.BoxGeometry(1.5,.46,1.55),glass,[0,1.32,-.15]);
part(new THREE.BoxGeometry(1.8,.12,1.25),red,[0,1.67,-.15]);
part(new THREE.BoxGeometry(1.82,.13,3.9),dark,[0,.48,0]);
for(const x of [-.48,.48]){
 part(new THREE.BoxGeometry(.42,.08,.06),new THREE.MeshStandardMaterial({color:0xfff1c2,emissive:0xffd77a,emissiveIntensity:.7}),[x,.87,1.99]);
 part(new THREE.BoxGeometry(.4,.08,.06),new THREE.MeshStandardMaterial({color:0x9c1010,emissive:0x4c0000}),[x,.87,-1.99]);
}
for(const x of [-.83,.83]){
 for(const z of [-1.28,1.28]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.22,20),dark);
  wheel.rotation.z=Math.PI/2;wheel.position.set(x,.42,z);wheel.castShadow=true;carVisual.add(wheel);
 }
}
for(let i=0;i<4;i++){
 const mirror=part(new THREE.BoxGeometry(.13,.12,.22),dark,[i%2?-.96:.96,1.18,i<2?.72:-.72]);
}

const wheelMeshes=[];
for(let i=0;i<4;i++){
 const pivot=new THREE.Group();scene.add(pivot);
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.22,24),dark);
 tire.rotation.z=Math.PI/2;tire.castShadow=true;pivot.add(tire);
 wheelMeshes.push(pivot);
}
const keys={};
addEventListener("keydown",e=>{keys[e.code]=true;if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="KeyC")cameraMode=(cameraMode+1)%3;if(e.code==="KeyR")resetCar();});
addEventListener("keyup",e=>keys[e.code]=false);
let cameraMode=0;
function resetCar(){car.position.set(0,1.35,0);car.quaternion.set(0,0,0,1);car.velocity.set(0,0,0);car.angularVelocity.set(0,0,0);}
let last=performance.now(),acc=0;
const clock=new THREE.Clock();
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min((now-last)/1000,.04);last=now;acc+=dt;
 const forward=(keys.KeyW||keys.ArrowUp)?1:(keys.KeyS||keys.ArrowDown)?-1:0;
 const steer=(keys.KeyA||keys.ArrowLeft)?1:(keys.KeyD||keys.ArrowRight)?-1:0;
 const speed=car.velocity.length();
 const engine=forward>=0?-forward*2600: -forward*1500;
 vehicle.applyEngineForce(engine,2);vehicle.applyEngineForce(engine,3);
 const steering=steer*.42*(1-Math.min(speed/35,.65));
 vehicle.setSteeringValue(steering,0);vehicle.setSteeringValue(steering,1);
 const handbrake=keys.Space;
 vehicle.setBrake(handbrake?18:0,2);vehicle.setBrake(handbrake?18:0,3);
 while(acc>=1/60){world.step(1/60);acc-=1/60;}
 carVisual.position.copy(car.position);
 carVisual.quaternion.copy(car.quaternion);
 for(let i=0;i<4;i++){
  vehicle.updateWheelTransform(i);
  const t=vehicle.wheelInfos[i].worldTransform;
  wheelMeshes[i].position.copy(t.position);wheelMeshes[i].quaternion.copy(t.quaternion);
 }
 const carForward=new THREE.Vector3(0,0,1).applyQuaternion(carVisual.quaternion);
 let desired;
 if(cameraMode===0) desired=carVisual.position.clone().add(new THREE.Vector3(0,3.2,0)).addScaledVector(carForward,-7.5);
 else if(cameraMode===1) desired=carVisual.position.clone().add(new THREE.Vector3(0,1.8,0)).addScaledVector(carForward,1.2);
 else desired=carVisual.position.clone().add(new THREE.Vector3(0,10,0)).addScaledVector(carForward,-2);
 camera.position.lerp(desired,.09);
 const look=carVisual.position.clone().add(new THREE.Vector3(0,cameraMode===1?1.6:1,0)).addScaledVector(carForward,cameraMode===1?12:3);
 camera.lookAt(look);
 const kmh=Math.round(car.velocity.length()*3.6);
 speedText.textContent=kmh;
 gearText.textContent=handbrake?"P":forward<0?"R":kmh<2?"N":"D";
 renderer.render(scene,camera);
}
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
requestAnimationFrame(animate);
loading.style.display="none";