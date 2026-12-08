import './style.css';

type GuestState = 'arriving' | 'waiting' | 'ordered' | 'ready' | 'eating' | 'leaving';
type Guest = { id:number; x:number; y:number; fromX:number; state:GuestState; slot:number; order:string; kind:number; progress:number; bubble:string; served?:boolean };
type Save = { coins:number; gems:number; energy:number; level:number; xp:number; served:number; tables:number };
const SAVE_KEY='cafe-world-save-v1';
const defaults:Save={coins:80,gems:10,energy:30,level:1,xp:20,served:0,tables:3};
let save:Save=loadSave();
function loadSave():Save{try{return {...defaults,...JSON.parse(localStorage.getItem(SAVE_KEY)||'{}')};}catch{return {...defaults};}}
const canvas=document.querySelector<HTMLCanvasElement>('#gameCanvas')!;
const ctx=canvas.getContext('2d')!;
const W=1440,H=900;
const guests:Guest[]=[];
const slots=[{x:350,y:675},{x:1090,y:650},{x:720,y:775},{x:510,y:585},{x:930,y:585},{x:530,y:780}];
let nextGuest=0, machineBusy=false, paused=false, lastSpawn=0, lastTime=0, toastTimer=0, toastText='', walkPhase=0, moving=false, playerX=720,playerY=640,targetX=720,targetY=640;
let background:HTMLImageElement|null=null;
const characterImages:HTMLImageElement[]=[];
const orders=['Latte','Espresso','Cappuccino','Mocha'];
const colors=['#b84c39','#d8a15b','#344b5b','#bd6a78'];
const money=(n:number)=>Math.floor(n).toLocaleString('tr-TR');
function image(url:string):HTMLImageElement{const img=new Image();img.src=url;return img;}
background=image('/assets/environment/cafe-room.svg');
['guest-1.svg','guest-2.svg','guest-3.svg','guest-4.svg'].forEach(n=>characterImages.push(image('/assets/characters/'+n)));
const baristaImage=image('/assets/characters/barista.svg');

function roundRect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string,lw=1){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke();}}
function ellipse(x:number,y:number,rx:number,ry:number,color:string){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function line(x1:number,y1:number,x2:number,y2:number,color:string,width=2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function text(t:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='center',font='700'){ctx.font=font+' '+size+'px "DM Sans",sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y);}
function drawShadow(x:number,y:number,w:number,h:number){ellipse(x,y,w,h,'rgba(35,19,10,.20)');}
function drawPlant(x:number,y:number,s=1){
  drawShadow(x,y+14*s,28*s,7*s);
  ctx.fillStyle='#ad7543';ctx.beginPath();ctx.moveTo(x-18*s,y-4*s);ctx.lineTo(x+18*s,y-4*s);ctx.lineTo(x+13*s,y+26*s);ctx.quadraticCurveTo(x,y+34*s,x-13*s,y+26*s);ctx.closePath();ctx.fill();
  for(let i=0;i<7;i++){const a=-Math.PI/2+i*Math.PI*2/7;const ex=x+Math.cos(a)*30*s,ey=y-18*s+Math.sin(a)*30*s;line(x,y-8*s,ex,ey,'#356d3b',4*s);ellipse(ex,ey,9*s,14*s,'#43884c');}
  ellipse(x,y-17*s,12*s,12*s,'#65a753');
}
function drawMachine(x:number,y:number){
  drawShadow(x,y+86,111,11);
  const metal=ctx.createLinearGradient(x,y-50,x,y+75);metal.addColorStop(0,'#f5f1e7');metal.addColorStop(.32,'#7f8e91');metal.addColorStop(.58,'#e7e8df');metal.addColorStop(1,'#28363d');
  roundRect(ctx,x-108,y-45,216,115,15,metal,'#26343a',5);
  roundRect(ctx,x-99,y-36,198,32,7,'#273b42','#1c272a',3);
  for(let i=0;i<5;i++){ellipse(x-73+i*36,y-20,6,6,i===2?'#f6cf70':'#e6e8df');}
  roundRect(ctx,x-82,y+4,164,39,6,'#b5c0ba','#415056',3);
  line(x-59,y+45,x-59,y+71,'#d9dedc',8);line(x+59,y+45,x+59,y+71,'#d9dedc',8);
  roundRect(ctx,x-94,y+65,188,14,4,'#263238');
  for(let i=0;i<4;i++){roundRect(ctx,x-84+i*48,y-73,34,31,5,'#eee6d6','#9d9c8e',2);ellipse(x-67+i*48,y-73,16,4,'#bd9361');}
}
function drawGrinder(x:number,y:number){
  drawShadow(x,y+91,42,8);roundRect(ctx,x-28,y-65,56,68,10,'rgba(193,220,214,.75)','#26343a',5);
  roundRect(ctx,x-22,y-16,44,20,3,'#59371f');ellipse(x,y+24,30,28,'#687b7e');ellipse(x,y+24,15,15,'#25343a');ellipse(x,y+24,6,6,'#e4a54f');
  roundRect(ctx,x-33,y+49,66,37,8,'#4d5d62','#26343a',4);roundRect(ctx,x-23,y-73,46,12,4,'#222d32');
}
function drawPastry(x:number,y:number){
  drawShadow(x,y+75,126,10);
  roundRect(ctx,x-116,y-80,232,152,12,'rgba(190,224,222,.24)','#53676c',8);
  line(x-111,y-5,x+111,y-5,'#d6e5df',5);line(x-111,y+40,x+111,y+40,'#d6e5df',5);
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
    const px=x-80+col*54,py=y-42+row*47;
    ellipse(px,py+10,21,7,'#e9c78b');roundRect(ctx,px-18,py-1,36,13,6,row?'#a94b3b':'#dc9a47','#8a4b28',2);
    ellipse(px,py-2,17,8,row?'#f5dbab':'#f5e8d5');ellipse(px+3,py-5,4,4,'#ca5747');
  }
  roundRect(ctx,x-130,y+72,260,22,8,'#5c3b26','#d0a36c',4);
}
function drawTable(x:number,y:number,chairs=2,featured=false){
  drawShadow(x,y+69,112,17);
  const chair=(cx:number,cy:number,flip=1)=>{ctx.save();ctx.translate(cx,cy);ctx.scale(flip,1);roundRect(ctx,-27,-38,54,58,17,'#267c7d','#174c50',5);roundRect(ctx,-20,-30,40,37,12,'#3d9c96');roundRect(ctx,-25,12,50,19,8,'#1e6264');line(ctx,-18,27,-22,53,'#5a361f',5);line(ctx,18,27,22,53,'#5a361f',5);ctx.restore();};
  if(chairs>=2){chair(x-90,y+8,1);chair(x+90,y+8,-1);}if(chairs===4){chair(x,y-71,1);chair(x,y+77,-1);}
  line(x,y+3,x,y+65,'#57351e',14);ellipse(x,y+65,37,8,'#283136');
  const grad=ctx.createRadialGradient(x-20,y-26,5,x,y,100);grad.addColorStop(0,'#efc57e');grad.addColorStop(1,'#9b5a29');
  ellipse(x,y-6,104,47,grad);ctx.strokeStyle='#6d3b1e';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(x,y-6,104,47,0,0,Math.PI*2);ctx.stroke();
  ellipse(x,y-13,20,10,'#f7e8d0');ellipse(x,y-26,9,12,'#e7a9be');ellipse(x-10,y-24,8,10,'#efc2cd');ellipse(x+11,y-24,8,10,'#efc2cd');line(x,y-32,x,y-43,'#47764a',4);
  if(featured){ellipse(x+51,y-18,8,8,'#fff5d7');}
}
function drawGuest(g:Guest,time:number){
  const img=characterImages[g.kind%characterImages.length];
  const bob=g.state==='arriving'?Math.sin(time/150+g.id)*3:0;
  const y=g.y+bob;
  drawShadow(g.x,y+7,28,8);
  if(img.complete&&img.naturalWidth){ctx.drawImage(img,g.x-28,y-93,56,96);}else drawPerson(g.x,y,g.kind,.6);
  if(g.state==='waiting'||g.state==='ordered'||g.state==='ready'){
    const icon=g.state==='waiting'?'☕':g.state==='ordered'?'…': '✓';
    roundRect(ctx,g.x-24,y-127,48,36,10,'#fff4de','#b78048',2);text(icon,g.x,y-108,22,'#714729');
    line(g.x-3,y-91,g.x+3,y-86,'#fff4de',4);
  }
}
function drawPerson(x:number,y:number,kind:number,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ellipse(0,-72,16,18,['#493024','#e2b98a','#6c4634','#e4ac8d'][kind%4]);
  ellipse(0,-76,17,12,['#3b211d','#e5a65d','#281c1b','#7a3827'][kind%4]);
  roundRect(ctx,-15,-55,30,37,7,['#b84c39','#416276','#324d5b','#bd6a78'][kind%4]);
  line(-9,-20,-13,0,'#e0b28d',5);line(9,-20,13,0,'#e0b28d',5);line(-13,0,-20,0,'#463027',7);line(13,0,20,0,'#463027',7);
  ctx.restore();
}
function drawBarista(time:number){
  drawShadow(playerX,playerY+4,29,8);
  if(baristaImage.complete&&baristaImage.naturalWidth){ctx.save();ctx.translate(playerX,playerY);if(targetX<playerX)ctx.scale(-1,1);const bob=moving?Math.sin(time/60)*3:0;ctx.drawImage(baristaImage,-34,-104+bob,68,105);ctx.restore();}
  else drawPerson(playerX,playerY,3,.9);
}
function drawAmbient(time:number){
  // Subtle lamp glow and window reflections.
  const pulse=.06+.035*Math.sin(time/750);
  ctx.fillStyle='rgba(255,195,90,'+pulse+')';ellipse(535,166,65,45,'rgba(255,191,84,'+pulse+')');ellipse(950,166,65,45,'rgba(255,191,84,'+pulse+')');
  for(let i=0;i<16;i++){const x=(i*119+Math.sin(time/2000+i)*15)%W;const y=400+((i*83)%390);ctx.fillStyle='rgba(255,237,195,'+(.06+.05*Math.sin(time/900+i))+')';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}
}
function draw(time:number){
  ctx.clearRect(0,0,W,H);
  if(background?.complete&&background.naturalWidth)ctx.drawImage(background,0,0,W,H);
  else{ctx.fillStyle='#c98d5b';ctx.fillRect(0,0,W,H);}
  // Independent furniture and equipment layers above the architecture.
  drawGrinder(425,382);drawMachine(570,380);drawPastry(875,388);
  drawTable(338,675,2);drawTable(1090,652,2);drawTable(720,778,2);
  if(save.tables>3)drawTable(510,590,2);if(save.tables>4)drawTable(930,590,2);
  guests.sort((a,b)=>a.y-b.y).forEach(g=>drawGuest(g,time));
  drawBarista(time);
  drawAmbient(time);
  if(machineBusy){text('♨',570,265,48,'#fff0d1');}
  requestAnimationFrame(draw);
}

function spawnGuest(){
  if(guests.length>=Math.min(5,save.tables+1)){toast('Kafen dolu. Önce servis yapmalısın.');return;}
  const slot=slots.findIndex((s,i)=>!guests.some(g=>g.slot===i));
  if(slot<0){toast('Boş masa kalmadı. Yeni masa satın alabilirsin.');return;}
  const s=slots[slot];
  const guest:Guest={id:++nextGuest,x:1320,y:475,fromX:1320,state:'arriving',slot,order:orders[nextGuest%orders.length],kind:(nextGuest-1)%4,progress:0,bubble:'👋'};
  guests.push(guest);toast('Yeni müşteri geldi! Masasına ilerliyor.');updateHud();
}
function movePlayer(x:number,y:number){targetX=x;targetY=y;moving=true;}
function update(delta:number){
  if(moving){const dx=targetX-playerX,dy=targetY-playerY,dist=Math.hypot(dx,dy);if(dist<3){playerX=targetX;playerY=targetY;moving=false;}else{const step=Math.min(dist,delta*.23);playerX+=dx/dist*step;playerY+=dy/dist*step;}}
  for(const g of [...guests]){
    if(g.state==='arriving'){g.progress=Math.min(1,g.progress+delta/2400);g.x=1320+(slots[g.slot].x-1320)*ease(g.progress);g.y=475+(slots[g.slot].y-30-475)*ease(g.progress);if(g.progress>=1){g.state='waiting';g.bubble='☕';toast('Sipariş almak için müşteriye tıkla.');}}
    else if(g.state==='leaving'){g.progress=Math.min(1,g.progress+delta/1700);g.x=slots[g.slot].x+(1350-slots[g.slot].x)*ease(g.progress);g.y=slots[g.slot].y-20+(475-(slots[g.slot].y-20))*ease(g.progress);if(g.progress>=1){guests.splice(guests.indexOf(g),1);updateHud();}}
  }
}
function ease(t:number){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;}
function onGuestClick(g:Guest){
  if(g.state==='waiting'){g.state='ordered';g.bubble='☕';g.progress=0;movePlayer(g.x-45,g.y+15);toast(g.order+' siparişi alındı. Şimdi espresso makinesine tıkla.');return;}
  if(g.state==='ready'){g.state='eating';g.bubble='✓';movePlayer(g.x-45,g.y+15);toast(g.order+' servis edildi. Afiyet olsun!');setTimeout(()=>finishGuest(g),1800);return;}
  if(g.state==='ordered')toast('Önce espresso makinesinde kahveni hazırla.');
  else if(g.state==='eating')toast('Müşteri kahvesinin tadını çıkarıyor.');
  else toast('Müşteri masasına ilerliyor.');
}
function prepareCoffee(){
  const guest=guests.find(g=>g.state==='ordered');
  if(!guest){toast('Önce bekleyen bir müşteriden sipariş almalısın.');return;}
  if(machineBusy){toast('Kahve makinesi şu anda çalışıyor.');return;}
  if(save.energy<=0){toast('Enerjin kalmadı.');return;}
  machineBusy=true;save.energy=Math.max(0,save.energy-1);movePlayer(625,560);updateHud();toast(guest.order+' hazırlanıyor…');
  setTimeout(()=>{machineBusy=false;guest.state='ready';guest.bubble='☕';toast(guest.order+' hazır! Müşteriye tıkla ve servis et.');updateHud();},2100);
}
function finishGuest(g:Guest){
  if(g.served)return;g.served=true;g.state='leaving';g.progress=0;
  save.coins+=15;save.xp+=10;save.served++;
  if(save.xp>=100){save.xp-=100;save.level++;toast('Seviye '+save.level+'! Yeni içerikler açıldı.');}
  else toast('Ödeme alındı: +15 altın, +10 XP.');
  movePlayer(720,640);updateHud();updateQuest();
}
function toast(message:string){toastText=message;const el=document.querySelector<HTMLElement>('#toast')!;el.textContent=message;el.classList.add('show');window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>el.classList.remove('show'),2600);}
function updateQuest(){const n=Math.min(1,save.served);document.querySelector('#questProgress')!.textContent=n+' / 1';document.querySelector('#questText')!.textContent=n?'İlk müşterine hizmet ettin!':'İlk müşterine hizmet et';}
function updateHud(){
  (document.querySelector('#coinText')!).textContent=money(save.coins);
  (document.querySelector('#gemText')!).textContent=money(save.gems);
  (document.querySelector('#energyText')!).textContent=save.energy+'/30';
  (document.querySelector('#levelText')!).textContent=String(save.level);
  (document.querySelector('#levelBadge')!).textContent=String(save.level);
  (document.querySelector('#xpText')!).textContent=save.xp+' / 100 XP';
  (document.querySelector('#xpFill') as HTMLElement).style.width=save.xp+'%';
  (document.querySelector('#guestCount')!).textContent=guests.length+' müşteri içeride';
  localStorage.setItem(SAVE_KEY,JSON.stringify(save));updateQuest();
}

function canvasPoint(event:PointerEvent){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height};}
canvas.addEventListener('pointerdown',event=>{
  const p=canvasPoint(event);
  const guest=[...guests].reverse().find(g=>Math.abs(p.x-g.x)<42&&Math.abs(p.y-(g.y-52))<55);
  if(guest){onGuestClick(guest);updateHud();return;}
  if(p.x>440&&p.x<710&&p.y>290&&p.y<465){prepareCoffee();return;}
  if(p.x>335&&p.x<470&&p.y>305&&p.y<480){toast('Kahve değirmeni: çekirdekler taze öğütülüyor.');return;}
  if(p.x>750&&p.x<1000&&p.y>285&&p.y<500){toast('Pasta vitrini: tatlı çeşitleri yakında menüye eklenecek.');return;}
  const slot=slots.findIndex(s=>Math.abs(p.x-s.x)<130&&Math.abs(p.y-s.y)<100);
  if(slot>=0){const g=guests.find(g=>g.slot===slot);toast(g?'Müşteri siparişini bekliyor.':'Boş masa. Yeni müşteri birazdan gelebilir.');return;}
});

const backdrop=document.querySelector<HTMLElement>('#modalBackdrop')!;
const modalTitle=document.querySelector<HTMLElement>('#modalTitle')!;
const modalDescription=document.querySelector<HTMLElement>('#modalDescription')!;
const modalItems=document.querySelector<HTMLElement>('#modalItems')!;
const content:Record<string,{title:string;description:string;items:Array<{emoji:string;title:string;desc:string;button:string;action:string;disabled?:boolean}>}>={
 shop:{title:'Mağaza',description:'Kafeni büyütmek için yeni eşyalar satın al.',items:[{emoji:'🪑',title:'İki kişilik masa takımı',desc:'Kafene yeni bir müşteri alanı ekle.',button:'50 altın',action:'table'},{emoji:'🌿',title:'Dekoratif saksı',desc:'Kafenin atmosferini güzelleştirir.',button:'20 altın',action:'plant'},{emoji:'🎁',title:'Sürpriz kutu',desc:'Yeni dekorasyon içerikleri yakında.',button:'Yakında',action:'none',disabled:true}]},
 decor:{title:'Dekorasyon',description:'Sıcak ve davetkâr bir kafe oluştur.',items:[{emoji:'🪴',title:'Salon bitkileri',desc:'Köşelere yeşillik ekle.',button:'20 altın',action:'plant'},{emoji:'💡',title:'Sarkıt lambalar',desc:'Sıcak ışık ve rahat atmosfer.',button:'Yakında',action:'none',disabled:true}]},
 machines:{title:'Makineler',description:'Ürün çeşitlerini artır ve servis kapasiteni geliştir.',items:[{emoji:'☕',title:'Espresso makinesi',desc:'Espresso, latte ve cappuccino hazırlar.',button:'Kurulu',action:'none',disabled:true},{emoji:'⚙️',title:'Hız yükseltmesi',desc:'Kahve hazırlama süresini azaltır.',button:'Yakında',action:'none',disabled:true}]},
 recipes:{title:'Tarifler',description:'Menüdeki içecekler ve tatlılar.',items:[{emoji:'☕',title:'Espresso',desc:'Yoğun ve klasik kahve.',button:'Açık',action:'none',disabled:true},{emoji:'🥛',title:'Latte',desc:'Süt köpüğüyle yumuşak içim.',button:'Açık',action:'none',disabled:true},{emoji:'🍫',title:'Mocha',desc:'Seviye 3’te yeni tarif.',button:'Seviye 3',action:'none',disabled:true}]},
 staff:{title:'Çalışanlar',description:'İlk yardımcı baristan Seviye 5’te açılır.',items:[{emoji:'👩‍🍳',title:'Barista yardımcısı',desc:'Sipariş alma ve servis işlerinde yardımcı olur.',button:save.level>=5?'60 altın':'Seviye 5’te açılır',action:'hire',disabled:save.level<5}]},
 quests:{title:'Görevler',description:'Görevleri tamamlayarak XP ve altın kazan.',items:[{emoji:'📋',title:'İlk müşterine hizmet et',desc:'Bir siparişi tamamla.',button:Math.min(1,save.served)+' / 1',action:'none',disabled:true}]},
 settings:{title:'Ayarlar',description:'İlerlemen bu tarayıcıda otomatik saklanır.',items:[{emoji:'💾',title:'Oyun kaydı',desc:'Kayıt açık.',button:'Otomatik',action:'none',disabled:true}]}
};
function openModal(key:string){const c=content[key]||content.shop;modalTitle.textContent=c.title;modalDescription.textContent=c.description;modalItems.innerHTML=c.items.map(i=>'<div class="modal-row"><span>'+i.emoji+'</span><div><b>'+i.title+'</b><small>'+i.desc+'</small></div><button data-buy="'+i.action+'" '+(i.disabled?'disabled':'')+'>'+i.button+'</button></div>').join('');backdrop.hidden=false;}
function closeModal(){backdrop.hidden=true;}
document.querySelector('#modalClose')!.addEventListener('click',closeModal);
backdrop.addEventListener('click',e=>{if(e.target===backdrop)closeModal();});
modalItems.addEventListener('click',e=>{
  const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-buy]');if(!b||b.disabled)return;
  const action=b.dataset.buy;
  if(action==='table'){
    if(save.coins<50){toast('Yeni masa için 50 altına ihtiyacın var.');return;}
    if(save.tables>=6){toast('Şimdilik daha fazla masa eklenemiyor.');return;}
    save.coins-=50;save.tables++;updateHud();toast('Yeni masa satın alındı!');closeModal();
  }else if(action==='plant'){
    if(save.coins<20){toast('Bu dekor için 20 altına ihtiyacın var.');return;}
    save.coins-=20;updateHud();toast('Dekorasyon satın alındı!');closeModal();
  }else if(action==='hire'){if(save.level>=5)toast('Çalışan sistemi sonraki güncellemede aktif olacak.');closeModal();}
});
document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.action||'';if(key==='mail')toast('Şimdilik yeni mesajın yok.');else openModal(key);}));
document.querySelector('#playButton')!.addEventListener('click',spawnGuest);
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
updateHud();
function loop(time:number){const dt=Math.min(40,time-lastTime||16);lastTime=time;update(dt);if(!paused)requestAnimationFrame(loop);}
requestAnimationFrame(loop);
setInterval(()=>{if(!paused&&guests.length<3)spawnGuest();},14500);