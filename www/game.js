(function(){
"use strict";
const $=id=>document.getElementById(id),canvas=$("board"),ctx=canvas.getContext("2d"),W=1200,H=760;
const names=["Mavi","Pembe","Sarı","Yeşil","Turuncu","Mor","Beyaz","Kırmızı","Siyah","Camgöbeği"],colors=["#28a9df","#ed6b9d","#e7c84a","#55c889","#e78a43","#9b80db","#dce6ee","#e85d5d","#67778c","#45cbd0"];
const tasks=[{x:220,y:175,n:"KABLO PANELİ"},{x:590,y:175,n:"VERİ YÜKLE"},{x:980,y:175,n:"ELEKTRİK"},{x:220,y:585,n:"O2 FİLTRESİ"},{x:590,y:585,n:"REAKTÖR"}];
const rnd=(a,b)=>a+Math.random()*(b-a),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let player,bots=[],bodies=[],role="crew",level="normal",done=0,playing=false,ended=false,last=0,keys={},held={},cool=0,impTimer=13,toastTimer=0;
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");toastTimer=2.2}
function hud(){$("stat").textContent=role==="crew"?"Görevler: "+done+"/5":"Etkisiz: "+bots.filter(b=>!b.alive).length+"/"+bots.length;$("action").textContent=role==="crew"?"KULLAN":"İŞLEM"}
function start(){
 role=$("role").value==="random"?(Math.random()<.5?"crew":"impostor"):$("role").value;level=$("level").value;done=0;tasks.forEach(t=>t.done=false);bodies=[];ended=false;playing=true;cool=0;
 player={x:590,y:370,color:"#25c7e8",name:"SEN",alive:true};bots=[];
 const n=Number($("count").value),imp=role==="crew"?Math.floor(Math.random()*n):-1;
 for(let i=0;i<n;i++)bots.push({x:rnd(420,780),y:rnd(300,440),tx:rnd(100,1100),ty:rnd(90,670),color:colors[i%10],name:names[i%10],alive:true,impostor:i===imp,wait:rnd(1,4)});
 impTimer=level==="easy"?20:level==="hard"?9:13;
 $("menu").classList.add("hidden");$("game").classList.remove("hidden");$("result").classList.add("hidden");$("roleText").textContent=role==="crew"?"MÜRETTEBAT":"SAHTEKÂR";hud();toast(role==="crew"?"Görevleri tamamla, sahtekâra dikkat et!":"Botları etkisiz hâle getir!");last=performance.now();requestAnimationFrame(loop);
}
function end(win,msg){if(ended)return;ended=true;playing=false;$("resultTitle").textContent=win?"KAZANDIN!":"MAĞLUP OLDUN";$("resultTitle").style.color=win?"#50dbea":"#ff7889";$("resultText").textContent=msg;$("result").classList.remove("hidden")}
function nearTask(){let best=null,bd=76;for(const t of tasks)if(!t.done&&d(player,t)<bd){best=t;bd=d(player,t)}return best}
function nearBot(){let best=null,bd=84;for(const b of bots)if(b.alive&&d(player,b)<bd){best=b;bd=d(player,b)}return best}
function action(){
 if(!playing||!player.alive)return;
 if(role==="crew"){const t=nearTask();if(t){t.done=true;done++;hud();toast(t.n+" tamamlandı!");if(done===5)end(true,"Bütün görevleri bitirdin. Gemi kurtuldu!")}else toast("Görev paneline yaklaşmalısın.");}
 else{const b=nearBot();if(b){b.alive=false;bodies.push({x:b.x,y:b.y,c:b.color});cool=level==="easy"?8:level==="hard"?15:11;hud();toast(b.name+" etkisiz hâle getirildi.");if(bots.every(x=>!x.alive))end(true,"Gemideki bütün mürettebatı eledin!")}else if(cool>0)toast("Bekleme: "+Math.ceil(cool)+" sn");else toast("Bir mürettebat üyesine yaklaş.")}
}
function update(dt){
 let x=0,y=0;if(keys.ArrowLeft||keys.a||held.left)x--;if(keys.ArrowRight||keys.d||held.right)x++;if(keys.ArrowUp||keys.w||held.up)y--;if(keys.ArrowDown||keys.s||held.down)y++;
 if(x||y){const l=Math.hypot(x,y);player.x+=x/l*230*dt;player.y+=y/l*230*dt;player.x=Math.max(60,Math.min(1140,player.x));player.y=Math.max(60,Math.min(700,player.y))}
 const speed=level==="easy"?70:level==="hard"?116:91;
 bots.forEach(b=>{if(!b.alive)return;b.wait-=dt;let vx=b.tx-b.x,vy=b.ty-b.y,l=Math.hypot(vx,vy);if(l<25||b.wait<=0){b.tx=rnd(90,1110);b.ty=rnd(90,680);b.wait=rnd(2,5);vx=b.tx-b.x;vy=b.ty-b.y;l=Math.hypot(vx,vy)}if(l>1){b.x+=vx/l*speed*dt;b.y+=vy/l*speed*dt}});
 if(role==="crew"){const imp=bots.find(b=>b.alive&&b.impostor);if(imp){impTimer-=dt;if(impTimer<=0){let target=null,bd=Infinity;for(const b of bots)if(b.alive&&!b.impostor&&d(imp,b)<bd){target=b;bd=d(imp,b)}if(player.alive&&d(imp,player)<bd){target=player;bd=d(imp,player)}if(target&&bd<100){if(target===player){player.alive=false;bodies.push({x:player.x,y:player.y,c:player.color});end(false,"Sahtekâr seni yakaladı. Tekrar dene!")}else{target.alive=false;bodies.push({x:target.x,y:target.y,c:target.color});hud();toast("Bir botun cesedi bulundu!");if(!bots.some(b=>b.alive&&!b.impostor))end(false,"Sahtekâr mürettebatı eledi.")}}impTimer=level==="easy"?20:level==="hard"?9:13}}}
 if(cool>0)cool=Math.max(0,cool-dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").classList.remove("show")}
}
function rr(x,y,w,h,r,c,s){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();if(s){ctx.strokeStyle=s;ctx.lineWidth=5;ctx.stroke()}}
function map(){
 ctx.fillStyle="#0d1827";ctx.fillRect(0,0,W,H);for(let x=0;x<W;x+=42)for(let y=0;y<H;y+=42){ctx.fillStyle=((x+y)/42)%2?"#17283c":"#142337";ctx.fillRect(x,y,40,40)}
 rr(38,310,1124,140,18,"#263d50","#59758d");rr(390,38,420,684,18,"#223a50","#59758d");
 const rooms=[["KAFETERYA",60,60,340,245,"#1e3b52"],["YÖNETİM",430,60,340,245,"#263954"],["ELEKTRİK",800,60,340,245,"#34344b"],["MEDBAY",60,455,340,245,"#254452"],["GÜVENLİK",430,455,340,245,"#293c55"],["REAKTÖR",800,455,340,245,"#453447"]];
 rooms.forEach(r=>{rr(r[1],r[2],r[3],r[4],16,r[5],"#627b91");ctx.fillStyle="#c1d3e4";ctx.font="bold 18px Arial";ctx.fillText(r[0],r[1]+20,r[2]+34);ctx.fillStyle="#ffffff0c";for(let i=0;i<3;i++)ctx.fillRect(r[1]+22,r[2]+62+i*50,r[3]-44,28)});
 tasks.forEach(t=>{if(t.done)return;ctx.beginPath();ctx.arc(t.x,t.y,22,0,7);ctx.fillStyle="#1bc7de30";ctx.fill();ctx.strokeStyle="#40e2ed";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="#e5fbff";ctx.font="bold 23px Arial";ctx.textAlign="center";ctx.fillText("!",t.x,t.y+8);ctx.textAlign="left"});
}
function crew(p,me){
 if(!p.alive)return;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle="#0006";ctx.beginPath();ctx.ellipse(0,24,25,9,0,0,7);ctx.fill();rr(-20,-28,40,52,16,p.color,"#071321");rr(-15,-42,32,24,12,p.color,"#071321");rr(-8,-36,27,13,7,"#b7eaff","#0b4269");ctx.fillStyle="#eff8ff";ctx.font="bold 13px Arial";ctx.textAlign="center";ctx.fillText(p.name,0,43);if(me){ctx.strokeStyle="#6af3ff";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-5,31,0,7);ctx.stroke()}if(p.impostor&&!me){ctx.fillStyle="#ff697d";ctx.fillText("★",0,-49)}ctx.restore();
}
function draw(){
 map();bodies.forEach(b=>{ctx.save();ctx.translate(b.x,b.y);rr(-22,-11,44,22,9,b.c,"#071321");ctx.fillStyle="#b6edff";ctx.fillRect(3,-7,15,8);ctx.restore()});bots.forEach(b=>crew(b,false));crew(player,true);
 const target=role==="crew"?nearTask():nearBot();if(target){ctx.strokeStyle="#fff";ctx.setLineDash([6,5]);ctx.lineWidth=3;ctx.beginPath();ctx.arc(target.x,target.y,48,0,7);ctx.stroke();ctx.setLineDash([])}
 ctx.fillStyle="#b1c7df";ctx.font="bold 15px Arial";ctx.fillText(role==="crew"?"GÖREV: "+done+"/5":"KALAN BOT: "+bots.filter(b=>b.alive).length,75,735);if(role==="impostor"&&cool>0)ctx.fillText("BEKLEME "+Math.ceil(cool)+" sn",970,735)
}
function loop(now){if(!playing)return;const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);draw();if(playing)requestAnimationFrame(loop)}
$("start").addEventListener("click",start);$("action").addEventListener("click",action);$("back").addEventListener("click",()=>{playing=false;$("game").classList.add("hidden");$("menu").classList.remove("hidden")});$("again").addEventListener("click",start);$("home").addEventListener("click",()=>{$("result").classList.add("hidden");$("game").classList.add("hidden");$("menu").classList.remove("hidden");playing=false});
document.addEventListener("keydown",e=>{keys[e.key]=true;if(e.key===" "||e.key==="e"||e.key==="E"){e.preventDefault();action()}});document.addEventListener("keyup",e=>keys[e.key]=false);
document.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;b.addEventListener("pointerdown",e=>{e.preventDefault();held[k]=true});["pointerup","pointerleave","pointercancel"].forEach(n=>b.addEventListener(n,()=>held[k]=false))});
document.addEventListener("visibilitychange",()=>last=performance.now());
})();