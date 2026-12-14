
/* ================= more.js: daily challenge, wrong-answer review, duel, badges, settings, update notice ================= */

/* ---------- per-route data (CITY, GEO, IMG, CRED, PLACES) is set by useRoute() in app.js ---------- */
function cityKey(id){id=id||RT.id;return id==="nusantara"?"cities":"cities:"+id;}
/* the photo of the current stop, with its credit on a small button */
function cityPhoto(lv){
  var im=$("banImg"),c=CRED[lv-1];
  if(IMG[lv-1]){im.src=IMG[lv-1];im.alt=c?c.cap:place(lv);}
  $("banCr").textContent=c?"Foto: "+c.cap:"";$("banCr").dataset.credit=lv;
}
function openCredits(){
  var h="",line=function(c){return '<li><a href="'+esc(c.url)+'" target="_blank" rel="noopener">'+esc(c.cap)+'</a>, oleh '+esc(c.by)+', '+esc(c.lic)+'</li>';};
  ROUTES.forEach(function(r){var seen={};h+='<li class="cr-h">'+esc(r.name)+'</li>';r.img.forEach(function(n){if(CREDITS[n]&&!seen[n]){seen[n]=1;h+=line(CREDITS[n]);}});});
  if(MUSIC.length){h+='<li class="cr-h">Musik latar</li>';MUSIC.forEach(function(m){h+='<li><a href="'+esc(m.url)+'" target="_blank" rel="noopener">'+esc(m.title)+' ('+esc(m.region)+')</a>, rekaman '+esc(m.by)+' untuk WikiDendang, '+esc(m.lic)+'</li>';});}
  h+='<li class="cr-h">Foto pada soal</li>';Object.keys(CREDITS).filter(function(k){return k.indexOf("q-")===0;}).forEach(function(k){h+=line(CREDITS[k]);});
  $("creditList").innerHTML=h;openDlg("creditDlg");
}
/* a photo on some questions (temples, traditional houses, animals); hidden when the question has none */
function qPhoto(pre,q){
  var key=q&&q.p?(IMGS[q.p]?q.p:"q-"+q.p):"",u=key&&IMGS[key],fig=$(pre+"Fig");if(!fig)return;
  fig.hidden=!u;if(!u)return;
  var c=CREDITS[key];$(pre+"Img").src=u;$(pre+"Img").alt=c?c.cap:"";$(pre+"Cr").textContent=c?"Foto: "+c.cap:"";
}
function cityNote(lv){var el=$("cityNote");el.textContent="";var b=document.createElement("b");b.textContent=place(lv)+". ";el.appendChild(b);el.appendChild(document.createTextNode(CITY[lv-1]));}

/* ---------- wrong answers: kept until answered right once, anywhere ---------- */
var BYID={};BANK.forEach(function(q){BYID[q.id]=q;});
function wrongMap(){var m=store.get("wrong",{}),out={};for(var k in m)if(BYID[k])out[k]=m[k];return out;}
function wrongCount(){return Object.keys(wrongMap()).length;}
function noteWrong(q,ok){
  if(!q||!q.id||!BYID[q.id])return;
  var m=store.get("wrong",{});
  if(ok){if(m[q.id]){delete m[q.id];store.set("fixed",store.get("fixed",0)+1);}}
  else m[q.id]=(m[q.id]||0)+1;
  store.set("wrong",m);
}
function wrongButtons(){
  var n=wrongCount();
  ["wrongBtn2","wrongBtn3"].forEach(function(id){$(id).hidden=!n;$(id).textContent="Ulang soal salah ("+n+")";});
}
/* review lists: a toggle to show only the questions that went wrong */
function reviewFilter(box){
  var items=box.querySelectorAll(".ritem"),bad=0;
  [].forEach.call(items,function(it){var b=!!it.querySelector(".r-bad");it.classList.toggle("bad",b);if(b)bad++;});
  box.classList.remove("only-bad");
  if(!bad||bad===items.length)return;
  var row=document.createElement("div");row.className="row rfilter";row.setAttribute("role","group");row.setAttribute("aria-label","Saring pembahasan");
  [["Semua soal",false],["Yang salah saja ("+bad+")",true]].forEach(function(x){
    var b=document.createElement("button");b.type="button";b.className="chip";b.textContent=x[0];b.setAttribute("aria-pressed",String(!x[1]));
    b.addEventListener("click",function(){box.classList.toggle("only-bad",x[1]);[].forEach.call(row.children,function(c){c.setAttribute("aria-pressed",String(c===b));});});
    row.appendChild(b);
  });
  var h=box.querySelector("h2");if(h)h.after(row);else box.prepend(row);
}

/* ---------- badges: one per stop passed in the main game, plus achievements ---------- */
function earnCity(lv){var k=cityKey(),m=store.get(k,{});if(m[lv])return false;m[lv]=1;store.set(k,m);return true;}
function allCities(){var n=0;ROUTES.forEach(function(r){n+=Object.keys(store.get(cityKey(r.id),{})).length;});return n;}
function feats(){
  var ff=store.get("ffBest",0),ex=store.get("exams",[]),dl=dailyStore(),done=dl.done||{};
  var safeAny=ROUTES.some(function(r){return store.get(cityKey(r.id),{})[5];}),end=function(id){return !!store.get(cityKey(id),{})[15];};
  var played=Object.keys(store.get("season",{})).length;
  var perfect=Object.keys(done).some(function(k){return done[k]===5;});
  return [
    {n:"Pos aman pertama",d:"Lolos sampai pos aman pertama di jalur mana pun.",ok:safeAny},
    {n:"Puncak Nusantara",d:"Sampai di Puncak Jaya lewat Lintas Nusantara.",ok:end("nusantara")},
    {n:"Saudagar rempah",d:"Sampai di Banda Neira lewat Jalur Rempah.",ok:end("rempah")},
    {n:"Penjelajah Sumatra",d:"Sampai di Krakatau lewat Lintas Sumatra.",ok:end("sumatra")},
    {n:"Profesor Logika Miring",d:"Sepuluh dari sepuluh di Logika Miring.",ok:store.get("miring",0)>=10},
    {n:"Ikut merayakan",d:"Menyelesaikan satu edisi musiman.",ok:played>0},
    {n:"Jari kilat",d:"Menang Jari Tercepat di bawah 8 detik.",ok:ff>0&&ff<8},
    {n:"Lulus latihan",d:"Lulus di ketiga bagian Latihan Ujian.",ok:ex.some(function(x){return x.pass;})},
    {n:"Harian sempurna",d:"Lima dari lima di Tantangan Harian.",ok:perfect},
    {n:"Seminggu penuh",d:"Runtunan Tantangan Harian 7 hari.",ok:(dl.best||0)>=7},
    {n:"Belajar dari salah",d:"Membereskan 20 soal dari daftar soal salah.",ok:store.get("fixed",0)>=20},
    {n:"Duelis",d:"Menyelesaikan satu duel.",ok:store.get("duels",0)>0}
  ];
}
function mapSVG(c){
  /* bounds come from the route itself, padded and kept at the map's true aspect */
  var lo=GEO.map(function(g){return g[0];}),la=GEO.map(function(g){return g[1];});
  var x0=Math.min.apply(0,lo),x1=Math.max.apply(0,lo),y0=Math.min.apply(0,la),y1=Math.max.apply(0,la);
  var sc=Math.min(592/Math.max(x1-x0,1),196/Math.max(y1-y0,1)),ox=24+(592-(x1-x0)*sc)/2,oy=22+(196-(y1-y0)*sc)/2;
  var X=function(lon){return ox+(lon-x0)*sc;},Y=function(lat){return oy+(y1-lat)*sc;};
  var pts=GEO.map(function(g){return X(g[0]).toFixed(1)+","+Y(g[1]).toFixed(1);}).join(" ");
  var got=PLACES.filter(function(p,i){return c[i+1];}).length;
  var s='<svg class="bmap" viewBox="0 0 640 240" role="img" aria-label="Peta rute: '+got+' dari 15 kota sudah dilewati"><polyline points="'+pts+'" fill="none" class="bm-route"/>';
  GEO.forEach(function(g,i){s+='<circle cx="'+X(g[0]).toFixed(1)+'" cy="'+Y(g[1]).toFixed(1)+'" r="'+(i===14?9:7)+'" class="'+(c[i+1]?"bm-on":"bm-off")+'"><title>'+PLACES[i]+(c[i+1]?", sudah dilewati":", belum")+'</title></circle>';});
  s+='<text x="'+X(GEO[0][0])+'" y="'+(Y(GEO[0][1])-14)+'" class="bm-t">'+esc(place(1))+'</text><text x="'+(X(GEO[14][0])-4)+'" y="'+(Y(GEO[14][1])-16)+'" text-anchor="end" class="bm-t">'+esc(place(15))+'</text>';
  return s+'</svg>';
}
function openBadges(id){
  var keep=RT.id;if(typeof id==="string")useRoute(id);
  var c=store.get(cityKey(),{}),got=0,h="";
  $("badgeTabs").innerHTML=ROUTES.map(function(r){return '<button type="button" class="chip" data-r="'+r.id+'" aria-pressed="'+(r.id===RT.id)+'">'+esc(r.name)+'</button>';}).join("");
  [].forEach.call($("badgeTabs").children,function(b){b.addEventListener("click",function(){openBadges(b.dataset.r);});});
  PLACES.forEach(function(p,i){var on=!!c[i+1];if(on)got++;h+='<li class="'+(on?"on":"")+(SAFE[i+1]?" safe":"")+'">'+(IMG[i]?'<img src="'+IMG[i]+'" alt="" loading="lazy">':'')+'<span><i aria-hidden="true">'+(i+1)+'</i>'+p+'<span class="sr">'+(on?", sudah dilewati":", belum")+'</span></span></li>';});
  $("badgeCities").innerHTML=h;$("badgeMap").innerHTML=mapSVG(c);
  var f=feats(),fg=f.filter(function(x){return x.ok;}).length,fh="";
  f.forEach(function(x){fh+='<li class="'+(x.ok?"on":"")+'"><b>'+x.n+'</b><span>'+x.d+'</span><em>'+(x.ok?"Didapat":"Belum")+'</em></li>';});
  $("badgeFeats").innerHTML=fh;
  $("badgeSum").textContent=RT.name+": "+got+" dari 15 kota sudah dilewati. Semua jalur: "+allCities()+" dari "+ROUTES.length*15+" kota, "+fg+" dari "+f.length+" lencana prestasi. Kota dihitung setelah pertanyaannya dijawab benar di permainan utama.";
  if(keep!==RT.id)useRoute(keep);
  if(!$("badgeDlg").open)openDlg("badgeDlg");
}

/* ---------- daily challenge: same five questions for everyone on the same date ---------- */
function dkey(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function yesterday(){var d=new Date();d.setDate(d.getDate()-1);return dkey(d);}
function seeded(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function dailyQuestions(key){
  var rnd=seeded(parseInt(hid("harian|"+(key||dkey())),36)),out=[];
  for(var t=1;t<=5;t++){var pool=BANK.filter(function(q){return q.t===t;}).sort(function(a,b){return a.id<b.id?-1:1;});out.push(pool[Math.floor(rnd()*pool.length)]);}
  return out;
}
function dailyStore(){return store.get("daily",{});}
function dailyStreak(dl){return dl.last===dkey()||dl.last===yesterday()?(dl.streak||0):0;}
function dateLong(key){var p=key.split("-");return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});}
/* once all five are answered, count the day toward the streak (only once per date) */
function dailyClose(){
  var dl=dailyStore();if(!D||D.kind!=="daily"||D.res.length<5||dl.last===D.key)return;
  dl.streak=dl.last===yesterday()?(dl.streak||0)+1:1;dl.last=D.key;dl.best=Math.max(dl.best||0,dl.streak);
  dl.done=dl.done||{};dl.done[D.key]=D.res.filter(function(r){return r.ok;}).length;
  var ks=Object.keys(dl.done).sort();if(ks.length>90)ks.slice(0,ks.length-90).forEach(function(k){delete dl.done[k];});
  store.set("daily",dl);
}
function startDaily(){
  var key=dkey(),dl=dailyStore(),qs=dailyQuestions(key);
  if(dl.date!==key){dl.date=key;dl.res=[];store.set("daily",dl);}
  var res=(dl.res||[]).map(function(r){return {q:BYID[r.id]||qs[0],picked:r.p,ok:r.ok};});
  D={kind:"daily",qs:qs,i:res.length,res:res,score:res.filter(function(r){return r.ok;}).length,key:key};
  if(D.i>=5){drFinish();return;}
  show("drill");drLoad();
}

/* ---------- the drill runner shared by daily, review, category practice and duel ---------- */
var D=null;
var DR_NAME={miring:"Logika Miring",daily:"Tantangan Harian",wrong:"Ulang soal salah",cat:"Latihan kategori",duel:"Duel"};
function startWrong(){
  var m=wrongMap(),ids=shuffle(Object.keys(m)).slice(0,10);
  if(!ids.length){announce("Daftar soal salah masih kosong.");return;}
  D={kind:"wrong",qs:ids.map(function(k){return BYID[k];}),i:0,res:[],score:0};show("drill");drLoad();
}
function startCat(c){
  var qs=freshest(BANK.filter(function(q){return q.c===c;}),10).sort(function(a,b){return a.t-b.t;});
  if(!qs.length)return;
  D={kind:"cat",cat:c,qs:qs,i:0,res:[],score:0};show("drill");drLoad();
}
function startDuel(a,b){
  var mode=currentMode(),qs=[];
  for(var r=1;r<=5;r++)for(var p=0;p<2;p++){var x=freshest(BANK.filter(function(q){return q.t===r&&qs.indexOf(q)<0&&inMode(q,mode);}),1)[0];if(x)qs.push(x);}
  D={kind:"duel",qs:qs,i:0,res:[],score:0,players:[{name:a,score:0,right:0},{name:b,score:0,right:0}]};
  show("drill");drLoad();
}
function drLoad(){
  var q=D.qs[D.i],n=D.qs.length,duel=D.kind==="duel";$("drill").dataset.kind=D.kind;
  D.opts=shuffle(q.o.map(function(t,k){return {text:t,correct:k===0};}));D.phase="ask";D.sel=-1;
  $("drKind").textContent=D.kind==="cat"?"Latihan "+D.cat:D.kind==="season"?"Edisi "+D.ev.name:DR_NAME[D.kind];
  if(duel){var r=Math.floor(D.i/2)+1,pl=D.players[D.i%2];$("drCount").textContent="Giliran "+pl.name;$("drScoreL").textContent="Babak "+r+" dari 5";$("drScore").textContent=r+" poin";}
  else{$("drCount").textContent="Soal "+(D.i+1)+" dari "+n;$("drScoreL").textContent="Benar";$("drScore").textContent=D.score;}
  $("duelBar").hidden=!duel;
  if(duel)$("duelBar").innerHTML=D.players.map(function(p,k){return '<div class="pl'+(k===D.i%2?" now":"")+'"><span>'+esc(p.name)+'</span><b>'+p.score+'</b></div>';}).join("");
  catChip($("drCat"),q.c,D.kind==="miring"?"":", tingkat "+q.t);qPhoto("dr",q);
  $("drText").textContent=q.q;markSeen(q);
  var box=$("drOpts");box.innerHTML="";
  D.opts.forEach(function(o,k){
    var b=document.createElement("button");b.type="button";b.className="ans";
    b.innerHTML='<span class="key" aria-hidden="true">'+KEYS[k]+'</span><span class="txt"></span>';b.querySelector(".txt").textContent=o.text;
    b.setAttribute("aria-label","Jawaban "+KEYS[k]+": "+o.text);b.addEventListener("click",function(){drPick(k);});box.appendChild(b);
  });
  $("drFb").hidden=true;
  $("drQuit").textContent=duel?"Hentikan duel":D.kind==="daily"?"Lanjutkan nanti":"Selesai";
  drStartTimer();
  $("drText").focus({preventScroll:true});window.scrollTo(0,0);
  announce((duel?"Giliran "+D.players[D.i%2].name+". ":"Soal "+(D.i+1)+". ")+q.q);
}
function drStartTimer(){
  drStopTimer();var el=$("drTime");
  if(D.kind!=="duel"||SET.relax){el.hidden=true;return;}
  D.total=30;D.deadline=Date.now()+30000;D.left=30;D.paused=false;el.hidden=false;drDraw();
  D.timer=setInterval(function(){
    if(D.paused)return;var left=Math.max(0,Math.ceil((D.deadline-Date.now())/1000));
    if(left!==D.left){D.left=left;drDraw();if(left<=5&&left>0)SFX.tick();}
    if(left===0)drPick(-1);
  },200);
}
function drDraw(){var el=$("drTime");el.innerHTML=D.left+'<small>detik</small>';el.classList.toggle("low",D.left<=5);el.setAttribute("aria-label","Sisa waktu "+D.left+" detik");}
function drStopTimer(){if(D&&D.timer){clearInterval(D.timer);D.timer=null;}}
function drPause(){if(D&&D.timer&&!D.paused&&!$("drill").hidden){D.paused=true;D.pausedLeft=D.deadline-Date.now();}}
function drResume(){if(D&&D.timer&&D.paused){D.paused=false;D.deadline=Date.now()+D.pausedLeft;}}
function drPick(k){
  if(!D||D.phase!=="ask")return;D.phase="shown";drStopTimer();
  var q=D.qs[D.i],timedOut=k<0,ok=!timedOut&&D.opts[k].correct,btns=$("drOpts").children;
  for(var j=0;j<btns.length;j++){var b=btns[j];b.disabled=true;if(D.opts[j].correct){b.classList.add("correct");addTag(b,"Benar");}else if(j===k){b.classList.add("wrong");addTag(b,"Jawabanmu");}}
  var picked=timedOut?null:D.opts[k].text;
  D.res.push({q:q,picked:picked,ok:ok,timedOut:timedOut,player:D.kind==="duel"?D.i%2:null});
  if(D.kind!=="miring"){recordCat(q.c,ok);noteWrong(q,ok);}
  if(ok)D.score++;
  var last=D.i>=D.qs.length-1,title,stampT;
  if(D.kind==="duel"){
    var pl=D.players[D.i%2],pts=q.t;if(ok){pl.score+=pts;pl.right++;}
    title=ok?pl.name+" benar, tambah "+pts+" poin.":timedOut?"Waktu "+pl.name+" habis.":"Belum tepat, "+pl.name+".";
    $("duelBar").innerHTML=D.players.map(function(p,x){return '<div class="pl'+(x===D.i%2?" now":"")+'"><span>'+esc(p.name)+'</span><b>'+p.score+'</b></div>';}).join("");
  }else if(D.kind==="miring"){title="Bang Jayus: "+jayus(ok);$("drScore").textContent=D.score;}
  else{title=ok?"Benar.":timedOut?"Waktu habis.":"Belum tepat.";$("drScore").textContent=D.score;}
  if(D.kind==="daily"){var dl=dailyStore();dl.res=D.res.map(function(r){return {id:r.q.id,ok:r.ok,p:r.picked};});store.set("daily",dl);dailyClose();}
  stamp($("drStamp"),ok?"Benar":timedOut?"Waktu habis":"Salah",ok?"":"bad");
  $("drFbTitle").textContent=title;
  $("drFbAnswer").textContent=ok?"":(D.kind==="miring"?"Jawaban miringnya: ":"Jawaban yang benar: ")+q.o[0]+".";$("drFbAnswer").hidden=ok;
  $("drFbFact").textContent=q.f;
  $("drNext").textContent=last?"Lihat hasil":D.kind==="duel"?"Giliran "+D.players[(D.i+1)%2].name:"Soal berikutnya";
  $("drFb").hidden=false;
  if(ok){SFX.correct();buzz(30);}else if(D.kind==="miring"){SFX.wah();buzz([40,40,40,40,120]);}else{SFX.wrong();buzz([70,50,70]);}
  announce(title+" "+$("drFbAnswer").textContent);
  $("drNext").focus({preventScroll:true});
  $("drFb").scrollIntoView({block:"nearest",behavior:reduced?"auto":"smooth"});
}
function drNext(){if(!D)return;if(D.i>=D.qs.length-1){drFinish();return;}D.i++;drLoad();}
function drQuit(){
  if(!D)return;drStopTimer();
  if(D.kind==="daily"||!D.res.length||D.kind==="duel"){renderStats();show("start");return;}
  drFinish();
}
function squares(res){return res.map(function(r){return '<i class="'+(r.ok?"ok":"x")+'"></i>';}).join("");}
function drFinish(){
  drStopTimer();
  var K=D.kind,res=D.res,n=res.length,right=res.filter(function(r){return r.ok;}).length,sum="",title="",again=true,share=false;
  if(K==="daily"){
    dailyClose();var dl=dailyStore(),st=dailyStreak(dl);
    title=right===5?"Lima dari lima. Sempurna.":right+" dari 5 benar hari ini.";
    sum='<div class="sq" aria-label="'+res.map(function(r,i){return "soal "+(i+1)+(r.ok?" benar":" salah");}).join(", ")+'" role="img">'+squares(res)+'</div><p>Runtunan <b>'+st+' hari</b> · terbaik '+(dl.best||st)+' hari</p><p class="note">Tantangan berikutnya muncul besok. Semua pemain mendapat lima soal yang sama.</p>';
    again=false;share=true;
  }else if(K==="duel"){
    var a=D.players[0],b=D.players[1];store.set("duels",store.get("duels",0)+1);store.set("duelNames",[a.name,b.name]);
    title=a.score===b.score?"Seri, "+a.score+" lawan "+b.score+".":(a.score>b.score?a.name:b.name)+" menang, "+Math.max(a.score,b.score)+" lawan "+Math.min(a.score,b.score)+".";
    sum='<div class="duelbar">'+D.players.map(function(p){return '<div class="pl"><span>'+esc(p.name)+'</span><b>'+p.score+'</b><small>'+p.right+' dari 5 benar</small></div>';}).join("")+'</div><p class="note">Babak 1 bernilai 1 poin, babak 5 bernilai 5 poin.</p>';
    share=true;
  }else if(K==="miring"){
    var mb=store.get("miring",0),v=miringTitle(right);if(right>mb)store.set("miring",right);
    title="Gelarmu: "+v[0]+".";
    sum='<div class="sq" role="img" aria-label="'+right+' benar dari '+n+'">'+squares(res)+'</div><p><b>'+right+'</b> dari '+n+' teka-teki terjawab. '+v[1]+'</p><p class="note">Skor terbaikmu: '+Math.max(mb,right)+' dari 10.</p>';
    share=true;
  }else if(K==="season"){
    var sk=D.ev.id+":"+new Date().getFullYear(),sm=store.get("season",{}),prev=sm[sk]||0;
    if(n>=D.qs.length&&right>prev){sm[sk]=right;store.set("season",sm);}
    title="Benar "+right+" dari "+n+" di edisi "+D.ev.name+".";
    sum='<div class="sq" role="img" aria-label="'+right+' benar dari '+n+'">'+squares(res)+'</div><p>Skor terbaikmu tahun ini: <b>'+Math.max(prev,n>=D.qs.length?right:0)+'</b> dari '+D.qs.length+'</p><p class="note">Edisi ini tersedia sampai '+mdLong(D.ev.to)+'.</p>';
    share=true;
  }else{
    var left=wrongCount();
    title="Benar "+right+" dari "+n+".";
    sum='<div class="sq" role="img" aria-label="'+right+' benar dari '+n+'">'+squares(res)+'</div>'+(K==="wrong"?'<p>Sisa di daftar soal salah: <b>'+left+'</b></p>':'<p>Kategori '+esc(D.cat)+'. Hasilnya masuk ke rapor.</p>');
    again=K==="cat"||left>0;
  }
  $("drEndKind").textContent=K==="miring"?"Logika Miring":K==="cat"?"Latihan "+D.cat:K==="season"?"Edisi "+D.ev.name:DR_NAME[K]+(K==="daily"?", "+dateLong(D.key):"");
  $("drEndTitle").textContent=title;$("drSum").innerHTML=sum;
  $("drShare").hidden=!share;$("drAgain").hidden=!again;$("drAgain").textContent=K==="duel"?"Duel ulang":K==="wrong"?"Ulang lagi":"Main lagi";
  var r='<h2>Pembahasan</h2>';
  res.forEach(function(h,i){
    var who=K==="duel"?esc(D.players[h.player].name)+" · ":"";
    var st=h.ok?'<span class="r-ok">Benar</span>':h.timedOut?'<span class="r-bad">Waktu habis</span>':'<span class="r-bad">Salah: '+esc(h.picked)+'</span>';
    r+='<div class="ritem"><div class="meta"><span>'+who+'Soal '+(i+1)+'</span><span>'+esc(h.q.c)+' · tingkat '+h.q.t+'</span>'+st+'</div><div><p class="q">'+esc(h.q.q)+'</p><p>Jawaban: <b>'+esc(h.q.o[0])+'</b></p><p class="f">'+esc(h.q.f)+'</p></div></div>';
  });
  $("drReview").innerHTML=r;reviewFilter($("drReview"));
  show("drillEnd");$("drEndTitle").focus({preventScroll:true});
  if(K==="daily"&&right===5||K==="duel")SFX.gong();
  announce(title);
}
function drShareText(){
  if(D.kind==="daily"){var dl=dailyStore();return "Tantangan Harian Puncak Nusantara, "+dateLong(D.key)+": "+D.score+" dari 5\n"+D.res.map(function(r){return r.ok?"🟩":"🟥";}).join("")+"\nRuntunan "+dailyStreak(dl)+" hari. Coba soal yang sama: "+GAME_URL;}
  if(D.kind==="miring")return "Aku dapat gelar "+miringTitle(D.score)[0]+" di Logika Miring Puncak Nusantara ("+D.score+" dari 10). Berani adu otak miring? "+GAME_URL;
  if(D.kind==="season")return "Edisi "+D.ev.name+" Puncak Nusantara: "+D.score+" dari "+D.qs.length+"\n"+D.res.map(function(r){return r.ok?"🟩":"🟥";}).join("")+"\nCoba juga: "+GAME_URL;
  var a=D.players[0],b=D.players[1];
  return "Duel Puncak Nusantara: "+a.name+" "+a.score+", "+b.name+" "+b.score+". Tantang temanmu: "+GAME_URL;
}
function drAgain(){
  if(D.kind==="duel")startDuel(D.players[0].name,D.players[1].name);
  else if(D.kind==="cat")startCat(D.cat);
  else if(D.kind==="season")startSeason();
  else if(D.kind==="miring")startMiring();
  else startWrong();
}

/* ---------- Logika Miring: silly riddles where the sensible answer is the wrong one ---------- */
var MIRING=JSON.parse(document.getElementById("miring").textContent);
MIRING.forEach(function(q){q.id="m"+hid(q.q+"|"+q.o[0]);});
var JAYUS_OK=["Nah, otakmu sudah miring dengan benar.","Tepat! Logikamu lentur kayak karet gelang.","Betul. Kamu berbakat jadi orang aneh.","Mantap. Saya sampai lupa ini kuis serius atau tidak.","Benar! Silakan tepuk tangan untuk dirimu sendiri, pelan-pelan saja."];
var JAYUS_NO=["Jawabanmu masuk akal. Justru itu masalahnya.","Terlalu serius. Santai sedikit, ini bukan ujian.","Hampir. Hampir masuk logika kami.","Itu jawaban orang normal. Di sini kurang laku.","Salah, tapi saya hargai usahamu berpikir lurus."];
function jayus(ok){var a=ok?JAYUS_OK:JAYUS_NO;return a[Math.floor(Math.random()*a.length)];}
function miringTitle(s){
  if(s>=10)return ["Profesor Logika Miring","Otakmu sudah sepenuhnya miring. Selamat, atau turut prihatin."];
  if(s>=7)return ["Miring Bersertifikat","Sedikit lagi kamu tidak bisa berpikir lurus sama sekali."];
  if(s>=4)return ["Mulai Agak Miring","Ada potensi. Rajin-rajin melihat soal dari samping."];
  return ["Masih Kelewat Lurus","Kamu terlalu masuk akal untuk mode ini. Coba lagi sambil memiringkan kepala."];
}
function startMiring(){
  D={kind:"miring",qs:freshest(MIRING,10),i:0,res:[],score:0};
  show("drill");drLoad();
}

/* ---------- seasonal editions: a 10-question pack that appears around a national day ---------- */
var SEASON=JSON.parse(document.getElementById("season").textContent);
SEASON.forEach(function(ev){ev.qs.forEach(function(q){q.id="s"+hid(q.q+"|"+q.o[0]);});});
function mdToday(){var d=new Date();return String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function mdLong(md){var p=md.split("-");return new Date(2000,+p[0]-1,+p[1]).toLocaleDateString("id-ID",{day:"numeric",month:"long"});}
function seasonNow(){var md=mdToday();return SEASON.filter(function(e){return e.from<=md&&md<=e.to;})[0]||null;}
function seasonNext(){var md=mdToday(),s=SEASON.slice().sort(function(a,b){return a.from<b.from?-1:1;});return s.filter(function(e){return e.from>md;})[0]||s[0];}
function seasonTeaser(){
  var ev=seasonNow(),card=$("seasonCard"),nx=seasonNext();
  if(ev){
    var best=store.get("season",{})[ev.id+":"+new Date().getFullYear()];
    card.style.setProperty("--h",ev.h);card.classList.remove("off");
    $("seasonName").textContent="Edisi "+ev.name;
    $("seasonText").textContent=ev.blurb+" Tersedia sampai "+mdLong(ev.to)+"."+(best!=null?" Skor terbaikmu: "+best+" dari "+ev.qs.length+".":"");
    $("seasonBtn").hidden=false;$("seasonBtn").textContent=best!=null?"Main lagi":"Main edisi ini";
  }else{
    card.style.setProperty("--h",nx.h);card.classList.add("off");
    $("seasonName").textContent="Edisi musiman";
    $("seasonText").textContent="Paket 10 soal khusus muncul otomatis menjelang hari besar nasional. Edisi berikutnya: "+nx.name+", mulai "+mdLong(nx.from)+".";
    $("seasonBtn").hidden=true;
  }
}
function startSeason(){
  var ev=seasonNow();if(!ev)return;
  D={kind:"season",ev:ev,qs:ev.qs.slice().sort(function(a,b){return a.t-b.t;}),i:0,res:[],score:0};
  show("drill");drLoad();
}

/* ---------- route picker: three journeys, same questions and prizes ---------- */
function routeUI(){
  var box=$("routePick");
  if(!box.dataset.built){
    box.dataset.built="1";
    box.insertAdjacentHTML("beforeend",ROUTES.map(function(r){var u=IMGS[r.img[14]]||"";return '<div class="rt"><input type="radio" name="route" id="rt-'+r.id+'" value="'+r.id+'"><label for="rt-'+r.id+'">'+(u?'<img src="'+u+'" alt="" loading="lazy">':'')+'<b>'+esc(r.name)+'</b><small>'+esc(r.sub)+'</small></label></div>';}).join(""));
    [].forEach.call(box.querySelectorAll("input"),function(i){i.addEventListener("change",function(){store.set("route",i.value);useRoute(i.value);routeUI();warmRoute();});});
  }
  var on=$("rt-"+RT.id);if(on)on.checked=true;
  var p=function(n){return place(n);};
  $("startTitle").textContent="Dari "+(RT.id==="nusantara"?"Titik Nol Sabang":p(1))+" sampai "+p(15);
  [1,5,10,15].forEach(function(n,k){var s=$("hs"+k);if(s)s.textContent=p(n);var m=$("rm"+k);if(m)m.textContent=p(n);});
  $("routeMini").setAttribute("aria-label","Rute: "+p(1)+", "+p(5)+", "+p(10)+", "+p(15));
  if(IMG[14]){$("heroImg").src=IMG[14];}
  var hc=CRED[14];$("heroCr").textContent=hc?"Foto: "+hc.cap:"";
  $("ruleSafe").textContent=p(5)+" dan "+p(10)+". Salah jawab, kamu pulang membawa hadiah pos aman terakhir.";
  $("ruleHelp").textContent="50:50, Tanya Penonton, Tanya Kawan. Ganti Soal setelah "+p(5)+", Dua Kali Jawab setelah "+p(10)+".";
  $("ruleTime").textContent="30 detik sampai "+p(5)+", 45 detik sampai "+p(10)+", lalu tanpa batas.";
  $("startBtn").textContent="Berangkat dari "+p(1);$("ffGo").textContent="Berangkat dari "+p(1);
  $("lockSw").textContent="setelah "+p(5);$("lockDd").textContent="setelah "+p(10);
  $("tripA").textContent=p(1);$("tripB").textContent=p(15);
}
/* online, fetch the route's photos once so the service worker keeps them for offline play */
function warmRoute(){if(!navigator.onLine)return;RT.img.forEach(function(n){if(IMGS[n]&&IMGS[n].indexOf("data:")!==0){var i=new Image();i.src=IMGS[n];}});}

/* ---------- start-screen teasers ---------- */
function moreTeasers(){
  var dl=dailyStore(),key=dkey(),st=dailyStreak(dl),res=dl.date===key?(dl.res||[]):[];
  if(res.length>=5){var r=res.filter(function(x){return x.ok;}).length;$("dailyText").textContent="Hari ini: "+r+" dari 5 benar. Runtunan "+st+" hari. Tantangan baru muncul besok.";$("dailyBtn").textContent="Lihat hasil hari ini";$("dailyBtn").classList.remove("primary");}
  else{$("dailyText").textContent=(res.length?"Kamu berhenti di soal "+(res.length+1)+" dari 5. ":"Lima soal yang sama untuk semua pemain hari ini, dari mudah sampai sulit. ")+(st?"Runtunan "+st+" hari, jangan sampai putus.":"Main tiap hari untuk menjaga runtunan.");$("dailyBtn").textContent=res.length?"Lanjutkan tantangan":"Main tantangan hari ini";$("dailyBtn").classList.add("primary");}
  var n=wrongCount();
  $("wrongText").textContent=n?n+" soal pernah kamu jawab salah. Jawab benar sekali, soal itu keluar dari daftar.":"Belum ada soal salah. Soal yang kamu jawab salah di mode mana pun akan dikumpulkan di sini.";
  $("wrongBtn").disabled=!n;$("wrongBtn").textContent=n?"Ulang soal salah ("+Math.min(n,10)+" soal)":"Ulang soal salah";
  var got=allCities(),fg=feats().filter(function(x){return x.ok;}).length;
  $("badgeText").textContent=got||fg?got+" dari "+ROUTES.length*15+" kota di "+ROUTES.length+" jalur sudah dilewati, "+fg+" lencana prestasi.":"Satu lencana untuk tiap kota yang berhasil kamu lewati di setiap jalur, ditambah lencana prestasi.";
  seasonTeaser();
  var mb=store.get("miring",0);if(mb)$("miringBtn").textContent="Main lagi (terbaik "+mb+"/10)";
}

/* ---------- rapor additions: practice the weakest category, daily stats, exam trend ---------- */
var renderRaporBase=renderRapor;
renderRapor=function(){
  renderRaporBase();
  var body=$("raporBody"),rows=catRows(),dl=dailyStore(),done=dl.done||{},days=Object.keys(done),add="";
  var weak=rows.filter(function(r){return r.n>=MIN_N;})[0]||rows.slice().sort(function(a,b){return a.p-b.p;})[0];
  if(weak)add+='<div class="rpractice"><p>Latih <b>'+esc(weak.c)+'</b> dengan 10 soal dari kategori ini.</p><button class="btn" type="button" id="raporPractice">Latih '+esc(weak.c)+'</button></div>';
  var n=wrongCount();if(n)add+='<div class="rpractice"><p><b>'+n+'</b> soal masih ada di daftar soal salah.</p><button class="btn" type="button" id="raporWrong">Ulang soal salah</button></div>';
  if(days.length){var tot=0;days.forEach(function(k){tot+=done[k];});
    add+='<h3>Tantangan Harian</h3><p class="rline">Runtunan <b>'+dailyStreak(dl)+'</b> hari · terbaik <b>'+(dl.best||0)+'</b> hari · dimainkan <b>'+days.length+'</b> hari · rata-rata <b>'+(tot/days.length).toFixed(1).replace(".",",")+'</b> dari 5</p>';}
  if(add){var wrap=document.createElement("div");wrap.className="rmore";wrap.innerHTML=add;var h3=body.querySelector("h3");if(h3)body.insertBefore(wrap,h3);else body.appendChild(wrap);}
  var ex=store.get("exams",[]);
  if(ex.length>=2){var list=body.querySelector(".exhist");var fig=document.createElement("figure");fig.className="trend";fig.innerHTML=trendSVG(ex.slice(-10));if(list)body.insertBefore(fig,list);}
  if(n===0&&!rows.length&&!days.length&&!ex.length)$("raporBody").innerHTML='<p>Belum ada catatan. Setelah beberapa kali main, di sini kelihatan kategori yang paling kuat dan yang perlu dilatih.</p>';
  $("raporClear").hidden=!rows.length&&!ex.length;
  var pb=$("raporPractice");if(pb)pb.addEventListener("click",function(){closeDlg("raporDlg");startCat(weak.c);});
  var wb=$("raporWrong");if(wb)wb.addEventListener("click",function(){closeDlg("raporDlg");startWrong();});
};
/* exam totals over time: one hue, thin bars, the latest and the best labelled, the rest on hover */
function trendSVG(ex){
  var W=320,H=132,top=18,bot=22,ph=H-top-bot,n=ex.length,gap=W/n,bw=Math.min(22,gap*0.5),best=0,bi=0;
  ex.forEach(function(x,i){var t=x.w+x.n+x.s;if(t>=best){best=t;bi=i;}});
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Total nilai '+n+' latihan ujian terakhir, dari '+(ex[0].w+ex[0].n+ex[0].s)+' sampai '+(ex[n-1].w+ex[n-1].n+ex[n-1].s)+'. Terbaik '+best+' dari 150.">';
  [0,75,150].forEach(function(v){var y=top+ph-ph*v/150;s+='<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'" class="tg"/>';});
  ex.forEach(function(x,i){
    var t=x.w+x.n+x.s,h=Math.max(2,ph*t/150),cx=gap*i+gap/2,y=top+ph-h,d=new Date(x.d).toLocaleDateString("id-ID",{day:"numeric",month:"short"});
    s+='<g class="tb"><title>'+d+': total '+t+' dari 150, '+(x.pass?"lulus":"belum lulus")+'</title><rect x="'+(cx-gap/2)+'" y="'+top+'" width="'+gap+'" height="'+ph+'" fill="transparent"/><path d="M'+(cx-bw/2)+','+(top+ph)+'V'+(y+4)+'q0,-4 4,-4h'+(bw-8)+'q4,0 4,4V'+(top+ph)+'Z" class="tf"/></g>';
    if(i===n-1||i===bi)s+='<text x="'+cx+'" y="'+(y-5)+'" text-anchor="middle" class="tl">'+t+'</text>';
  });
  s+='<text x="0" y="'+(H-4)+'" class="tx">Lebih lama</text><text x="'+W+'" y="'+(H-4)+'" text-anchor="end" class="tx">Terbaru</text></svg>';
  return s+'<figcaption class="note">Total nilai tiap latihan, dari 150. Garis tengah 75. Daftar lengkapnya di bawah.</figcaption>';
}

/* ---------- settings ---------- */
function applySettings(){
  var r=document.documentElement;
  if(SET.size)r.setAttribute("data-size",String(SET.size));else r.removeAttribute("data-size");
  if(SET.theme==="auto")r.removeAttribute("data-theme");else r.setAttribute("data-theme",SET.theme);
  r.classList.toggle("calm",!!SET.calm);reduced=reducedOS||SET.calm;
}
function syncSettingsForm(){
  [].forEach.call(document.querySelectorAll('input[name="sSize"]'),function(i){i.checked=+i.value===SET.size;});
  [].forEach.call(document.querySelectorAll('input[name="sTheme"]'),function(i){i.checked=i.value===SET.theme;});
  $("sRelax").checked=SET.relax;$("sCalm").checked=SET.calm;$("sAdapt").checked=SET.adapt;$("sMusic").checked=SET.music;[].forEach.call(document.querySelectorAll('input[name="sMusicVol"]'),function(i){i.checked=+i.value===SET.musicVol;});$("sSfx").checked=SET.sfx;$("sTick").checked=SET.tick;$("sDrone").checked=SET.drone;$("sVib").checked=SET.vib;
}
function saveSettings(){
  var sz=document.querySelector('input[name="sSize"]:checked'),th=document.querySelector('input[name="sTheme"]:checked');
  SET.size=sz?+sz.value:0;SET.theme=th?th.value:"auto";
  SET.relax=$("sRelax").checked;SET.calm=$("sCalm").checked;SET.adapt=$("sAdapt").checked;SET.music=$("sMusic").checked;var mv=document.querySelector('input[name="sMusicVol"]:checked');SET.musicVol=mv?+mv.value:1;SET.sfx=$("sSfx").checked;SET.tick=$("sTick").checked;SET.drone=$("sDrone").checked;SET.vib=$("sVib").checked;
  store.set("set",SET);applySettings();
  musSettingsChanged();
  if(!SET.drone)stopDrone();else if(S&&!$("game").hidden&&(S.phase==="answering"||S.phase==="confirm"))startDrone(S.level);
}

/* ---------- small notice at the bottom: new version ready ---------- */
var toastFn=null;
function showToast(text,btn,fn){$("toastText").textContent=text;$("toastBtn").textContent=btn||"";$("toastBtn").hidden=!btn;toastFn=fn||null;$("toast").hidden=false;}
function watchUpdate(reg){
  if(!reg||!navigator.serviceWorker.controller)return;
  var hook=function(w){if(!w)return;w.addEventListener("statechange",function(){if(w.state==="activated")showToast("Versi baru Puncak Nusantara sudah siap.","Muat ulang",function(){location.reload();});});};
  if(reg.installing)hook(reg.installing);
  reg.addEventListener("updatefound",function(){hook(reg.installing);});
}

/* ---------- wiring ---------- */
/* ---------- the wordmark goes home; mid-play it asks first so a stray tap does not end the trip ---------- */
function activeWhat(){
  if(!$("game").hidden&&S&&!(S.phase==="revealed"&&S.history.length&&S.history[S.history.length-1].ok===false))return "Perjalanan ini akan berakhir dan hadiahnya tidak dicatat.";
  if(!$("ff").hidden&&F&&!F.done)return "Babak Jari Tercepat ini akan dibatalkan.";
  if(!$("exam").hidden&&E&&!E.done)return "Latihan ujian ini akan dibatalkan dan jawabanmu tidak dinilai.";
  if(!$("online").hidden&&O&&O.code)return O.phase==="lobby"||O.phase==="end"?"Kamu akan keluar dari ruang duel ini.":"Duel ini masih berjalan. Kalau keluar, skormu tidak dicatat dan lawanmu kembali ke ruang tunggu.";
  if(!$("drill").hidden&&D&&D.kind!=="daily")return D.kind==="duel"?"Duel ini akan dihentikan dan skornya tidak dicatat.":"Sesi ini akan diakhiri. Jawaban yang sudah masuk tetap tercatat di rapor.";
  return "";
}
function goHome(){
  closeDialogs();stopTimer();stopDrone();document.body.classList.remove("tense");
  if(E&&!E.done&&E.timer){clearInterval(E.timer);E.timer=null;}
  if(D)drStopTimer();
  if(O)onClose();
  renderStats();show("start");$("homeLink").focus({preventScroll:true});
}
function homeClick(e){
  e.preventDefault();
  if($("start").hidden===false){window.scrollTo({top:0,behavior:reduced?"auto":"smooth"});return;}
  var msg=activeWhat();
  if(!msg){goHome();return;}
  if(S&&!$("game").hidden)pauseTimer();
  if(E&&!$("exam").hidden)exPause();
  drPause();
  $("leaveBody").textContent=msg;openDlg("leaveDlg");
}

function wireMore(){
  wireMusic();wireOnline();
  $("homeLink").addEventListener("click",homeClick);
  $("leaveYes").addEventListener("click",goHome);
  $("leaveDlg").addEventListener("close",function(){
    if(!$("start").hidden)return;
    if(S&&!$("game").hidden&&(S.phase==="answering"||S.phase==="confirm"))resumeTimer();
    if(E&&!E.done&&!$("exam").hidden&&!anyDlgOpen())exResume();
    drResume();
  });
  if(IMGS.c11){$("dailyImg").src=IMGS.c11;}
  routeUI();
  $("seasonBtn").addEventListener("click",startSeason);
  $("miringBtn").addEventListener("click",startMiring);
  $("creditBtn").addEventListener("click",openCredits);
  [].forEach.call(document.querySelectorAll(".photo-cr"),function(b){b.addEventListener("click",openCredits);});
  $("dailyBtn").addEventListener("click",startDaily);
  ["wrongBtn","wrongBtn2","wrongBtn3"].forEach(function(id){$(id).addEventListener("click",startWrong);});
  $("badgeBtn").addEventListener("click",openBadges);
  $("duelBtn").addEventListener("click",function(){var nm=store.get("duelNames",["",""]);$("duelA").value=nm[0]||playerName();$("duelB").value=nm[1]||"";openDlg("duelDlg");});
  $("duelForm").addEventListener("submit",function(e){e.preventDefault();var a=($("duelA").value||"").trim()||"Pemain 1",b=($("duelB").value||"").trim()||"Pemain 2";if(a===b)b=b+" 2";closeDlg("duelDlg");startDuel(a,b);});
  $("drNext").addEventListener("click",drNext);
  $("drQuit").addEventListener("click",drQuit);
  $("drShare").addEventListener("click",function(){shareFile=null;shareNow(drShareText());});
  $("drAgain").addEventListener("click",drAgain);
  $("drHome").addEventListener("click",function(){renderStats();show("start");});
  $("setBtn").addEventListener("click",function(){syncSettingsForm();openDlg("setDlg");});
  [].forEach.call($("setDlg").querySelectorAll("input"),function(i){i.addEventListener("change",saveSettings);});
  $("toastBtn").addEventListener("click",function(){$("toast").hidden=true;if(toastFn)toastFn();});
  $("toastX").addEventListener("click",function(){$("toast").hidden=true;});
}
