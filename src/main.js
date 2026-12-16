import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import {OrbitControls} from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";
import {GLTFExporter} from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/exporters/GLTFExporter.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signOut} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {firebaseConfig} from "./firebase-config.js";
const $=id=>document.getElementById(id);$("year").textContent=new Date().getFullYear();
const state={gender:"male",skin:"#f2c7a5",hair:"short",face:"soft",outfit:"casual",cloth:"#426fb5",height:100,build:100,eyes:"bright",accessory:"none"};
let auth=null,root=new THREE.Group(),scene,camera,renderer,controls,autoRotate=true;
const material=(color,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function add(parent,geometry,mat,pos,scale,rotation){const m=new THREE.Mesh(geometry,mat);if(pos)m.position.set(...pos);if(scale)m.scale.set(...scale);if(rotation)m.rotation.set(...rotation);parent.add(m);return m}
function ball(parent,mat,pos,scale){return add(parent,new THREE.SphereGeometry(1,24,18),mat,pos,scale)}
function limb(parent,mat,pos,radius,length,rotation){return add(parent,new THREE.CapsuleGeometry(radius,length,6,12),mat,pos,[1,1,1],rotation)}
function buildAvatar(){
 scene.remove(root);root=new THREE.Group();scene.add(root);
 const skin=material(state.skin),hair=material(0x30232b),cloth=material(state.cloth),pants=material(0x344158),shoe=material(0x20283a),white=material(0xf7f2e9),iris=material(0x342a28),dark=material(0x171a24),gold=material(0xe4bd78,.35,.2);
 const build=state.build/100;root.scale.set(1,state.height/100,1);
 for(const side of [-1,1]){const x=side*.17*build;limb(root,pants,[x,-.72,0],.13*build,.63);ball(root,shoe,[x,-1.08,.045],[.16,.09,.25])}
 const torsoWidth=(state.gender==="female" ? 0.35 : 0.39)*build,shoulder=(state.gender==="female" ? 0.42 : 0.48)*build;
 limb(root,cloth,[0,-.03,0],torsoWidth,.58);ball(root,cloth,[0,.24,0],[shoulder,.17,.22]);limb(root,skin,[0,.39,0],.105,.12);
 for(const side of [-1,1]){const x=side*(shoulder+.1);limb(root,cloth,[x,.03,0],.105*build,.38,[0,0,side*.12]);ball(root,skin,[x+side*.025,-.27,.015],[.085,.095,.085])}
 if(state.outfit==="formal"){add(root,new THREE.ConeGeometry(.09,.19,4),white,[0,.17,.205],[1,1,1],[Math.PI,0,Math.PI/4]);add(root,new THREE.BoxGeometry(.045,.19,.025),gold,[0,.02,.226])}
 if(state.outfit==="sport")add(root,new THREE.BoxGeometry(.055,.5,.018),gold,[0,-.04,.385]);
 const headScale=state.face==="round"?[.27,.30,.25]:(state.face==="angular"?[.235,.32,.24]:[.25,.31,.245]);
 ball(root,skin,[0,.72,0],headScale);
 for(const side of [-1,1])ball(root,skin,[side*.25,.72,0],[.055,.085,.05]);
 ball(root,skin,[0,.68,.238],[.045,.07,.045]);
 for(const side of [-1,1]){ball(root,white,[side*.095,.77,.218],[.064,.045,.025]);ball(root,iris,[side*.095,.77,.241],[state.eyes==="bold" ? 0.027 : 0.021,.03,.012]);ball(root,dark,[side*.095,.77,.251],[.011,.016,.008]);limb(root,hair,[side*.095,.835,.212],.018,.07,[0,0,side*.08])}
 add(root,new THREE.TorusGeometry(.045,.008,6,16,Math.PI),material(0x8e514c),[0,.61,.235],[1,.55,1],[0,0,Math.PI]);
 if(state.hair!=="none"){
  if(state.hair==="long"){ball(root,hair,[0,.79,-.035],[.27,.31,.25]);for(const side of [-1,1])limb(root,hair,[side*.235,.48,-.005],.055,.43)}
  else if(state.hair==="bun"){ball(root,hair,[0,.86,-.02],[.26,.22,.24]);ball(root,hair,[0,1.08,-.02],[.11,.12,.11])}
  else if(state.hair==="curly"){for(let i=0;i<9;i++){const a=i/9*Math.PI*2;ball(root,hair,[Math.cos(a)*.19,.94,Math.sin(a)*.16],[.11,.12,.11])}ball(root,hair,[0,.96,0],[.2,.13,.19])}
  else{ball(root,hair,[0,.94,-.015],[.255,.14,.24]);ball(root,hair,[0,.91,.16],[.21,.08,.12])}
 }
 if(state.accessory==="glasses"){const frame=material(0x252b38,.3,.5);for(const side of [-1,1])add(root,new THREE.TorusGeometry(.075,.009,6,20),frame,[side*.095,.77,.252]);add(root,new THREE.BoxGeometry(.06,.012,.012),frame,[0,.77,.255])}
 if(state.accessory==="cap"){const cap=material(0x253c63);ball(root,cap,[0,1,.005],[.27,.09,.25]);add(root,new THREE.CylinderGeometry(.24,.24,.025,24),cap,[0,.96,.02])}
 root.position.y=.08;
}
function initStage(){const el=$("avatar-canvas");scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(32,1,.1,100);camera.position.set(3.1,1.25,5.8);renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;el.append(renderer.domElement);scene.add(new THREE.HemisphereLight(0xdceeff,0x26314b,2.1));const key=new THREE.DirectionalLight(0xfff1dc,3.2);key.position.set(3,6,5);scene.add(key);const fill=new THREE.DirectionalLight(0x79c9ff,1.8);fill.position.set(-4,2,2);scene.add(fill);const rim=new THREE.PointLight(0x7be5df,18,10);rim.position.set(0,2,-3);scene.add(rim);const floor=new THREE.Mesh(new THREE.CircleGeometry(2.1,64),material(0x1b2d48));floor.rotation.x=-Math.PI/2;floor.position.y=-1.13;scene.add(floor);const grid=new THREE.GridHelper(4.5,24,0x476080,0x263b56);grid.position.y=-1.12;scene.add(grid);controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.05,0);controls.enableDamping=true;controls.minDistance=3.2;controls.maxDistance=8;controls.minPolarAngle=.35;controls.maxPolarAngle=2.25;const resize=()=>{const w=el.clientWidth||400,h=el.clientHeight||500;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};new ResizeObserver(resize).observe(el);resize();function animate(){requestAnimationFrame(animate);if(autoRotate)root.rotation.y+=.0035;controls.update();renderer.render(scene,camera)}animate();buildAvatar()}
function refresh(){buildAvatar();$("studio-message").textContent="Updated! Your character preview is live."}
function bindSwatches(id,key){$(id).addEventListener("click",e=>{const b=e.target.closest("[data-color]");if(!b)return;state[key]=b.dataset.color;$(id).querySelectorAll(".swatch").forEach(x=>x.classList.toggle("selected",x===b));refresh()})}
bindSwatches("skin-options","skin");bindSwatches("outfit-colors","cloth");
document.querySelectorAll("[data-gender]").forEach(b=>b.onclick=()=>{state.gender=b.dataset.gender;document.querySelectorAll("[data-gender]").forEach(x=>x.classList.toggle("active",x===b));if(state.gender==="female"&&state.hair==="short")state.hair="long";$("hair-style").value=state.hair;refresh()});
document.querySelectorAll("[data-outfit]").forEach(b=>b.onclick=()=>{state.outfit=b.dataset.outfit;document.querySelectorAll("[data-outfit]").forEach(x=>x.classList.toggle("selected",x===b));refresh()});
for(const pair of [["hair-style","hair"],["face-style","face"],["eye-style","eyes"],["accessory","accessory"]])$(pair[0]).onchange=e=>{state[pair[1]]=e.target.value;refresh()};
for(const pair of [["height","height","height-value"],["build","build","build-value"]])$(pair[0]).oninput=e=>{state[pair[1]]=Number(e.target.value);$(pair[2]).textContent=state[pair[1]]+"%";refresh()};
$("rotate-toggle").onclick=()=>{autoRotate=!autoRotate;$("rotate-toggle").textContent="↻ Auto rotate: "+(autoRotate?"on":"off")};
$("reset-camera").onclick=()=>{camera.position.set(3.1,1.25,5.8);controls.target.set(0,.05,0);controls.update()};
$("save-avatar").onclick=()=>{const saved=JSON.parse(localStorage.getItem("lq-avatar-presets")||"[]");saved.push({id:Date.now().toString(),name:(state.gender==="male"?"Male":"Female")+" Avatar "+(saved.length+1),config:{...state},createdAt:new Date().toISOString()});localStorage.setItem("lq-avatar-presets",JSON.stringify(saved));$("studio-message").textContent="Avatar saved on this device. Cloud sync will be added after Firebase configuration."};
$("export-avatar").onclick=()=>{const exporter=new GLTFExporter();exporter.parse(root,result=>{const blob=new Blob([result],{type:"model/gltf-binary"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="loksewaquest-avatar.glb";a.click();URL.revokeObjectURL(url);$("studio-message").textContent="Your GLB avatar export is ready."},error=>{$("studio-message").textContent="Export failed: "+error.message},{binary:true,onlyVisible:true})};
const assets=[{name:"Stylized Male Character",category:"Characters",desc:"Start with a customizable male avatar."},{name:"Stylized Female Character",category:"Characters",desc:"Start with a customizable female avatar."},{name:"Study Desk",category:"Objects",desc:"A modular study-space object preview."},{name:"Bookshelf",category:"Objects",desc:"A simple library furnishing preview."},{name:"Study Library",category:"Environments",desc:"A 3D environment collection coming soon."}];let category="All",query="";
function renderCatalog(){const grid=$("asset-grid");grid.innerHTML="";const list=assets.filter(a=>(category==="All"||a.category===category)&&(a.name+" "+a.desc).toLowerCase().includes(query));$("empty").classList.toggle("hidden",list.length>0);for(const a of list){const el=document.createElement("article");el.className="card";el.innerHTML='<div class="preview"></div><div class="info"><h3>'+a.name+'</h3><p>'+a.desc+'</p><div class="meta"><span>'+a.category+'</span><span>COMING SOON</span></div></div>';grid.append(el)}}
$("filters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;category=b.dataset.category;document.querySelectorAll("#filters button").forEach(x=>x.classList.toggle("active",x===b));renderCatalog()});$("search").addEventListener("input",e=>{query=e.target.value.toLowerCase().trim();renderCatalog()});renderCatalog();initStage();
const dialog=$("auth-dialog");$("login-open").onclick=()=>dialog.showModal();function showError(e){$("auth-error").textContent=e.message||"Authentication failed";$("auth-error").classList.remove("hidden")}async function run(fn){$("auth-error").classList.add("hidden");try{await fn();dialog.close()}catch(e){showError(e)}}
function initFirebase(){if(firebaseConfig.apiKey.startsWith("PASTE_")){$("user-label").textContent="Firebase setup needed";return}const app=initializeApp(firebaseConfig);auth=getAuth(app);onAuthStateChanged(auth,user=>{$("user-label").textContent=user?(user.displayName||user.email||"Signed in"):"Guest mode";$("login-open").classList.toggle("hidden",!!user);$("logout").classList.toggle("hidden",!user)})}
$("email-login").onclick=()=>auth?run(()=>signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value)):showError({message:"Add Firebase Web App config first."});$("email-register").onclick=()=>auth?run(()=>createUserWithEmailAndPassword(auth,$("email").value.trim(),$("password").value)):showError({message:"Add Firebase Web App config first."});$("google-login").onclick=()=>auth?run(()=>signInWithPopup(auth,new GoogleAuthProvider())):showError({message:"Add Firebase Web App config first."});$("logout").onclick=()=>auth&&signOut(auth);initFirebase();
