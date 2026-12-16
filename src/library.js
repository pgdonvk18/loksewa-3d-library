import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import {OrbitControls} from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";
import {GLTFLoader} from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
import {getApp,getApps,initializeApp} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {getFirestore,collection,doc,onSnapshot,query,where,runTransaction,serverTimestamp,updateDoc,getDocs} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";

const $=id=>document.getElementById(id);
$("year").textContent=new Date().getFullYear();
const SUPABASE_URL="https://edyirdedkiarguvurpxq.supabase.co";
const SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVkeWlyZGVka2lhcmd1dnVycHhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkwMTg2NjIsImV4cCI6MjEwNDU5NDY2Mn0.yhNn3YKmFSkxRdefk2F22qxTFhuKS90NH5fa3zzKSaY";
const api=async(table,params={})=>{const u=new URL(SUPABASE_URL+"/rest/v1/"+table);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);const r=await fetch(u,{headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY}});if(!r.ok)throw new Error("Study content request failed ("+r.status+"): "+(await r.text()).slice(0,180));return r.json()};
const app=getApps().length?getApp():initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
let currentUser=null,hasLibraryPresence=false,activeSeats=[],roomId="kharidar_hall",selectedDesk=-1,localSeated=false,roomObjects=[],deskMeshes=[],avatar,scene,camera,renderer,controls,raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),roomModel=null;
const rooms={kharidar_hall:{name:"Kharidar Hall",subtitle:"Kharidar Paper I & II · 15 focused cubicles",caption:"KHARIDAR · 15 FOCUSED CUBICLES"},luxury_university_library:{name:"University Library",subtitle:"Quiet walnut reading hall · 15 study seats",caption:"UNIVERSITY LIBRARY · 15 STUDY SEATS"}};
const hallColors=[0x9b5f38,0x7b4930,0xb17a4b,0x37566a,0x657a5c,0x9a7545,0x6c475b,0x526078];
const mat=(color,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(parent,w,h,d,color,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);parent.add(m);return m}
function cylinder(parent,rt,rb,h,color,x,y,z){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),mat(color));m.position.set(x,y,z);parent.add(m);return m}
function buildRoom(){
 const root=new THREE.Group();scene.add(root);roomObjects.push(root);
 const floor=box(root,13,.16,10,0x6e5946,0,-.12,0);floor.material.roughness=.95;
 box(root,13,3,.18,0xe6d7c3,0,1.38,-5);box(root,.18,3,10,0xcab79e,-6.5,1.38,0);box(root,.18,3,10,0xcab79e,6.5,1.38,0);
 box(root,13,.16,.18,0x4a3026,0,2.88,-5);
 for(let i=0;i<5;i++){const x=-4.8+i*2.4;box(root,1.3,1.15,.08,0x284657,x,1.55,-4.88);box(root,1.42,.08,.13,0x8a6a4e,x,2.15,-4.82)}
 // Long side bookshelves, filled with real-looking book spines.
 for(const side of [-1,1]){const x=side*6.15;box(root,.42,2.1,7.5,0x68452f,x,1.05,-.25);for(let s=0;s<4;s++){const z=-3.1+s*1.85;box(root,.48,.07,1.72,0x3c2921,x,0.42+s*.48,z);for(let b=0;b<9;b++){const h=.27+(b%3)*.05;box(root,.16,h,.13,hallColors[(b+s*2)%hallColors.length],x+(b%2?-.12:.12),.6+s*.48+h/2,z-.7+b*.17)}}}
 // 15 cubicles: three rows by five desks, matching the current Android app's active hall capacity.
 deskMeshes=[];
 for(let row=0;row<3;row++)for(let col=0;col<5;col++){
  const x=(col-2)*2.25,z=(row-1)*2.35+.15,g=new THREE.Group();g.position.set(x,0,z);g.userData={deskIndex:row*5+col};root.add(g);
  box(g,1.45,.13,.78,0x8a5a38,0,.82,0);box(g,1.38,.08,.7,0xc28a55,0,.91,0);
  for(const dx of [-.59,.59])for(const dz of [-.27,.27])box(g,.07,.8,.07,0x5d3d2c,dx,.4,dz);
  box(g,1.52,.95,.08,0xb46e3f,0,1.35,-.46);box(g,1.48,.04,.08,0xe6bd83,0,1.84,-.46);
  // Chair and seat marker.
  box(g,.62,.12,.58,0x344657,0,.48,.68);box(g,.62,.72,.12,0x344657,0,.86,.98);cylinder(g,.055,.08,.42,0x303b48,0,.22,.68);
  const marker=new THREE.Mesh(new THREE.CircleGeometry(.27,24),mat(0x69d7b4));marker.rotation.x=-Math.PI/2;marker.position.set(0,.03,.68);marker.material.transparent=true;marker.material.opacity=.6;g.add(marker);
  g.userData.marker=marker;deskMeshes.push(g);
  // Book, notebook and desk lamp.
  box(g,.25,.045,.18,hallColors[(row*5+col)%hallColors.length],-.35,1.02,.03);
  cylinder(g,.045,.06,.24,0xb58a53,.48,1.05,-.08);
  const lamp=new THREE.PointLight(0xffc77b,.55,2.2);lamp.position.set(.48,1.24,-.08);g.add(lamp);
 }
 // Pendant lights, ceiling beams, plants.
 for(let i=0;i<4;i++){const x=-4.5+i*3;box(root,.12,.12,9,0x72543c,x,2.84,0);cylinder(root,.025,.025,.55,0x5c4938,x,2.5,0);const shade=new THREE.Mesh(new THREE.ConeGeometry(.27,.18,20),mat(0xe2b66e));shade.position.set(x,2.22,0);root.add(shade);const light=new THREE.PointLight(0xffd49b,1.2,7);light.position.set(x,2.1,0);root.add(light)}
 for(const x of [-5.5,5.5]){cylinder(root,.28,.32,.42,0x9c6947,x,.15,3.9);for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),mat(0x52775a));leaf.scale.set(.5,1.4,.5);leaf.position.set(x+Math.sin(i*1.25)*.2,.52+i*.06,3.9+Math.cos(i*1.25)*.2);root.add(leaf)}}
 return root;
}
function makeAvatar(color=0x4779a7){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.62,4,8),mat(color));body.position.y=.8;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),mat(0xc58e68));head.position.y=1.36;g.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.205,16,8,0,Math.PI*2,0,Math.PI*.55),mat(0x30251f));hair.position.y=1.44;g.add(hair);for(const x of [-.09,.09]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),mat(0x171717));eye.position.set(x,1.37,.18);g.add(eye)}return g}
async function loadOriginalRoom(){
 const loader=new GLTFLoader();
 const parts=Array.from({length:7},(_,i)=>String(i+1).padStart(2,"0"));
 const encoded=(await Promise.all(parts.map(async p=>{const r=await fetch("./assets/environments/library-room-"+p+".b64");if(!r.ok)throw new Error("Room asset part "+p+" failed: "+r.status);return r.text()}))).join("").replace(/\\s/g,"");
 const raw=atob(encoded),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const gltf=await loader.parseAsync(bytes.buffer,"./assets/environments/");
 roomModel=gltf.scene;roomModel.name="LoksewaQuest Original University Library";
 roomModel.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.side=THREE.DoubleSide}}});
 scene.add(roomModel);
}
function loadAvatarModel(kind="male"){
 const loader=new GLTFLoader(),path=kind==="female"?"./assets/avatars/female.glb":"./assets/avatars/male.glb";
 loader.load(path,gltf=>{
  while(avatar.children.length)avatar.remove(avatar.children[0]);
  const model=gltf.scene;const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
  const scale=1.68/(size.y||1);model.scale.setScalar(scale);
  const scaledBounds=new THREE.Box3().setFromObject(model);model.position.y-=scaledBounds.min.y;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.side=THREE.DoubleSide}}});
  avatar.add(model);avatar.userData.avatarKind=kind;
 },undefined,error=>console.warn("Original LoksewaQuest avatar could not load",error));
}
function init3D(){const el=$("library-canvas");scene=new THREE.Scene();scene.background=new THREE.Color(0x1d2b35);scene.fog=new THREE.Fog(0x1d2b35,15,28);camera=new THREE.PerspectiveCamera(48,1,.1,80);camera.position.set(10,9,13);renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;el.append(renderer.domElement);scene.add(new THREE.HemisphereLight(0xffe8c9,0x35404a,2));const sun=new THREE.DirectionalLight(0xffe2bd,2.4);sun.position.set(-5,10,6);scene.add(sun);scene.add(new THREE.AmbientLight(0xffffff,.35));loadOriginalRoom().catch(error=>{console.error("Original library model failed; using lightweight fallback",error);buildRoom()});avatar=new THREE.Group();avatar.position.set(0,0,4.2);scene.add(avatar);loadAvatarModel("male");controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.65,0);controls.enableDamping=true;controls.maxPolarAngle=1.42;controls.minDistance=7;controls.maxDistance=24;controls.minAzimuthAngle=-Math.PI*.85;controls.maxAzimuthAngle=Math.PI*.85;
 const resize=()=>{const w=el.clientWidth||600,h=el.clientHeight||460;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};new ResizeObserver(resize).observe(el);resize();
 renderer.domElement.addEventListener("pointerdown",e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(deskMeshes,true);if(hits.length){let o=hits[0].object;while(o&&!Number.isInteger(o.userData.deskIndex))o=o.parent;if(o)selectDesk(o.userData.deskIndex)}});
 function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}animate();
}
function selectDesk(n){selectedDesk=n;deskMeshes.forEach((g,i)=>{g.userData.marker.material.color.setHex(i===n?0xffd16d:0x69d7b4);g.userData.marker.material.opacity=i===n?.95:.55});$("seat-caption").textContent="Desk #"+(n+1)+" selected";$("sit-button").disabled=!currentUser;$("sit-button").textContent=currentUser?"Sit at desk #"+(n+1):"Sign in to take a desk"}
function setRoom(id){const previousRoom=roomId;roomId=id;selectedDesk=-1;if(currentUser&&hasLibraryPresence&&previousRoom!==id){updateDoc(doc(db,"library_seats",currentUser.uid),{roomId:id,seatIndex:-1,status:"paused",sessionEndsAtMs:0,pomodoroStartedAtMs:0,posX:0,posZ:4.8,animState:"idle",lastHeartbeatAt:serverTimestamp(),updatedAt:serverTimestamp()}).catch(e=>console.warn("Room switch failed",e));localSeated=false;avatar.position.set(0,0,4.2)}else localSeated=false;document.querySelectorAll(".hall-tab").forEach(b=>b.classList.toggle("active",b.dataset.room===id));const r=rooms[id];$("selected-hall-name").textContent=r.name;$("selected-hall-desc").textContent=r.subtitle;$("hall-caption").textContent=r.caption;$("seat-caption").textContent="Choose a desk to sit";$("sit-button").textContent="Choose a desk first";$("sit-button").disabled=true;$("stand-button").classList.add("hidden");renderPresence();renderDeskGrid()}
function seatIsFresh(s){const hb=s.lastHeartbeatAt?.toMillis?.()||s.updatedAt?.toMillis?.()||0;return Date.now()-hb<((s.status==="focusing"||s.status==="break")?120000:90000)}
function renderDeskGrid(){const root=$("desk-grid");root.innerHTML="";for(let i=0;i<15;i++){const occupied=activeSeats.some(s=>s.roomId===roomId&&s.seatIndex===i&&s.userId!==currentUser?.uid&&seatIsFresh(s));const b=document.createElement("button");b.className="desk-chip"+(occupied?" occupied":"")+(selectedDesk===i?" selected":"");b.disabled=occupied;b.innerHTML="<b>"+String(i+1).padStart(2,"0")+"</b><small>"+(occupied?"In use":"Available")+"</small>";b.onclick=()=>selectDesk(i);root.append(b)}}
function renderPresence(){const list=activeSeats.filter(s=>s.roomId===roomId&&seatIsFresh(s));$("occupied-count").textContent=list.length;$("presence-label").textContent=currentUser?"Live · "+activeSeats.length+" active":"Sign in for live presence";const el=$("presence-list");el.innerHTML="";if(!currentUser){el.textContent="Sign in to view live students.";return}if(!list.length){el.textContent="You can be the first aspirant in this hall.";return}for(const s of list.slice(0,8)){const row=document.createElement("div");row.className="presence-person";const dot=document.createElement("i");const name=document.createElement("span");name.textContent=s.displayName||"Aspirant";const status=document.createElement("small");status.textContent=s.seatIndex>=0?"Desk "+(s.seatIndex+1):"Exploring";row.append(dot,name,status);el.append(row)}}
document.querySelectorAll("[data-room]").forEach(b=>b.addEventListener("click",()=>setRoom(b.dataset.room)));
$("sit-button").onclick=async()=>{
 if(!currentUser){$("login-open").click();return}
 if(selectedDesk<0)return;
 const btn=$("sit-button");btn.disabled=true;btn.textContent="Checking desk availability…";
 let stage="checking active seats";
 try{
  const uid=currentUser.uid,myRef=doc(db,"library_seats",uid),claimMs=Date.now();
  const row=Math.floor(selectedDesk/5),col=selectedDesk%5;
  const deskX=(col-2)*2.25,deskZ=(row-1)*2.35+.83;
  const activeSnap=await getDocs(query(collection(db,"library_seats"),where("active","==",true)));
  const peerRefs=activeSnap.docs.filter(d=>d.id!==uid&&d.data().roomId===roomId).slice(0,40).map(d=>d.ref);
  stage="claiming the selected desk";
  await runTransaction(db,async tx=>{
   const mine=await tx.get(myRef);
   for(const peerRef of peerRefs){
    const peer=await tx.get(peerRef);if(!peer.exists())continue;
    const p=peer.data();if(p.roomId!==roomId||p.seatIndex<0)continue;
    const hb=p.lastHeartbeatAt?.toMillis?.()||p.updatedAt?.toMillis?.()||0;
    const fresh=claimMs-hb<((p.status==="focusing"||p.status==="break")?120000:90000);
    if(fresh&&p.seatIndex===selectedDesk)throw new Error("Desk #"+(selectedDesk+1)+" is already occupied. Choose another desk.");
   }
   const old=mine.exists()?mine.data():{};
   const common={
    displayName:(currentUser.displayName||currentUser.email||"Aspirant").trim().slice(0,80)||"Aspirant",
    photoUrl:(currentUser.photoURL||"").slice(0,500),targetExam:"Kharidar",equippedBadge:"badge_aspirant",
    roomId,seatIndex:selectedDesk,subjectTag:"सामान्य ज्ञान (GK)",status:"paused",
    sessionEndsAtMs:0,todayFocusMinutes:Math.max(0,Math.min(1440,Number(old.todayFocusMinutes)||0)),
    posX:deskX,posZ:deskZ,rotY:Math.PI,animState:"sit",avatarPreset:old.avatarPreset||"",
    deskEquipPreset:old.deskEquipPreset||"",emote:"",emoteAtMs:0,pomodoroStartedAtMs:claimMs,
    active:true,lastHeartbeatAt:serverTimestamp(),updatedAt:serverTimestamp()
   };
   if(mine.exists()){
    // Keep userId, createdAt and protected cheer fields untouched, matching Android.
    tx.update(myRef,common);
   }else{
    tx.set(myRef,{userId:uid,...common,sessionGoal:"",timerDurationMin:25,cheersCount:0,
     lastCheerEmoji:"",lastCheerByUid:"",createdAt:serverTimestamp()});
   }
  });
  localSeated=true;hasLibraryPresence=true;avatar.position.set(deskX,0,deskZ);
  $("seat-caption").textContent="You are at desk #"+(selectedDesk+1);
  $("sit-button").classList.add("hidden");$("stand-button").classList.remove("hidden");renderDeskGrid();
 }catch(e){
  console.error("Desk claim failed at "+stage,e);
  alert((e.message||"Could not claim this desk.")+(e.code?" ["+e.code+"]":""));
  btn.disabled=false;btn.textContent="Try another desk";
 }
};
$("stand-button").onclick=async()=>{if(!currentUser)return;try{await updateDoc(doc(db,"library_seats",currentUser.uid),{seatIndex:-1,status:"paused",sessionEndsAtMs:0,pomodoroStartedAtMs:0,posX:0,posZ:4.8,rotY:Math.PI,animState:"idle",emote:"",emoteAtMs:0,active:true,lastHeartbeatAt:serverTimestamp(),updatedAt:serverTimestamp()});localSeated=false;hasLibraryPresence=true;avatar.position.set(0,0,4.2);$("stand-button").classList.add("hidden");$("sit-button").classList.remove("hidden");$("sit-button").disabled=selectedDesk<0;$("sit-button").textContent=selectedDesk>=0?"Sit at desk #"+(selectedDesk+1):"Choose a desk first";$("seat-caption").textContent="Choose a desk to sit"}catch(e){alert(e.message||"Unable to stand up from this desk.")}};
function nudge(dx,dz){if(localSeated)return;const nx=THREE.MathUtils.clamp(avatar.position.x+dx*.62,-5.3,5.3),nz=THREE.MathUtils.clamp(avatar.position.z-dz*.62,-4.1,4.1);avatar.position.set(nx,0,nz);avatar.rotation.y=dx<0?Math.PI/2:dx>0?-Math.PI/2:dz>0?0:Math.PI;controls.target.set(nx,.65,nz);if(currentUser&&hasLibraryPresence)updateDoc(doc(db,"library_seats",currentUser.uid),{posX:nx,posZ:nz,rotY:avatar.rotation.y,animState:"walk",lastHeartbeatAt:serverTimestamp(),updatedAt:serverTimestamp()}).catch(e=>console.warn("Movement sync failed",e))}
for(const [id,dx,dz] of [["move-up",0,1],["move-down",0,-1],["move-left",-1,0],["move-right",1,0]])$(id).addEventListener("click",()=>nudge(dx,dz));

let exams=[],papers=[],sections=[],topics=[],questions=[],activeTopicIndex=-1,bookmarks=new Set(JSON.parse(localStorage.getItem("lq-study-bookmarks")||"[]")),bookmarkOnly=false,fontSize=17,sepia=false;
const setOptions=(el,items,placeholder)=>{el.innerHTML="";const first=document.createElement("option");first.value="";first.textContent=placeholder;el.append(first);for(const item of items){const o=document.createElement("option");o.value=item.id;o.textContent=item.name;el.append(o)}};
async function loadExams(){const select=$("exam-select");select.innerHTML='<option value="">Loading exams…</option>';try{exams=await api("study_exams",{select:"id,name,slug,description,icon,display_order,is_active",is_active:"eq.true",order:"display_order.asc"});setOptions(select,exams,"Choose exam level");if(exams.length){select.value=exams[0].id;await loadPapers(exams[0].id)}}catch(e){select.innerHTML='<option value="">Unable to load exams</option>';showStudyError(e.message)}}
async function loadPapers(id){papers=[];sections=[];topics=[];setOptions($("paper-select"),[],"Loading papers…");$("paper-select").disabled=true;$("section-select").disabled=true;renderTopics();try{papers=await api("study_papers",{select:"id,exam_id,name,slug,display_order,is_active",exam_id:"eq."+id,is_active:"eq.true",order:"display_order.asc"});setOptions($("paper-select"),papers,"Choose paper");$("paper-select").disabled=false;if(papers.length){$("paper-select").value=papers[0].id;await loadSections(papers[0].id)}}catch(e){showStudyError(e.message)}}
async function loadSections(id){sections=[];topics=[];setOptions($("section-select"),[],"Loading sections…");$("section-select").disabled=true;renderTopics();try{sections=await api("study_sections",{select:"id,paper_id,name,slug,marks,description,display_order,is_active",paper_id:"eq."+id,is_active:"eq.true",order:"display_order.asc"});setOptions($("section-select"),sections,"Choose section");$("section-select").disabled=false;if(sections.length){$("section-select").value=sections[0].id;await loadTopics(sections[0].id)}}catch(e){showStudyError(e.message)}}
async function loadTopics(id){topics=[];$("topics-heading").textContent=sections.find(x=>x.id===id)?.name||"Study topics";$("topic-list").innerHTML='<div class="loading-study">Loading syllabus topics…</div>';try{const cols="id,section_id,parent_id,title,title_en,slug,description,description_en,notes,notes_en,important_points,important_points_en,difficulty,reading_minutes,display_order,is_published,is_active";try{topics=await api("study_topics",{select:cols,section_id:"eq."+id,is_active:"eq.true",is_published:"eq.true",order:"display_order.asc"})}catch(e){if(!/column|does not exist|42703/i.test(e.message))throw e;topics=await api("study_topics",{select:"id,section_id,parent_id,title,slug,description,notes,important_points,difficulty,reading_minutes,display_order,is_active",section_id:"eq."+id,is_active:"eq.true",order:"display_order.asc"})}renderTopics()}catch(e){$("topic-list").innerHTML="";showStudyError(e.message)}}
function showStudyError(msg){const d=document.createElement("div");d.className="study-error";d.textContent=msg;$("topic-list").prepend(d)}
function titleOf(t){return t.title||"Untitled topic"}
function renderTopics(){const el=$("topic-list");el.innerHTML="";const q=$("topic-search").value.trim().toLowerCase();const list=topics.filter(t=>(!bookmarkOnly||bookmarks.has(t.id))&&(!q||[t.title,t.title_en,t.description,t.description_en].join(" ").toLowerCase().includes(q)));if(!list.length){const d=document.createElement("div");d.className="empty-study";d.innerHTML="<span>▤</span><b>"+(bookmarkOnly?"No saved topics in this section":"No topics found")+"</b><p>"+(bookmarkOnly?"Bookmark a topic to find it here.":"Choose another section or change your search.")+"</p>";el.append(d);return}for(const t of list){const row=document.createElement("article");row.className="topic-row";const code=String(t.display_order||list.indexOf(t)+1).padStart(2,"0");const main=document.createElement("button");main.className="topic-open";const n=document.createElement("span");n.className="topic-number";n.textContent=code;const body=document.createElement("span");body.className="topic-main";const title=document.createElement("b");title.textContent=titleOf(t);const desc=document.createElement("small");desc.textContent=t.description||"Open notes and important points";body.append(title,desc);const meta=document.createElement("span");meta.className="topic-meta";meta.textContent=(t.reading_minutes||5)+" min";main.append(n,body,meta);main.onclick=()=>openTopic(t);const save=document.createElement("button");save.className="topic-save";save.textContent=bookmarks.has(t.id)?"♥":"♡";save.title="Save topic";save.onclick=()=>toggleBookmark(t.id);row.append(main,save);el.append(row)}}
function toggleBookmark(id){if(bookmarks.has(id))bookmarks.delete(id);else bookmarks.add(id);localStorage.setItem("lq-study-bookmarks",JSON.stringify([...bookmarks]));renderTopics();if(activeTopicIndex>=0&&topics[activeTopicIndex]?.id===id)$("reader-bookmark").textContent=bookmarks.has(id)?"♥ Saved":"♡ Save"}
async function openTopic(topic){activeTopicIndex=topics.findIndex(x=>x.id===topic.id);$("reader-title").textContent=titleOf(topic);$("reader-content").classList.toggle("sepia",sepia);$("reader-content").style.fontSize=fontSize+"px";$("reader-content").innerHTML="";const intro=document.createElement("p");intro.className="reader-intro";intro.textContent=topic.description||"";$("reader-content").append(intro);const notes=document.createElement("div");notes.className="reader-notes";notes.innerHTML=sanitize(topic.notes||"<p>Study notes for this topic have not been added yet.</p>");$("reader-content").append(notes);const points=topic.important_points||[];if(points.length){const h=document.createElement("h3");h.textContent="महत्त्वपूर्ण बुँदाहरू";const ul=document.createElement("ul");for(const p of points){const li=document.createElement("li");li.textContent=p;ul.append(li)}$("reader-content").append(h,ul)}$("reader-bookmark").textContent=bookmarks.has(topic.id)?"♥ Saved":"♡ Save";$("reader-position").textContent=(activeTopicIndex+1)+" / "+topics.length;$("reader-prev").disabled=activeTopicIndex<=0;$("reader-next").disabled=activeTopicIndex>=topics.length-1;$("reader-dialog").showModal();try{questions=await api("study_questions",{select:"id,topic_id,question_type,question,question_en,answer,answer_en,explanation,explanation_en,difficulty,marks,options,correct_option,is_important,display_order",topic_id:"eq."+topic.id,order:"display_order.asc"});if(questions.length){const h=document.createElement("h3");h.textContent="अभ्यास प्रश्नहरू";$("reader-content").append(h);for(const q of questions){const card=document.createElement("div");card.className="reader-question";const question=document.createElement("b");question.textContent=q.question;card.append(question);if(q.answer){const ans=document.createElement("p");ans.textContent=q.answer;card.append(ans)}if(q.explanation){const exp=document.createElement("small");exp.textContent="स्पष्टीकरण: "+q.explanation;card.append(exp)}$("reader-content").append(card)}}}catch(e){console.warn("Study questions unavailable",e)}}
function sanitize(html){const doc=new DOMParser().parseFromString(html,"text/html");doc.querySelectorAll("script,style,iframe,object,embed,form").forEach(x=>x.remove());doc.querySelectorAll("*").forEach(el=>[...el.attributes].forEach(a=>{if(a.name.startsWith("on")||((a.name==="href"||a.name==="src")&&/^\s*javascript:/i.test(a.value)))el.removeAttribute(a.name)}));return doc.body.innerHTML}
$("exam-select").onchange=e=>e.target.value&&loadPapers(e.target.value);$("paper-select").onchange=e=>e.target.value&&loadSections(e.target.value);$("section-select").onchange=e=>e.target.value&&loadTopics(e.target.value);$("topic-search").oninput=renderTopics;$("bookmark-filter").onclick=()=>{bookmarkOnly=!bookmarkOnly;$("bookmark-filter").classList.toggle("active",bookmarkOnly);renderTopics()};$("reader-close").onclick=()=>$("reader-dialog").close();$("reader-bookmark").onclick=()=>{const t=topics[activeTopicIndex];if(t)toggleBookmark(t.id)};$("font-down").onclick=()=>{fontSize=Math.max(13,fontSize-1);$("reader-content").style.fontSize=fontSize+"px"};$("font-up").onclick=()=>{fontSize=Math.min(24,fontSize+1);$("reader-content").style.fontSize=fontSize+"px"};$("sepia-toggle").onclick=()=>{sepia=!sepia;$("reader-content").classList.toggle("sepia",sepia)};$("reader-prev").onclick=()=>activeTopicIndex>0&&openTopic(topics[activeTopicIndex-1]);$("reader-next").onclick=()=>activeTopicIndex<topics.length-1&&openTopic(topics[activeTopicIndex+1]);

let timerInterval=null,seconds=1500,remaining=1500,sessionStartedAtMs=0,sessionKey="";function fmt(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}function updateTimer(){$("focus-timer").textContent=fmt(remaining)}async function completeFocusSession(){const durationMin=Math.round(seconds/60);if(!currentUser){$("timer-status").textContent="Session completed. Sign in to submit a verified study reward.";return}try{$("timer-status").textContent="Verifying your focus session with LoksewaQuest…";const token=await currentUser.getIdToken();const response=await fetch(SUPABASE_URL+"/functions/v1/coin-system",{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY,"Content-Type":"application/json"},body:JSON.stringify({action:"library_pomodoro_complete",firebase_id_token:token,set_key:sessionKey,questions_answered:durationMin,score:sessionStartedAtMs})});const data=await response.json();if(!response.ok||data.ok===false)throw new Error(data.error||"The reward server could not verify this session.");const coins=Number(data.delta||0),rp=Number(data.rp||data.cost||0);$("timer-status").textContent="Verified! +"+coins+" Focus Coins · +"+rp+" Rank Points. Your progress is synced.";alert("Focus session verified! You earned "+coins+" coins and "+rp+" Rank Points.")}catch(e){$("timer-status").textContent="Session ended, but reward verification failed: "+e.message+" You can review your account in the LoksewaQuest app."}}$("focus-duration").onchange=e=>{seconds=Number(e.target.value)*60;remaining=seconds;sessionStartedAtMs=0;sessionKey="";updateTimer()};$("timer-start").onclick=()=>{if(timerInterval){clearInterval(timerInterval);timerInterval=null;$("timer-start").textContent="Resume focus";$("timer-status").textContent="Focus paused.";return}if(remaining<=0)remaining=seconds;if(!sessionStartedAtMs){sessionStartedAtMs=Date.now();sessionKey=(crypto.randomUUID?crypto.randomUUID():("web_"+Date.now()+"_"+Math.random().toString(36).slice(2))).slice(0,80)}timerInterval=setInterval(()=>{remaining--;updateTimer();if(remaining<=0){clearInterval(timerInterval);timerInterval=null;$("timer-start").textContent="Start focus";completeFocusSession()}},1000);$("timer-start").textContent="Pause focus";$("timer-status").textContent="Stay focused. Your timer is running."};$("timer-reset").onclick=()=>{clearInterval(timerInterval);timerInterval=null;remaining=seconds;sessionStartedAtMs=0;sessionKey="";updateTimer();$("timer-start").textContent="Start focus";$("timer-status").textContent="Timer reset."};

const dialog=$("auth-dialog");let unsubSeats=null,heartbeatTimer=null;$("login-open").onclick=()=>dialog.showModal();function showAuthError(e){$("auth-error").textContent=e.message||"Authentication failed";$("auth-error").classList.remove("hidden")}
onAuthStateChanged(auth,user=>{currentUser=user;if(!user)hasLibraryPresence=false;if(heartbeatTimer){clearInterval(heartbeatTimer);heartbeatTimer=null}if(user){heartbeatTimer=setInterval(()=>{if(hasLibraryPresence&&currentUser)updateDoc(doc(db,"library_seats",currentUser.uid),{lastHeartbeatAt:serverTimestamp(),updatedAt:serverTimestamp()}).catch(e=>console.warn("Library heartbeat failed",e))},25000)}$("user-label").textContent=user?(user.displayName||user.email||"Signed in"):"Guest mode";$("login-open").classList.toggle("hidden",!!user);$("logout").classList.toggle("hidden",!user);$("sit-button").disabled=!user||selectedDesk<0;if(!user){$("sit-button").textContent="Sign in to take a desk";if(unsubSeats){unsubSeats();unsubSeats=null}activeSeats=[];renderPresence();renderDeskGrid()}else{if(!unsubSeats){const q=query(collection(db,"library_seats"),where("active","==",true));unsubSeats=onSnapshot(q,snap=>{activeSeats=snap.docs.map(d=>d.data());renderPresence();renderDeskGrid()},e=>{console.warn(e);$("presence-label").textContent="Presence unavailable"})}}});
$("logout").onclick=()=>import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js").then(m=>m.signOut(auth));$("email-login").onclick=async e=>{e.preventDefault();try{const m=await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");await m.signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);dialog.close()}catch(e){showAuthError(e)}};$("email-register").onclick=async e=>{e.preventDefault();try{const m=await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");await m.createUserWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);dialog.close()}catch(e){showAuthError(e)}};$("google-login").onclick=async e=>{e.preventDefault();try{const m=await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");await m.signInWithPopup(auth,new m.GoogleAuthProvider());dialog.close()}catch(e){showAuthError(e)}};

init3D();setRoom(roomId);loadExams();updateTimer();
