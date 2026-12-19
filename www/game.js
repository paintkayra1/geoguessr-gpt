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
 const readManifest=raw=>JSON.parse(new TextDecoder().decode(raw));
 const inflate=async(method,raw)=>{
  if(method===0)return raw;
  if(method!==8)throw new Error("ZIP sıkıştırma türü desteklenmiyor ("+method+").");
  if(typeof DecompressionStream==="undefined")throw new Error("Bu Android sürümü ZIP açmayı desteklemiyor.");
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
 };
 // Manifest dosyası doğrudan seçilmişse de kabul et.
 if(file.name&&file.name.toLowerCase()==="manifest.json"){
  return readManifest(new Uint8Array(await file.arrayBuffer()));
 }
 const bytes=new Uint8Array(await file.arrayBuffer());
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const decodeName=(start,len)=>new TextDecoder().decode(bytes.slice(start,start+len)).replace(/\\/g,"/");
 // Önce ZIP merkez dizinini oku. Bu yöntem data-descriptor kullanan Android ZIP'lerinde de çalışır.
 for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65558);p--){
  if(view.getUint32(p,true)!==0x06054b50)continue;
  const count=view.getUint16(p+10,true),dirSize=view.getUint32(p+12,true),dirStart=view.getUint32(p+16,true);
  let q=dirStart;
  for(let i=0;i<count&&q+46<=bytes.length&&q<dirStart+dirSize;i++){
   if(view.getUint32(q,true)!==0x02014b50)break;
   const method=view.getUint16(q+10,true),compressed=view.getUint32(q+20,true);
   const nameLen=view.getUint16(q+28,true),extraLen=view.getUint16(q+30,true),commentLen=view.getUint16(q+32,true);
   const local=view.getUint32(q+42,true),name=decodeName(q+46,nameLen);
   if(name.toLowerCase().split("/").pop()==="manifest.json"){
    if(view.getUint32(local,true)!==0x04034b50)throw new Error("manifest.json ZIP kaydı bozuk.");
    const ln=view.getUint16(local+26,true),le=view.getUint16(local+28,true),start=local+30+ln+le;
    const raw=await inflate(method,bytes.slice(start,start+compressed));
    return readManifest(raw);
   }
   q+=46+nameLen+extraLen+commentLen;
  }
  break;
 }
 // Eski/standart ZIP'ler için yerel başlık taraması yedeği.
 let offset=0;
 while(offset+30<=bytes.length){
  if(view.getUint32(offset,true)!==0x04034b50){offset++;continue}
  const flags=view.getUint16(offset+6,true),method=view.getUint16(offset+8,true);
  const compressed=view.getUint32(offset+18,true),nameLen=view.getUint16(offset+26,true),extraLen=view.getUint16(offset+28,true);
  const name=decodeName(offset+30,nameLen),start=offset+30+nameLen+extraLen;
  if(!(flags&8)&&name.toLowerCase().split("/").pop()==="manifest.json"){
   return readManifest(await inflate(method,bytes.slice(start,start+compressed)));
  }
  if(flags&8)break;
  if(compressed===0){offset=start;continue}
  offset=start+compressed;
 }
 throw new Error("ZIP içinde manifest.json bulunamadı. Mod ZIP dosyasını seçtiğinden emin ol.");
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

/* PeerJS online multiplayer */
let netMode="offline",netHost=false,netStarted=false,netPeer=null,netHostConn=null,netConnections=new Map(),netPlayers=[],remotePlayers=[],localPeerId="",localOnlineName="",netTick=0,inputTick=0;
function netStatus(s){$("onlineStatus").textContent=s}
function netSend(c,m){try{if(c&&c.open)c.send(m)}catch(e){}}
function netBroadcast(m){netConnections.forEach(c=>netSend(c,m))}
function netName(){return ($("onlineName").value||"Oyuncu").trim().slice(0,14)||"Oyuncu"}
function netLobby(){
 $("lobbyBox").classList.remove("hidden");$("roomCodeText").textContent=netHost?localPeerId:$("joinCode").value;
 $("partyPlayers").innerHTML="";
 netPlayers.forEach(p=>{const el=document.createElement("div");el.className="partyPlayer";el.textContent=p.name+(p.host?" (Kurucu)":"");$("partyPlayers").appendChild(el)});
 $("startOnline").classList.toggle("hidden",!netHost);
}
function netClose(){
 try{netPeer&&netPeer.destroy()}catch(e){}
 netPeer=null;netHostConn=null;netConnections=new Map();netPlayers=[];remotePlayers=[];netMode="offline";netHost=false;netStarted=false;localPeerId="";
}
function netCreate(){
 if(typeof Peer==="undefined"){netStatus("PeerJS yüklenmedi; internet bağlantısını kontrol et.");return}
 netClose();netMode="hostLobby";netHost=true;localOnlineName=netName();netStatus("Parti oluşturuluyor...");
 const code=String(Math.floor(100000+Math.random()*900000));
 netPeer=new Peer(code,{debug:1});
 netPeer.on("open",id=>{localPeerId=id;netPlayers=[{id,name:localOnlineName,host:true}];$("roomCodeText").textContent=id;netStatus("Parti hazır. 6 haneli kodu arkadaşına gönder.");netLobby()});
 netPeer.on("connection",c=>{
  netConnections.set(c.peer,c);
  c.on("data",m=>netHostMessage(c,m));
  c.on("close",()=>{netConnections.delete(c.peer);netPlayers=netPlayers.filter(p=>p.id!==c.peer);if(!netStarted){netLobby();netBroadcast({type:"lobby",players:netPlayers})}});
 });
 netPeer.on("error",e=>netStatus("Bağlantı hatası: "+e.type+". Yeni parti oluşturmayı dene."));
}
function netJoin(){
 if(typeof Peer==="undefined"){netStatus("PeerJS yüklenmedi.");return}
 const code=($("joinCode").value||"").trim();if(!/^\d{6}$/.test(code)){netStatus("6 haneli parti kodunu yaz.");return}
 netClose();netMode="guestLobby";localOnlineName=netName();netStatus("Partiye bağlanılıyor...");
 netPeer=new Peer(undefined,{debug:1});
 netPeer.on("open",id=>{localPeerId=id;netHostConn=netPeer.connect(code,{reliable:true});netHostConn.on("open",()=>netSend(netHostConn,{type:"join",name:localOnlineName}));netHostConn.on("data",netGuestMessage);netHostConn.on("close",()=>{if(netStarted)end(false,"Kurucu bağlantıyı kesti.");else netStatus("Parti bağlantısı kesildi.")})});
 netPeer.on("error",e=>netStatus(e.type==="peer-unavailable"?"Bu kodda parti bulunamadı.":"Bağlantı hatası: "+e.type));
}
function netHostMessage(c,m){
 if(!m)return;const id=c.peer;
 if(m.type==="join"&&!netStarted){if(!netPlayers.some(p=>p.id===id))netPlayers.push({id,name:String(m.name||"Oyuncu").slice(0,14)});netLobby();netBroadcast({type:"lobby",players:netPlayers})}
 if(m.type==="chat"){const p=netPlayers.find(p=>p.id===id);if(p){netBroadcast({type:"chat",name:p.name,text:String(m.text||"").slice(0,100)})}}
 if(netStarted&&m.type==="move"){const p=remotePlayers.find(p=>p.id===id);if(p)p.input={x:clamp(+m.x||0,-1,1),y:clamp(+m.y||0,-1,1)}}
 if(netStarted&&m.type==="interact")netInteract(id);
 if(netStarted&&m.type==="kill")netKill(id);
 if(netStarted&&m.type==="sabotage")netSabotage(id);
}
function netGuestMessage(m){
 if(!m)return;
 if(m.type==="lobby"){netPlayers=m.players||[];netLobby();netStatus("Partiye bağlandın. Kurucunun başlatmasını bekle.")}
 if(m.type==="chat")netChatLine(m.name,m.text);
 if(m.type==="start")netInit(m.state,localPeerId);
 if(m.type==="state")netApply(m.state);
 if(m.type==="end"&&playing)end(!!m.win,m.text||"Maç bitti.");
}
function netChatLine(name,textValue){const p=document.createElement("p");p.textContent=name+": "+textValue;$("partyChat").appendChild(p);$("partyChat").scrollTop=$("partyChat").scrollHeight}
function netChat(){
 const textValue=$("partyChatInput").value.trim();if(!textValue)return;$("partyChatInput").value="";
 if(netHost){netBroadcast({type:"chat",name:localOnlineName,text:textValue});netChatLine(localOnlineName,textValue)}
 else netSend(netHostConn,{type:"chat",text:textValue});
}
function netStateNew(){
 const ps=netPlayers.map((p,i)=>({id:p.id,name:p.name,x:1160+(i%3)*52,y:300+Math.floor(i/3)*52,color:colors[i%colors.length],alive:true,impostor:false,input:{x:0,y:0}}));
 ps[Math.floor(Math.random()*ps.length)].impostor=true;
 const bs=[];for(let i=0;i<Number($("count").value);i++)bs.push({x:rnd(950,1380),y:rnd(200,500),tx:rnd(100,2450),ty:rnd(100,1750),color:colors[(i+ps.length)%colors.length],name:names[i%names.length],alive:true,impostor:false,wait:rnd(1,4),chat:"",chatTime:0,chatTimer:rnd(2,6)});
 return {players:ps,bots:bs,tasks:tasks.map(t=>({...t,done:false})),bodies:[],done:0,level:$("level").value,sabotageTimer:0,sabotageCooldown:0,cool:0};
}
function netInit(s,id){
 netMode=netHost?"host":"guest";netStarted=true;playing=true;ended=false;level=s.level||"normal";
 const me=s.players.find(p=>p.id===id);if(!me)return;
 player={...me};role=player.impostor?"impostor":"crew";remotePlayers=s.players.filter(p=>p.id!==id).map(p=>({...p,input:{x:0,y:0}}));
 bots=s.bots.map(b=>({...b}));bodies=s.bodies.map(b=>({...b}));s.tasks.forEach((t,i)=>{tasks[i].done=!!t.done});
 done=s.done||0;sabotageTimer=s.sabotageTimer||0;sabotageCooldown=s.sabotageCooldown||0;cool=s.cool||0;
 $("menu").classList.add("hidden");$("game").classList.remove("hidden");$("result").classList.add("hidden");
 $("roleIntro").classList.remove("hidden","impostor","crew");$("roleIntro").classList.add(role==="impostor"?"impostor":"crew");
 $("roleIntroTitle").textContent=role==="impostor"?"IMPOSTOR":"CREWMATE";
 $("roleIntroSmall").textContent=role==="impostor"?"SAHTEKÂR OLARAK SEÇİLDİN":"MÜRETTEBAT OLARAK SEÇİLDİN";
 $("roleIntroDesc").textContent=role==="impostor"?"Arkadaşlarını etkisiz hâle getir.":"Görevleri tamamla ve sahtekâra dikkat et.";
 hud();if(introTimer)clearTimeout(introTimer);introTimer=setTimeout(()=>{$("roleIntro").classList.add("hidden");last=performance.now();requestAnimationFrame(loop)},2100);
}
function netStartGame(){
 if(!netHost||netStarted)return;const s=netStateNew();netInit(s,localPeerId);netBroadcast({type:"start",state:s});
}
function netSnapshot(){return {players:[player,...remotePlayers].map(p=>({id:p.id,name:p.name,x:p.x,y:p.y,color:p.color,alive:p.alive,impostor:p.impostor})),bots:bots.map(b=>({...b})),tasks:tasks.map(t=>({...t})),bodies:bodies.map(b=>({...b})),done,level,sabotageTimer,sabotageCooldown,cool}}
function netApply(s){
 if(!s||netHost)return;const me=s.players.find(p=>p.id===localPeerId);if(me){Object.assign(player,me);role=player.impostor?"impostor":"crew"}
 remotePlayers=s.players.filter(p=>p.id!==localPeerId).map(p=>({...p,input:{x:0,y:0}}));bots=s.bots.map(b=>({...b}));bodies=s.bodies.map(b=>({...b}));
 s.tasks.forEach((t,i)=>tasks[i].done=!!t.done);done=s.done;sabotageTimer=s.sabotageTimer;sabotageCooldown=s.sabotageCooldown;cool=s.cool;hud();
}
function netActor(id){return id===localPeerId?player:remotePlayers.find(p=>p.id===id)}
function netInteract(id){
 const a=netActor(id);if(!a||!a.alive)return;
 if(a.impostor){netKill(id);return}
 let t=null,dist=112;for(const q of tasks)if(!q.done&&d(a,q)<dist){t=q;dist=d(a,q)}
 if(t){t.done=true;done++;hud();if(done===tasks.length)end(true,"Bütün görevler tamamlandı!") }
 else{let body=null,bd=110;for(const b of bodies)if(d(a,b)<bd){body=b;bd=d(a,b)}if(body)bodies.splice(bodies.indexOf(body),1)}
}
function netKill(id){
 const a=netActor(id);if(!a||!a.alive||!a.impostor||cool>0)return;
 let target=null,dist=105;for(const b of bots)if(b.alive&&d(a,b)<dist){target=b;dist=d(a,b)}
 for(const p of [player,...remotePlayers])if(p.id!==id&&p.alive&&d(a,p)<dist){target=p;dist=d(a,p)}
 if(target){target.alive=false;bodies.push({x:target.x,y:target.y,c:target.color});cool=level==="easy"?8:level==="hard"?15:11;hud();const crewLeft=[player,...remotePlayers,...bots].some(p=>p.alive&&!p.impostor);if(!crewLeft)end(true,"Sahtekâr bütün mürettebatı eledi!")}
}
function netSabotage(id){const a=netActor(id);if(a&&a.alive&&a.impostor&&sabotageCooldown<=0){sabotageTimer=22;sabotageCooldown=38}}
function update(dt){
 if(netMode==="guest"&&netStarted){
  let x=0,y=0;if(keys.ArrowLeft||keys.a||keys.A||held.left)x--;if(keys.ArrowRight||keys.d||keys.D||held.right)x++;
  if(keys.ArrowUp||keys.w||keys.W||held.up)y--;if(keys.ArrowDown||keys.s||keys.S||held.down)y++;
  const l=Math.hypot(x,y);if(l){x/=l;y/=l}if(performance.now()-inputTick>75){netSend(netHostConn,{type:"move",x,y});inputTick=performance.now()}return;
 }
 let x=0,y=0;if(keys.ArrowLeft||keys.a||keys.A||held.left)x--;if(keys.ArrowRight||keys.d||keys.D||held.right)x++;
 if(keys.ArrowUp||keys.w||keys.W||held.up)y--;if(keys.ArrowDown||keys.s||keys.S||held.down)y++;
 if(x||y){const l=Math.hypot(x,y);player.x=clamp(player.x+x/l*265*dt,50,MAP_W-50);player.y=clamp(player.y+y/l*265*dt,50,MAP_H-50)}
 if(netHost&&netStarted)remotePlayers.forEach(p=>{const v=p.input||{x:0,y:0},l=Math.hypot(v.x,v.y);if(l){p.x=clamp(p.x+v.x/l*265*dt,50,MAP_W-50);p.y=clamp(p.y+v.y/l*265*dt,50,MAP_H-50)}});
 const speed=level==="easy"?77:level==="hard"?122:96;
 if(netMode==="offline"||netHost){
  const lines=["Şu görevimi bitireyim.","Elektrik tarafına gidiyorum.","Admin'e uğrayacağım.","Bir şey duydum, kontrol ediyorum.","O2 tarafını kontrol eder misiniz?","Kabloları halletmem gerekiyor.","Burada görev var mı?","Birazdan kafeteryaya dönerim."];
  bots.forEach(b=>{if(!b.alive)return;b.wait-=dt;b.chatTimer-=dt;if(b.chatTime>0)b.chatTime-=dt;if(b.chatTimer<=0){b.chat=lines[Math.floor(Math.random()*lines.length)];b.chatTime=2.8;b.chatTimer=rnd(5,9)}let vx=b.tx-b.x,vy=b.ty-b.y,l=Math.hypot(vx,vy);if(l<35||b.wait<=0){b.tx=rnd(80,MAP_W-80);b.ty=rnd(80,MAP_H-80);b.wait=rnd(2.2,5);vx=b.tx-b.x;vy=b.ty-b.y;l=Math.hypot(vx,vy)}if(l>1){b.x+=vx/l*speed*dt;b.y+=vy/l*speed*dt}});
 }
 if(netMode==="offline"&&role==="crew"){const imp=bots.find(b=>b.alive&&b.impostor);if(imp){impTimer-=dt;if(impTimer<=0){let target=null,bd=Infinity;for(const b of bots)if(b.alive&&!b.impostor&&d(imp,b)<bd){target=b;bd=d(imp,b)}if(player.alive&&d(imp,player)<bd){target=player;bd=d(imp,player)}if(target&&bd<105){if(target===player){player.alive=false;end(false,"Sahtekâr seni yakaladı.")}else{target.alive=false;bodies.push({x:target.x,y:target.y,c:target.color})}}impTimer=level==="easy"?20:level==="hard"?9:13}}}
 if(cool>0)cool=Math.max(0,cool-dt);if(sabotageCooldown>0)sabotageCooldown=Math.max(0,sabotageCooldown-dt);if(sabotageTimer>0)sabotageTimer=Math.max(0,sabotageTimer-dt);
 if(netHost&&netStarted&&performance.now()-netTick>100){netBroadcast({type:"state",state:netSnapshot()});netTick=performance.now()}
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").classList.remove("show")}
}
function draw(){
 const cx=clamp(player.x-W/2,0,MAP_W-W),cy=clamp(player.y-H/2,0,MAP_H-H);ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(-cx,-cy);
 map();drawBodies();bots.forEach(b=>crew(b,false));remotePlayers.forEach(p=>crew(p,false));crew(player,true);ctx.restore();
 const px=player.x-cx,py=player.y-cy,vision=sabotageTimer>0?118:290;fogCtx.setTransform(1,0,0,1,0,0);fogCtx.clearRect(0,0,W,H);fogCtx.globalCompositeOperation="source-over";fogCtx.fillStyle="rgba(1,6,16,.96)";fogCtx.fillRect(0,0,W,H);fogCtx.globalCompositeOperation="destination-out";
 const g=fogCtx.createRadialGradient(px,py,0,px,py,vision);g.addColorStop(0,"rgba(0,0,0,1)");g.addColorStop(.72,"rgba(0,0,0,.9)");g.addColorStop(1,"rgba(0,0,0,0)");fogCtx.fillStyle=g;fogCtx.beginPath();fogCtx.arc(px,py,vision,0,Math.PI*2);fogCtx.fill();fogCtx.globalCompositeOperation="source-over";ctx.drawImage(fogCanvas,0,0);
}
function start(){
 netClose();role=$("role").value==="random"?(Math.random()<.5?"crew":"impostor"):$("role").value;level=$("level").value;done=0;tasks.forEach(t=>t.done=false);bodies=[];ended=false;playing=true;cool=0;sabotageCooldown=0;sabotageTimer=0;remotePlayers=[];
 player={x:1160,y:300,color:"#25c7e8",name:"SEN",alive:true,subRole:null};bots=[];
 const n=Number($("count").value),imp=role==="crew"?Math.floor(Math.random()*n):-1;for(let i=0;i<n;i++)bots.push({x:rnd(1000,1320),y:rnd(220,430),tx:rnd(100,2400),ty:rnd(100,1700),color:colors[i%10],name:names[i%10],alive:true,impostor:i===imp,wait:rnd(1,4),chat:"",chatTime:0,chatTimer:rnd(2,6),subRole:null});
 if(modInstalled){const rs=modManifest&&modManifest.roles||extraRoles;player.subRole=role==="impostor"?"Şekil Değiştirici":rs[Math.floor(Math.random()*rs.length)];bots.forEach(b=>b.subRole=b.impostor?"Şekil Değiştirici":rs[Math.floor(Math.random()*rs.length)])}
 impTimer=level==="easy"?20:level==="hard"?9:13;$("menu").classList.add("hidden");$("game").classList.remove("hidden");$("result").classList.add("hidden");$("roleIntro").classList.remove("hidden","impostor","crew");$("roleIntro").classList.add(role==="impostor"?"impostor":"crew");$("roleIntroTitle").textContent=role==="impostor"?"IMPOSTOR":"CREWMATE";$("roleIntroDesc").textContent=role==="impostor"?"Botları etkisiz hâle getir.":"Görevleri tamamla ve sahtekâra dikkat et."; $("roleIntroSmall").textContent=role==="impostor"?"SAHTEKÂR OLARAK SEÇİLDİN":"MÜRETTEBAT OLARAK SEÇİLDİN";hud();if(introTimer)clearTimeout(introTimer);introTimer=setTimeout(()=>{$("roleIntro").classList.add("hidden");last=performance.now();requestAnimationFrame(loop)},2100);
}
function end(win,msg){if(ended)return;ended=true;playing=false;if(netHost&&netStarted)netBroadcast({type:"end",win,text:msg});$("resultTitle").textContent=win?"KAZANDIN!":"MAĞLUP OLDUN";$("resultTitle").style.color=win?"#50dbea":"#ff7889";$("resultText").textContent=msg;$("result").classList.remove("hidden")}
function action(){if(!playing||!player.alive)return;if(netMode==="guest"){netSend(netHostConn,{type:"interact"});return}if(netHost){netInteract(localPeerId);return}if(role==="crew"){const t=nearTask();if(t){t.done=true;done++;hud();toast(t.n+" tamamlandı!");if(done===tasks.length)end(true,"Bütün görevleri bitirdin.")}else{const b=nearBody();if(b){bodies.splice(bodies.indexOf(b),1);toast("Ceset rapor edildi.")}}}else killAction()}
function killAction(){if(!playing||role!=="impostor")return;if(netMode==="guest"){netSend(netHostConn,{type:"kill"});return}if(netHost){netKill(localPeerId);return}if(cool>0){toast("KILL beklemesi: "+Math.ceil(cool)+" sn");return}const b=nearBot();if(!b){toast("Bir mürettebat üyesine yaklaş.");return}b.alive=false;bodies.push({x:b.x,y:b.y,c:b.color});cool=level==="easy"?8:level==="hard"?15:11;hud();if(bots.every(x=>!x.alive))end(true,"Bütün botları eledin!")}
function sabotageAction(){if(!playing||role!=="impostor")return;if(netMode==="guest"){netSend(netHostConn,{type:"sabotage"});return}if(netHost){netSabotage(localPeerId);return}if(sabotageCooldown>0){toast("Sabotaj beklemesi: "+Math.ceil(sabotageCooldown)+" sn");return}sabotageTimer=22;sabotageCooldown=38;toast("SABOTAJ! Görüş alanı daraldı.")}
$("createParty").addEventListener("click",netCreate);$("joinParty").addEventListener("click",netJoin);$("startOnline").addEventListener("click",netStartGame);
$("copyCode").addEventListener("click",()=>{const c=$("roomCodeText").textContent;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(c).then(()=>netStatus("Parti kodu kopyalandı."));else netStatus("Parti kodu: "+c)});
$("partyChatSend").addEventListener("click",netChat);$("partyChatInput").addEventListener("keydown",e=>{if(e.key==="Enter")netChat()});
$("back").addEventListener("click",()=>{if(netStarted){netBroadcast({type:"end",win:false,text:"Kurucu oyundan ayrıldı."});netClose()}});
$("home").addEventListener("click",()=>{if(netStarted)netClose()});

})();