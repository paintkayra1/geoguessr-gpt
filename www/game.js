(function(){
"use strict";
const $=id=>document.getElementById(id);
const canvas=$("board"),ctx=canvas.getContext("2d"),fogCanvas=document.createElement("canvas"),fogCtx=fogCanvas.getContext("2d");
const W=1200,H=760,MAP_W=2600,MAP_H=1900;
fogCanvas.width=W;fogCanvas.height=H;
const names=["Mavi","Pembe","Sarı","Yeşil","Turuncu","Mor","Beyaz","Kırmızı","Siyah","Camgöbeği"];
const colors=["#28a9df","#ed6b9d","#e7c84a","#55c889","#e78a43","#9b80db","#dce6ee","#e85d5d","#67778c","#45cbd0"];
const rooms=[
 {n:"ÜST MOTOR",x:100,y:100,w:350,h:360,c:"#29475b"},
 {n:"GÜVENLİK",x:160,y:560,w:310,h:230,c:"#2b455c"},
 {n:"MEDBAY",x:500,y:360,w:320,h:270,c:"#264b58"},
 {n:"KAFETERYA",x:850,y:100,w:650,h:440,c:"#29435d"},
 {n:"SİLAHLAR",x:1580,y:110,w:330,h:270,c:"#31475e"},
 {n:"O2",x:1660,y:430,w:260,h:220,c:"#2b4d55"},
 {n:"NAVİGASYON",x:2020,y:110,w:440,h:350,c:"#2d435f"},
 {n:"ELEKTRİK",x:330,y:1010,w:350,h:290,c:"#4b3c51"},
 {n:"DEPO",x:850,y:900,w:500,h:430,c:"#4b4a3c"},
 {n:"YÖNETİM",x:1430,y:760,w:340,h:290,c:"#2c4d60"},
 {n:"İLETİŞİM",x:1840,y:1070,w:310,h:220,c:"#31465e"},
 {n:"KALKANLAR",x:2190,y:900,w:320,h:300,c:"#31505c"},
 {n:"ALT MOTOR",x:90,y:1390,w:360,h:320,c:"#29475b"},
 {n:"REAKTÖR",x:520,y:1410,w:360,h:300,c:"#493b4b"}
];
const corridors=[
 {x:390,y:235,w:500,h:115},{x:1450,y:235,w:150,h:120},{x:1900,y:230,w:150,h:115},
 {x:660,y:480,w:250,h:115},{x:360,y:760,w:150,h:270},{x:430,y:700,w:450,h:115},
 {x:1150,y:520,w:160,h:390},{x:1300,y:850,w:150,h:110},{x:1350,y:870,w:100,h:120},
 {x:1740,y:850,w:170,h:115},{x:1880,y:600,w:140,h:500},{x:350,y:1280,w:150,h:140},
 {x:430,y:1490,w:110,h:120},{x:880,y:1080,w:200,h:115},{x:1350,y:1050,w:300,h:115},
 {x:1650,y:1030,w:200,h:115},{x:2130,y:1030,w:90,h:115}
];
const tasks=[
 {x:1110,y:220,n:"KABLO PANELİ"},{x:1740,y:230,n:"SİLAH KONTROLÜ"},
 {x:650,y:500,n:"MEDBAY TARAMASI"},{x:510,y:1130,n:"ELEKTRİK"},
 {x:1585,y:900,n:"KART OKUTMA"},{x:2330,y:1050,n:"KALKANLAR"},
 {x:700,y:1535,n:"REAKTÖR"}
];
const rnd=(a,b)=>a+Math.random()*(b-a);
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let player,bots=[],bodies=[],role="crew",level="normal",done=0,playing=false,ended=false,last=0,keys={},held={},cool=0,sabotageCooldown=0,sabotageTimer=0,impTimer=13,toastTimer=0,introTimer=null;
let modInstalled=localStorage.getItem("amongUsGPT_allRoles")==="1";
let modManifest=null;
const extraRoles=["Mühendis","Bilim İnsanı","Koruyucu Melek","Dedektif","Gözcü","Şekil Değiştirici"];
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");toastTimer=2.5}
function setModStatus(s){$("modStatus").textContent=s;$("modsTab").textContent=modInstalled?"MODLAR ✓":"MODLAR"}
function setModInstalled(v,manifest){
 modInstalled=!!v;
 if(manifest)modManifest=manifest;
 localStorage.setItem("amongUsGPT_allRoles",modInstalled?"1":"0");
 setModStatus(modInstalled?"MOD VAR • KURULDU":"Mod yok");
}
function hud(){
 let special=player&&player.subRole?" • "+player.subRole.toLocaleUpperCase("tr-TR"):"";
 $("stat").textContent=role==="crew"?"Görevler: "+done+"/"+tasks.length:"Etkisiz: "+bots.filter(b=>!b.alive).length+"/"+bots.length;
 $("roleText").textContent=(role==="crew"?"MÜRETTEBAT":"SAHTEKÂR")+special;
 $("useBtn").classList.toggle("hidden",role==="impostor");
 $("killBtn").classList.toggle("hidden",role!=="impostor");
 $("sabotageBtn").classList.toggle("hidden",role!=="impostor");
}
function start(){
 if(introTimer)clearTimeout(introTimer);
 role=$("role").value==="random"?(Math.random()<.5?"crew":"impostor"):$("role").value;
 level=$("level").value;done=0;tasks.forEach(t=>t.done=false);bodies=[];ended=false;playing=true;cool=0;sabotageCooldown=0;sabotageTimer=0;
 player={x:1160,y:300,color:"#25c7e8",name:"SEN",alive:true,subRole:null};
 bots=[];
 const n=Number($("count").value),imp=role==="crew"?Math.floor(Math.random()*n):-1;
 for(let i=0;i<n;i++){
  const b={x:rnd(1000,1320),y:rnd(220,430),tx:rnd(100,2400),ty:rnd(100,1700),color:colors[i%10],name:names[i%10],alive:true,impostor:i===imp,wait:rnd(1,4),chat:"",chatTime:0,chatTimer:rnd(2,6),subRole:null};
  bots.push(b);
 }
 if(modInstalled){
  const roles=(modManifest&&Array.isArray(modManifest.roles)&&modManifest.roles.length)?modManifest.roles:extraRoles;
  player.subRole=role==="impostor"?"Şekil Değiştirici":roles[Math.floor(Math.random()*roles.length)];
  bots.forEach(b=>b.subRole=b.impostor?"Şekil Değiştirici":roles[Math.floor(Math.random()*roles.length)]);
 }
 impTimer=level==="easy"?20:level==="hard"?9:13;
 $("menu").classList.add("hidden");$("game").classList.remove("hidden");$("result").classList.add("hidden");
 $("roleIntro").classList.remove("hidden","impostor","crew");
 $("roleIntro").classList.add(role==="impostor"?"impostor":"crew");
 $("roleIntroTitle").textContent=role==="impostor"?"IMPOSTOR":"CREWMATE";
 $("roleIntroDesc").textContent=(role==="impostor"?"Botları etkisiz hâle getir.":"Görevleri tamamla ve sahtekâra dikkat et.")+(player.subRole?"  Rolün: "+player.subRole+".":"");
 $("roleIntroSmall").textContent=role==="impostor"?"SAHTEKÂR OLARAK SEÇİLDİN":"MÜRETTEBAT OLARAK SEÇİLDİN";
 hud();toast(role==="crew"?"Görüş alanında kal. Görevleri tamamla!":"Kill ve sabotaj butonları sağ altta.");
 introTimer=setTimeout(()=>{$("roleIntro").classList.add("hidden");last=performance.now();requestAnimationFrame(loop)},2100);
}
function end(win,msg){
 if(ended)return;ended=true;playing=false;
 $("resultTitle").textContent=win?"KAZANDIN!":"MAĞLUP OLDUN";
 $("resultTitle").style.color=win?"#50dbea":"#ff7889";
 $("resultText").textContent=msg;$("result").classList.remove("hidden");
}
function nearTask(){
 let best=null,bd=112;
 for(const t of tasks)if(!t.done&&d(player,t)<bd){best=t;bd=d(player,t)}
 return best;
}
function nearBot(){
 let best=null,bd=105;
 for(const b of bots)if(b.alive&&d(player,b)<bd){best=b;bd=d(player,b)}
 return best;
}
function nearBody(){
 let best=null,bd=110;
 for(const b of bodies)if(d(player,b)<bd){best=b;bd=d(player,b)}
 return best;
}
function action(){
 if(!playing||!player.alive)return;
 if(role==="crew"){
  const t=nearTask();
  if(t){t.done=true;done++;hud();toast(t.n+" tamamlandı!");if(done===tasks.length)end(true,"Bütün görevleri bitirdin. Gemi kurtuldu!");}
  else{const body=nearBody();if(body){bodies.splice(bodies.indexOf(body),1);toast("Ceset rapor edildi. Mürettebat dikkatli olmalı!");}else toast("Görev paneline veya rapor edilecek cesede yaklaş.");}
 }else killAction();
}
function killAction(){
 if(!playing||role!=="impostor")return;
 if(cool>0){toast("KILL beklemesi: "+Math.ceil(cool)+" sn");return}
 const b=nearBot();
 if(!b){toast("Bir mürettebat üyesine yaklaş.");return}
 b.alive=false;bodies.push({x:b.x,y:b.y,c:b.color});cool=level==="easy"?8:level==="hard"?15:11;hud();toast(b.name+" etkisiz hâle getirildi.");
 if(bots.every(x=>!x.alive))end(true,"Gemideki bütün mürettebatı eledin!");
}
function sabotageAction(){
 if(!playing||role!=="impostor")return;
 if(sabotageCooldown>0){toast("Sabotaj beklemesi: "+Math.ceil(sabotageCooldown)+" sn");return}
 sabotageTimer=22;sabotageCooldown=38;toast("SABOTAJ! Görüş alanı daraldı.");
}
function update(dt){
 let x=0,y=0;
 if(keys.ArrowLeft||keys.a||keys.A||held.left)x--;
 if(keys.ArrowRight||keys.d||keys.D||held.right)x++;
 if(keys.ArrowUp||keys.w||keys.W||held.up)y--;
 if(keys.ArrowDown||keys.s||keys.S||held.down)y++;
 if(x||y){const l=Math.hypot(x,y);player.x+=x/l*265*dt;player.y+=y/l*265*dt;player.x=clamp(player.x,50,MAP_W-50);player.y=clamp(player.y,50,MAP_H-50)}
 const speed=level==="easy"?77:level==="hard"?122:96;
 const chatLines=["Şu görevimi bitireyim.","Elektrik tarafına gidiyorum.","Admin'e uğrayacağım.","Bir şey duydum, kontrol ediyorum.","O2 tarafını kontrol eder misiniz?","Kabloları halletmem gerekiyor.","Burada görev var mı?","Birazdan kafeteryaya dönerim."];
 bots.forEach(b=>{
  if(!b.alive)return;
  b.wait-=dt;b.chatTimer-=dt;if(b.chatTime>0)b.chatTime-=dt;
  if(b.chatTimer<=0){b.chat=chatLines[Math.floor(Math.random()*chatLines.length)];b.chatTime=2.8;b.chatTimer=rnd(5,9)}
  let vx=b.tx-b.x,vy=b.ty-b.y,l=Math.hypot(vx,vy);
  if(l<35||b.wait<=0){b.tx=rnd(80,MAP_W-80);b.ty=rnd(80,MAP_H-80);b.wait=rnd(2.2,5);vx=b.tx-b.x;vy=b.ty-b.y;l=Math.hypot(vx,vy)}
  if(l>1){b.x+=vx/l*speed*dt;b.y+=vy/l*speed*dt}
 });
 if(role==="crew"){
  const imp=bots.find(b=>b.alive&&b.impostor);
  if(imp){
   impTimer-=dt;
   if(impTimer<=0){
    let target=null,bd=Infinity;
    for(const b of bots)if(b.alive&&!b.impostor&&d(imp,b)<bd){target=b;bd=d(imp,b)}
    if(player.alive&&d(imp,player)<bd){target=player;bd=d(imp,player)}
    if(target&&bd<105){
     if(target===player){player.alive=false;bodies.push({x:player.x,y:player.y,c:player.color});end(false,"Sahtekâr seni yakaladı. Tekrar dene!")}
     else{target.alive=false;bodies.push({x:target.x,y:target.y,c:target.color});hud();toast("Bir botun cesedi bulundu!");if(!bots.some(b=>b.alive&&!b.impostor))end(false,"Sahtekâr mürettebatı eledi.")}
    }
    impTimer=level==="easy"?20:level==="hard"?9:13;
   }
  }
 }
 if(cool>0)cool=Math.max(0,cool-dt);
 if(sabotageCooldown>0)sabotageCooldown=Math.max(0,sabotageCooldown-dt);
 if(sabotageTimer>0){sabotageTimer=Math.max(0,sabotageTimer-dt);if(sabotageTimer===0)toast("Sabotaj etkisi sona erdi.")}
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").classList.remove("show")}
}
function rr(c,x,y,w,h,r,fill,stroke){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=8;c.stroke()}
}
function map(){
 ctx.fillStyle="#0b1727";ctx.fillRect(0,0,MAP_W,MAP_H);
 for(let x=0;x<MAP_W;x+=80)for(let y=0;y<MAP_H;y+=80){ctx.fillStyle=((x+y)/80)%2?"#14263a":"#112136";ctx.fillRect(x,y,76,76)}
 corridors.forEach(c=>rr(ctx,c.x,c.y,c.w,c.h,22,"#293e51","#526a80"));
 rooms.forEach((r,i)=>{
  rr(ctx,r.x,r.y,r.w,r.h,20,r.c,"#72869a");
  ctx.fillStyle="#d3e0ed";ctx.font="900 21px Arial";ctx.fillText(r.n,r.x+24,r.y+38);
  ctx.fillStyle="#ffffff0b";
  for(let k=0;k<3;k++)ctx.fillRect(r.x+22,r.y+70+k*65,r.w-44,30);
  ctx.fillStyle="#ffffff12";ctx.fillRect(r.x+r.w*.25,r.y+r.h*.55,r.w*.5,12);
 });
 tasks.forEach(t=>{
  if(t.done)return;
  ctx.beginPath();ctx.arc(t.x,t.y,27,0,Math.PI*2);ctx.fillStyle="#1bc7de30";ctx.fill();ctx.strokeStyle="#40e2ed";ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle="#e5fbff";ctx.font="bold 25px Arial";ctx.textAlign="center";ctx.fillText("!",t.x,t.y+9);ctx.textAlign="left";
 });
}
function crew(p,me){
 if(!p.alive)return;
 ctx.save();ctx.translate(p.x,p.y);
 ctx.fillStyle="#0008";ctx.beginPath();ctx.ellipse(0,28,27,10,0,0,Math.PI*2);ctx.fill();
 rr(ctx,-22,-29,44,57,18,p.color,"#071321");rr(ctx,-17,-45,34,25,12,p.color,"#071321");
 rr(ctx,-8,-39,30,15,7,"#b7eaff","#0b4269");
 ctx.fillStyle="#eff8ff";ctx.font="bold 14px Arial";ctx.textAlign="center";ctx.fillText(p.name,0,49);
 if(me){ctx.strokeStyle="#6af3ff";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-4,36,0,Math.PI*2);ctx.stroke()}
 if(p.chat&&p.chatTime>0&&!me){
  const msg=p.chat,w=Math.min(235,Math.max(110,ctx.measureText(msg).width+22));
  rr(ctx,-w/2,-94,w,32,9,"#edf7fff2","#52718b");ctx.fillStyle="#142338";ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.fillText(msg,0,-73,w-12);ctx.textAlign="left";
 }
 ctx.restore();
}
function drawBodies(){
 bodies.forEach(b=>{ctx.save();ctx.translate(b.x,b.y);ctx.rotate(-.12);rr(ctx,-26,-13,52,26,12,b.c,"#071321");rr(ctx,4,-9,20,12,6,"#b6edff","#0b4269");ctx.restore()});
}
function draw(){
 const camX=clamp(player.x-W/2,0,MAP_W-W),camY=clamp(player.y-H/2,0,MAP_H-H);
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
 ctx.save();ctx.translate(-camX,-camY);
 map();drawBodies();bots.forEach(b=>crew(b,false));crew(player,true);
 ctx.restore();
 const px=player.x-camX,py=player.y-camY,vision=sabotageTimer>0?118:290;
 fogCtx.setTransform(1,0,0,1,0,0);fogCtx.clearRect(0,0,W,H);
 fogCtx.globalCompositeOperation="source-over";fogCtx.fillStyle="rgba(1,6,16,.96)";fogCtx.fillRect(0,0,W,H);
 fogCtx.globalCompositeOperation="destination-out";
 const grad=fogCtx.createRadialGradient(px,py,0,px,py,vision);
 grad.addColorStop(0,"rgba(0,0,0,1)");grad.addColorStop(.72,"rgba(0,0,0,.9)");grad.addColorStop(1,"rgba(0,0,0,0)");
 fogCtx.fillStyle=grad;fogCtx.beginPath();fogCtx.arc(px,py,vision,0,Math.PI*2);fogCtx.fill();
 fogCtx.globalCompositeOperation="source-over";ctx.drawImage(fogCanvas,0,0);
}
function loop(now){
 if(!playing)return;const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);draw();if(playing)requestAnimationFrame(loop)
}
function showPanel(which){
 const mods=which==="mods";
 $("playPanel").classList.toggle("hidden",mods);$("modsPanel").classList.toggle("hidden",!mods);
 $("playTab").classList.toggle("active",!mods);$("modsTab").classList.toggle("active",mods);
}
async function parseModZip(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let offset=0;
 while(offset+30<bytes.length){
  if(view.getUint32(offset,true)!==0x04034b50){offset++;continue}
  const method=view.getUint16(offset+8,true),compressedSize=view.getUint32(offset+18,true);
  const nameLen=view.getUint16(offset+26,true),extraLen=view.getUint16(offset+28,true);
  const name=new TextDecoder().decode(bytes.slice(offset+30,offset+30+nameLen));
  const start=offset+30+nameLen+extraLen,end=start+compressedSize;
  if(end>bytes.length)break;
  if(name.toLowerCase().endsWith("manifest.json")){
   let raw=bytes.slice(start,end);
   if(method===8){
    if(typeof DecompressionStream==="undefined")throw new Error("Bu cihaz ZIP sıkıştırmasını açamıyor.");
    const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    raw=new Uint8Array(await new Response(stream).arrayBuffer());
   }else if(method!==0)throw new Error("Bu ZIP sıkıştırma türü desteklenmiyor.");
   return JSON.parse(new TextDecoder().decode(raw));
  }
  offset=end;
 }
 throw new Error("ZIP içinde manifest.json bulunamadı.");
}
$("playTab").addEventListener("click",()=>showPanel("play"));
$("modsTab").addEventListener("click",()=>showPanel("mods"));
$("installMod").addEventListener("click",async()=>{
 const file=$("modFile").files&&$("modFile").files[0];
 if(!file){$("modStatus").textContent="Önce mod ZIP dosyası seç.";return}
 try{
  const manifest=await parseModZip(file);
  if(manifest.id!=="among-us-gpt-all-roles")throw new Error("Bu mod Among Us GPT All Roles modu değil.");
  setModInstalled(true,manifest);$("modStatus").textContent="MOD VAR • "+(manifest.name||"All Roles")+" kuruldu.";
 }catch(e){$("modStatus").textContent="Mod kurulamadı: "+e.message}
});
async function checkDesktopModsAtStartup(){
 if(!window.amongMods||typeof window.amongMods.scan!=="function")return;
 if(!confirm("Modlar denetlensin mi?"))return;
 try{
  const files=await window.amongMods.scan();
  if(files.length){
   setModInstalled(true,{id:"among-us-gpt-all-roles",name:"All Roles",roles:extraRoles});
   $("modStatus").textContent="MOD VAR • "+files.join(", ");
   alert("Mod var. Mod kuruldu.");
  }else{
   setModInstalled(false);alert("Mod yok.");
  }
 }catch(e){$("modStatus").textContent="Mods klasörü okunamadı."}
}
$("start").addEventListener("click",start);
$("useBtn").addEventListener("click",action);
$("killBtn").addEventListener("click",killAction);
$("sabotageBtn").addEventListener("click",sabotageAction);
$("back").addEventListener("click",()=>{playing=false;$("game").classList.add("hidden");$("menu").classList.remove("hidden");showPanel("play")});
$("again").addEventListener("click",start);
$("home").addEventListener("click",()=>{$("result").classList.add("hidden");$("game").classList.add("hidden");$("menu").classList.remove("hidden");playing=false});
document.addEventListener("keydown",e=>{keys[e.key]=true;if(e.key===" "||e.key==="e"||e.key==="E"){e.preventDefault();action()}});
document.addEventListener("keyup",e=>keys[e.key]=false);
document.querySelectorAll("[data-key]").forEach(b=>{
 const k=b.dataset.key;b.addEventListener("pointerdown",e=>{e.preventDefault();held[k]=true});
 ["pointerup","pointerleave","pointercancel"].forEach(n=>b.addEventListener(n,()=>held[k]=false));
});
document.addEventListener("visibilitychange",()=>last=performance.now());
setModStatus(modInstalled?"MOD VAR • KURULDU":"Mod yok");
if(window.amongMods)setTimeout(checkDesktopModsAtStartup,700);
})();