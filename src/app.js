(function(){
"use strict";
/* stable id from the text, so adding questions later does not scramble the "already seen" list */
function hid(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
var BANK = JSON.parse(document.getElementById("bank").textContent).map(function(q){ q.id=hid(q.q+"|"+q.o[0]); return q; });
var SIKAP = JSON.parse(document.getElementById("sikap").textContent);
var GAME_URL="https://rookie4693.github.io/puncak-nusantara/";
var FFBANK = JSON.parse(document.getElementById("ffbank").textContent);
var LADDER=[100000,200000,300000,500000,1000000,2000000,4000000,8000000,16000000,32000000,64000000,125000000,250000000,500000000,1000000000];
/* 15 real stops, ordered west to east by longitude; the last stop is the summit itself */
var PLACES=["Sabang","Medan","Bukittinggi","Palembang","Jakarta","Bandung","Yogyakarta","Surabaya","Denpasar","Makassar","Labuan Bajo","Manado","Ambon","Timika","Puncak Jaya"];
var SAFE={5:true,10:true};
var UNLOCK={sw:6,dd:11};
var KEYS=["A","B","C","D"];
/* question paths: "mix" takes everything; the others keep only their categories */
var MODES={hist:{"Sejarah":1,"Kenegaraan":1,"Kebangsaan":1},nalar:{"Nalar":1},kini:{"Ekonomi":1,"Politik":1,"Teknologi":1,"Lingkungan":1,"Sosial":1,"Olahraga":1}};
/* one hue per category, used for the coloured chips */
var CATH={"Logika Miring":300,Sejarah:4,Kenegaraan:225,Kebangsaan:345,Politik:265,Ekonomi:145,Geografi:188,Alam:100,Lingkungan:165,Budaya:285,Seni:320,Bahasa:30,Kuliner:18,Olahraga:48,Teknologi:205,Nalar:250,Sosial:300,Wawasan:225,Sikap:30};
function catChip(el,c,extra){el.textContent=c+(extra||"");el.className="cat";el.style.setProperty("--h",CATH[c]!=null?CATH[c]:190);}
/* city photos (files on the web, data URIs in the artifact) and their credits */
var IMGS=JSON.parse(document.getElementById("imgs").textContent);
var CREDITS=JSON.parse(document.getElementById("credits").textContent);
/* journeys: each route brings its own 15 stops, facts, map points and photos; questions and prizes are shared */
var ROUTES=JSON.parse(document.getElementById("routes").textContent);
var RT=ROUTES[0],IMG=[],CRED=[],CITY=[],GEO=[];
function useRoute(id){
  RT=ROUTES.filter(function(r){return r.id===id;})[0]||ROUTES[0];
  PLACES=RT.places;CITY=RT.city;GEO=RT.geo;
  IMG=RT.img.map(function(n){return IMGS[n]||"";});CRED=RT.img.map(function(n){return CREDITS[n]||null;});
}
var FRIENDS=[
  {id:"ratna",name:"Bu Ratna",role:"Guru sejarah SMA",fields:["Sejarah","Kenegaraan","Kebangsaan","Politik"],color:"#B8172C"},
  {id:"togar",name:"Bang Togar",role:"Pemandu wisata keliling Nusantara",fields:["Geografi","Alam","Kuliner","Olahraga","Lingkungan"],color:"#0A6E7A"},
  {id:"sekar",name:"Mbak Sekar",role:"Penari dan wartawan",fields:["Budaya","Seni","Bahasa","Sosial"],color:"#6C3BD1"},
  {id:"dimas",name:"Mas Dimas",role:"Guru matematika dan ekonomi",fields:["Nalar","Ekonomi","Teknologi"],color:"#17803F"}
];

/* storage, guarded for sandboxed frames */
var store={get:function(k,d){try{var v=localStorage.getItem("pn:"+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
           set:function(k,v){try{localStorage.setItem("pn:"+k,JSON.stringify(v));}catch(e){}}};

/* player settings: text size, theme, relaxed clock, calm motion, and which sounds play */
var SET=(function(){var d={size:0,theme:"auto",relax:false,calm:false,sfx:true,tick:true,drone:true,vib:true,adapt:true,music:true,musicVol:1},s=store.get("set",{});for(var k in s)if(k in d)d[k]=s[k];return d;})();
function $(id){return document.getElementById(id);}
function openDlg(id){var d=$(id);if(typeof d.showModal==="function"){d.showModal();}else{d.setAttribute("open","");d.classList.add("pn-open");document.body.classList.add("pn-modal");var f=d.querySelector("button");if(f)f.focus();}}
function closeDlg(id){var d=typeof id==="string"?$(id):id;if(!d.open&&!d.hasAttribute("open"))return;if(typeof d.close==="function"){d.close();}else{d.removeAttribute("open");d.classList.remove("pn-open");document.body.classList.remove("pn-modal");d.dispatchEvent(new Event("close"));}}
function anyDlgOpen(){return !!document.querySelector("dialog[open]");}
function rp(n){return "Rp"+n.toLocaleString("id-ID");}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function tierOf(level){return Math.ceil(level/3);}
function safePrize(level){return level>10?LADDER[9]:level>5?LADDER[4]:0;}
function heldPrize(level){return level>1?LADDER[level-2]:0;}
function timeFor(level){return SET.relax?0:level<=5?30:level<=10?45:0;}
function inMode(q,mode){return !MODES[mode]||!!MODES[mode][q.c];}
function place(level){return PLACES[level-1];}
function playerName(){return ($("pName").value||"").trim()||"Pendaki";}
function secs(n){return n.toFixed(2).replace(".",",");}
var reducedOS=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches),reduced=reducedOS||SET.calm;

function terbilang(n){
  var s=["","satu","dua","tiga","empat","lima","enam","tujuh","delapan","sembilan","sepuluh","sebelas"];
  function t(n){
    if(n<12)return s[n];
    if(n<20)return t(n-10)+" belas";
    if(n<100)return t(Math.floor(n/10))+" puluh"+(n%10?" "+t(n%10):"");
    if(n<200)return "seratus"+(n-100?" "+t(n-100):"");
    if(n<1000)return t(Math.floor(n/100))+" ratus"+(n%100?" "+t(n%100):"");
    if(n<2000)return "seribu"+(n-1000?" "+t(n-1000):"");
    if(n<1e6)return t(Math.floor(n/1000))+" ribu"+(n%1000?" "+t(n%1000):"");
    if(n<1e9)return t(Math.floor(n/1e6))+" juta"+(n%1e6?" "+t(n%1e6):"");
    return t(Math.floor(n/1e9))+" miliar"+(n%1e9?" "+t(n%1e9):"");
  }
  var w=n===0?"nol rupiah":t(n)+" rupiah";return w.charAt(0).toUpperCase()+w.slice(1);
}
function stamp(el,text,kind){el.textContent=text;el.className="stamp"+(kind?" "+kind:"");if(!reduced){void el.offsetWidth;el.classList.add("drop");}}

/* sound: synthesized, starts only after a user gesture */
var muted=store.get("muted",false),ac=null,drone=null;
function ctx(){
  if(!ac){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C();}
  if(ac.state!=="running"&&ac.resume)ac.resume();return ac;
}
function tone(freq,dur,type,when,vol){
  if(muted||tone.off)return;
  try{
    var a=ctx();if(!a)return;
    var t=a.currentTime+(when||0),o=a.createOscillator(),g=a.createGain();
    o.type=type||"sine";o.frequency.setValueAtTime(freq,t);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.18,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+0.05);
  }catch(e){}
}
/* pentatonic (slendro-like) intervals so the jingles sound closer to gamelan than to a TV game show */
var SFX={
  select:function(){tone(587,.08,"triangle",0,.1);},
  lock:function(){tone(196,.6,"triangle",0,.12);tone(98,.9,"sine",0,.12);},
  correct:function(){[523,587,698,784,1047].forEach(function(f,i){tone(f,.4,"triangle",i*.08,.15);});},
  wrong:function(){tone(233,.5,"sawtooth",0,.1);tone(175,.8,"sawtooth",.25,.1);},
  miss:function(){tone(233,.3,"sawtooth",0,.1);},
  tick:function(){tone(1175,.04,"square",0,.04);},
  life:function(){tone(698,.12,"triangle",0,.12);tone(1047,.2,"triangle",.1,.1);},
  go:function(){[392,523,587].forEach(function(f,i){tone(f,.22,"triangle",i*.08,.14);});},
  gong:function(){tone(98,2.2,"sine",0,.25);tone(196,1.6,"sine",0,.08);tone(147,1.8,"sine",.02,.06);},
  /* sad trombone for Logika Miring: four sliding notes down */
  wah:function(){[392,370,349,262].forEach(function(f,i){tone(f,i===3?.7:.28,"sawtooth",i*.3,.09);});},
  win:function(){[523,587,698,784,1047,784,1047,1397].forEach(function(f,i){tone(f,.45,"triangle",i*.12,.15);});tone(98,2.5,"sine",1,.25);}
};
/* per-type sound switches from the settings: the clock tick has its own, everything else follows "efek suara" */
Object.keys(SFX).forEach(function(k){var f=SFX[k];SFX[k]=function(){if(k==="tick"?!SET.tick:!SET.sfx)return;f();};});
/* tension bed: a low pulsing drone that climbs a little at every stop */
function startDrone(level){
  stopDrone();if(muted||!SET.drone||(typeof musicOn==="function"&&musicOn()))return;
  try{
    var a=ctx();if(!a)return;
    var base=55*Math.pow(2,(level-1)/24),o1=a.createOscillator(),o2=a.createOscillator(),g=a.createGain(),lfo=a.createOscillator(),lg=a.createGain();
    o1.type="triangle";o2.type="sine";o1.frequency.value=base;o2.frequency.value=base*1.5;
    lfo.frequency.value=0.6+level*0.08;lg.gain.value=0.02;
    g.gain.setValueAtTime(0.0001,a.currentTime);g.gain.linearRampToValueAtTime(0.035,a.currentTime+1.2);
    lfo.connect(lg);lg.connect(g.gain);o1.connect(g);o2.connect(g);g.connect(a.destination);
    o1.start();o2.start();lfo.start();drone={o:[o1,o2,lfo],g:g};
  }catch(e){}
}
function stopDrone(){
  if(!drone)return;var d=drone;drone=null;
  try{var t=ac.currentTime;d.g.gain.cancelScheduledValues(t);d.g.gain.setValueAtTime(d.g.gain.value,t);d.g.gain.linearRampToValueAtTime(0,t+0.3);d.o.forEach(function(o){o.stop(t+0.35);});}catch(e){}
}
function setMuted(m){
  muted=m;store.set("muted",m);$("muteBtn").setAttribute("aria-pressed",String(m));$("muteBtn").setAttribute("aria-label",m?"Nyalakan suara":"Matikan suara");$("sndOn").hidden=m;$("sndOff").hidden=!m;
  if(m)stopDrone();else if(S&&!$("game").hidden&&(S.phase==="answering"||S.phase==="confirm"))startDrone(S.level);
  if(typeof musSettingsChanged==="function")musSettingsChanged();
}

/* ---------- fastest finger ---------- */
var F=null;
function startFF(){
  var last=F&&F.item;var pool=FFBANK.filter(function(x){return x!==last;});
  var item=pool[Math.floor(Math.random()*pool.length)];
  F={item:item,opts:shuffle(item.o.map(function(t,i){return {text:t,rank:i};})),seq:[],start:0,timer:null,done:false};
  $("ffTitle").textContent=item.q;$("ffRes").hidden=true;$("ffActions").hidden=false;$("ffHint").hidden=false;
  $("ffTime").firstChild.nodeValue="20,0";$("ffTime").classList.remove("low");
  var box=$("ffOpts");box.innerHTML="";
  F.opts.forEach(function(o,i){
    var b=document.createElement("button");b.type="button";b.className="ans ffopt";
    b.innerHTML='<span class="key" aria-hidden="true">'+KEYS[i]+'</span><span class="txt"></span>';
    b.querySelector(".txt").textContent=o.text;b.setAttribute("aria-label",KEYS[i]+": "+o.text);
    b.addEventListener("click",function(){ffPick(i);});box.appendChild(b);
  });
  ffPaint();show("ff");$("ffTitle").focus({preventScroll:true});SFX.go();
  F.start=performance.now();F.timer=setInterval(ffTick,100);
  announce("Babak Jari Tercepat. "+item.q);
}
function ffTick(){
  var left=Math.max(0,20-(performance.now()-F.start)/1000);
  $("ffTime").firstChild.nodeValue=left.toFixed(1).replace(".",",");
  $("ffTime").classList.toggle("low",left<=5);
  if(left<=0)ffSubmit(true);
}
function ffPick(i){
  if(F.done)return;var at=F.seq.indexOf(i);
  if(at>=0)F.seq.splice(at,1);else if(F.seq.length<4)F.seq.push(i);
  SFX.select();ffPaint();
  if(F.seq.length===4)$("ffSubmit").focus({preventScroll:true});
}
function ffPaint(){
  var btns=$("ffOpts").children;
  for(var i=0;i<btns.length;i++){
    var b=btns[i],o=btns[i].querySelector(".ord"),at=F.seq.indexOf(i);
    if(o)o.remove();b.className="ans ffopt";
    var s=document.createElement("span");s.className="ord";
    if(F.done){b.disabled=true;var rank=F.opts[i].rank;s.textContent=rank+1;b.appendChild(s);b.classList.add(at===rank?"correct":"wrong");}
    else if(at>=0){s.textContent=at+1;b.appendChild(s);b.classList.add("sel");}
    b.setAttribute("aria-pressed",String(at>=0));
  }
  var seq="";for(var k=0;k<4;k++){var v=F.seq[k];seq+='<span class="slot'+(v!=null?" on":"")+'">'+(v!=null?KEYS[v]:k+1)+'</span>';}
  $("ffSeq").innerHTML='<span>Urutanmu</span>'+seq;
  $("ffSubmit").disabled=F.seq.length!==4||F.done;$("ffReset").disabled=!F.seq.length||F.done;
}
function ffSubmit(timedOut){
  if(F.done)return;F.done=true;clearInterval(F.timer);
  var took=(performance.now()-F.start)/1000;
  var ok=!timedOut&&F.seq.length===4&&F.seq.every(function(v,k){return F.opts[v].rank===k;});
  ffPaint();$("ffActions").hidden=true;$("ffHint").hidden=true;
  var right=F.item.o.map(function(t,k){var i=F.opts.findIndex(function(o){return o.rank===k;});return KEYS[i];}).join(", ");
  $("ffRes").hidden=false;
  if(ok){
    var best=store.get("ffBest",0),isBest=!best||took<best;if(isBest)store.set("ffBest",took);
    SFX.correct();buzz(30);stamp($("ffStamp"),"Karcis sah");
    $("ffResTitle").textContent="Benar, "+secs(took)+" detik.";
    $("ffResBody").textContent=(isBest?"Rekor Jari Tercepat baru. ":"")+"Silakan naik, "+playerName()+". Pertanyaan pertama menunggu di "+place(1)+".";
    $("ffGo").textContent="Berangkat dari "+place(1);
  }else{
    SFX.wrong();buzz([70,50,70]);stamp($("ffStamp"),timedOut?"Waktu habis":"Belum tepat","bad");
    $("ffResTitle").textContent=timedOut?"Waktunya habis.":"Urutannya belum tepat.";
    $("ffResBody").textContent="Urutan yang benar: "+right+". Kamu tetap boleh berangkat, atau coba soal lain.";
    $("ffGo").textContent="Tetap berangkat";
  }
  announce($("ffResTitle").textContent+" "+$("ffResBody").textContent);
  $("ffGo").focus({preventScroll:true});
}

/* ---------- main game ---------- */
var S=null;
/* adaptive difficulty: a category answered well (85% or more of at least 8) gets questions one tier higher,
   a category answered poorly (45% or less) one tier lower; prizes and the ladder stay the same */
function adjMap(){
  var m={};if(!SET.adapt)return m;var s=store.get("cat",{});
  for(var c in s){var v=s[c];if(v[1]>=8){var p=v[0]/v[1];m[c]=p>=.85?1:p<=.45?-1:0;}}
  return m;
}
function adjOf(c){return adjMap()[c]||0;}
/* no repeats: every question shown gets a stamp; picks go to never-seen questions first, then the longest-ago seen */
function seenMap(){return store.get("seen2",{});}
function markSeen(q){var m=seenMap(),n=store.get("seenN",0)+1;store.set("seenN",n);m[q.id]=n;store.set("seen2",m);}
function freshest(pool,k){var m=seenMap();return shuffle(pool.slice()).sort(function(a,b){return (m[a.id]||0)-(m[b.id]||0);}).slice(0,k);}
function pickQuestions(mode){
  var picked=[],adj=adjMap();
  for(var lv=1;lv<=15;lv++){
    var t=tierOf(lv);
    var fit=function(q){var a=Math.max(1,Math.min(5,t+(adj[q.c]||0)));return q.t===a;};
    var pool=BANK.filter(function(q){return fit(q)&&picked.indexOf(q)<0&&inMode(q,mode);});
    if(!pool.length)pool=BANK.filter(function(q){return q.t===t&&picked.indexOf(q)<0&&inMode(q,mode);});
    picked.push(freshest(pool,1)[0]);
  }
  return picked;
}
function newGame(mode){
  S={mode:mode,level:1,qs:pickQuestions(mode),used:{fifty:false,poll:false,friend:false,sw:false,dd:false},history:[],phase:"answering",
     opts:null,removed:{},marked:{},sel:-1,timeLeft:0,timerId:null,deadline:0,paused:false,ddActive:false,fiftyHere:false};
  show("game");loadLevel();
}
function show(id){
  keepAwake(id==="game"||id==="ff"||id==="exam"||id==="drill"||id==="online");
  if(id!=="drill")drStopTimer();
  if(typeof musScreen==="function")musScreen(id);
  ["start","ff","game","end","exam","examEnd","drill","drillEnd","online"].forEach(function(s){$(s).hidden=(s!==id);});
  if(id!=="exam"&&E&&E.timer){clearInterval(E.timer);E.timer=null;}
  $("routeOpen").hidden=(id!=="game");$("setBtn").hidden=(id==="game"||id==="drill"||id==="exam"||id==="ff"||id==="online");if(id!=="game"){stopDrone();document.body.classList.remove("tense");}
  if(id!=="ff"&&F&&F.timer)clearInterval(F.timer);
  window.scrollTo(0,0);
}
function hostLine(){
  var lv=S.level,n=playerName(),p=rp(LADDER[lv-1]),c=place(lv);
  if(lv===1)return "Selamat datang di "+RT.first+", "+n+". Pertanyaan pertama, untuk "+p+".";
  if(lv===5)return "Kita sampai di "+c+". Jawab benar, dan "+p+" aman di tanganmu.";
  if(lv===6)return place(5)+" sudah jadi pos aman. Bantuan Ganti Soal sekarang bisa dipakai. Selamat datang di "+c+".";
  if(lv===10)return c+", pos aman kedua. Satu jawaban benar lagi untuk mengunci "+p+".";
  if(lv===11)return "Dari sini tidak ada batas waktu, dan Dua Kali Jawab sudah terbuka. Kita di "+c+".";
  if(lv===14)return c+". "+place(15)+" sudah kelihatan, "+n+". Pertanyaan ini untuk "+p+".";
  if(lv===15)return "Ini dia, pertanyaan terakhir di "+c+". Rp1 miliar.";
  var lines=["Kita singgah di "+c+". Pertanyaan untuk "+p+".","Selamat datang di "+c+", "+n+". Hadiahnya naik jadi "+p+".",c+". Pertanyaan berikutnya, untuk "+p+"."];
  return lines[lv%lines.length];
}
function say(t){$("hostLine").textContent=t;}
function loadLevel(keepHelper){
  var q=S.qs[S.level-1];
  S.opts=shuffle(q.o.map(function(text,i){return {text:text,correct:i===0};}));
  S.removed={};S.marked={};S.sel=-1;S.phase="answering";S.ddActive=false;S.fiftyHere=false;
  catChip($("qCat"),q.c);qPhoto("q",q);markSeen(q);cityNote(S.level);cityPhoto(S.level);$("qText").textContent=q.q;
  $("stPrize").textContent=rp(LADDER[S.level-1]);
  $("stPlace").textContent=place(S.level);
  $("stLevel").textContent="Persinggahan "+S.level+" dari 15"+(SAFE[S.level]?", pos aman":"");
  if(!keepHelper){$("helper").hidden=true;$("helper").innerHTML="";say(hostLine());}
  $("feedback").hidden=true;$("confirm").hidden=true;document.body.classList.remove("tense");
  renderAnswers();renderRoute();renderLifelines();startTimer();startDrone(S.level);
  $("qText").focus({preventScroll:true});
  announce(place(S.level)+", persinggahan "+S.level+", untuk "+rp(LADDER[S.level-1])+". "+q.q);
}
function renderAnswers(){
  var box=$("answers");box.innerHTML="";
  S.opts.forEach(function(o,i){
    var b=document.createElement("button");b.type="button";b.className="ans";b.dataset.i=i;
    b.innerHTML='<span class="key" aria-hidden="true">'+KEYS[i]+'</span><span class="txt"></span>';
    b.querySelector(".txt").textContent=o.text;
    b.setAttribute("aria-label","Jawaban "+KEYS[i]+": "+o.text);
    b.addEventListener("click",function(){choose(i);});
    box.appendChild(b);
  });
  paintAnswers();
}
function paintAnswers(){
  var btns=$("answers").children;
  for(var i=0;i<btns.length;i++){
    var b=btns[i],o=S.opts[i];b.className="ans";var tag=b.querySelector(".tag");if(tag)tag.remove();
    if(S.removed[i]){b.classList.add("gone");b.disabled=true;b.setAttribute("aria-hidden","true");continue;}
    b.removeAttribute("aria-hidden");
    b.disabled=!(S.phase==="answering"||S.phase==="confirm")||!!S.marked[i];
    if(S.marked[i]){b.classList.add("wrong");addTag(b,"Salah");}
    if(S.phase==="confirm"&&S.sel===i)b.classList.add("sel");
    if(S.phase==="locked"&&S.sel===i)b.classList.add("locked");
    if(S.phase==="revealed"||S.phase==="quit"){
      if(o.correct){b.classList.add("correct");addTag(b,"Benar");}
      else if(S.sel===i&&!S.marked[i]){b.classList.add("wrong");addTag(b,"Jawabanmu");}
    }
    b.setAttribute("aria-pressed",String(S.sel===i&&S.phase!=="answering"));
  }
}
function addTag(b,t){var s=document.createElement("span");s.className="tag";s.textContent=t;b.appendChild(s);}

function choose(i){
  if(!(S.phase==="answering"||S.phase==="confirm")||S.removed[i]||S.marked[i])return;
  S.sel=i;S.phase="confirm";SFX.select();
  $("confirmText").textContent="Jawaban terakhir? "+KEYS[i]+", "+S.opts[i].text+".";
  say(S.level>=11?"Kamu yakin? Itu jawaban terakhirmu untuk "+rp(LADDER[S.level-1])+"?":"Jawaban terakhir?");
  $("confirm").hidden=false;paintAnswers();$("lockBtn").focus({preventScroll:true});
  $("confirm").scrollIntoView({block:"nearest",behavior:reduced?"auto":"smooth"});
}
function cancelChoice(){
  if(S.phase!=="confirm")return;
  var i=S.sel;S.sel=-1;S.phase="answering";$("confirm").hidden=true;paintAnswers();say("Silakan pikir lagi, tidak usah buru-buru.");
  var b=$("answers").children[i];if(b)b.focus({preventScroll:true});
}
function lockIn(){
  if(S.phase!=="confirm")return;
  pauseTimer();stopDrone();musDuck(0.25);S.phase="locked";$("confirm").hidden=true;paintAnswers();renderLifelines();SFX.lock();
  document.body.classList.add("tense");
  say("Jawaban "+KEYS[S.sel]+" dikunci. Kita lihat...");
  announce("Jawaban "+KEYS[S.sel]+" dikunci.");
  var wait=S.level<=5?1300:S.level<=10?2100:2900;
  setTimeout(reveal,wait);
}
function reveal(timedOut){
  if(!S||$("game").hidden)return; /* the player went back to the start screen while the answer was locked */
  musDuck(0.7);
  document.body.classList.remove("tense");
  var q=S.qs[S.level-1];
  var correctIdx=S.opts.findIndex(function(o){return o.correct;});
  var ok=!timedOut&&S.sel===correctIdx;
  /* Dua Kali Jawab: the first wrong answer only costs that option */
  if(!ok&&!timedOut&&S.ddActive){
    S.ddActive=false;S.marked[S.sel]=true;S.sel=-1;S.phase="answering";SFX.miss();
    paintAnswers();renderLifelines();resumeTimer();startDrone(S.level);
    var h=$("helper");h.hidden=false;h.innerHTML='<h2>Dua Kali Jawab</h2><p>Jawaban pertama salah. Kamu masih punya satu kesempatan.</p>';
    say("Sayang, bukan itu. Tapi kamu masih punya satu kesempatan.");
    announce("Jawaban pertama salah. Pilih sekali lagi.");
    var first=[].find.call($("answers").children,function(b){return !b.disabled;});if(first)first.focus({preventScroll:true});
    return;
  }
  stopTimer();stopDrone();
  S.phase="revealed";paintAnswers();renderLifelines();
  S.history.push({level:S.level,q:q,picked:timedOut?null:S.opts[S.sel].text,answer:q.o[0],ok:ok,timedOut:!!timedOut});
  recordCat(q.c,ok);noteWrong(q,ok);var newBadge=ok&&earnCity(S.level);
  $("feedback").hidden=false;
  $("fbFact").textContent=q.f;
  if(ok){
    SFX[S.level===15?"win":SAFE[S.level]?"gong":"correct"]();buzz(S.level===15||SAFE[S.level]?[40,60,40]:30);
    stamp($("fbStamp"),S.level===15?"Puncak":SAFE[S.level]?"Pos aman":"Benar");
    $("fbTitle").textContent=S.level===15?"Kamu sampai di "+place(15)+".":(SAFE[S.level]?place(S.level)+" jadi pos aman. "+rp(LADDER[S.level-1])+" terkunci.":"Benar. Hadiahmu sekarang "+rp(LADDER[S.level-1])+".");
    $("fbAnswer").textContent=(S.level===15?"Lima belas pertanyaan, lima belas kota, semuanya benar.":"Berikutnya: "+place(S.level+1)+", untuk "+rp(LADDER[S.level])+".")+(newBadge?" Lencana baru: "+place(S.level)+".":"");
    say(S.level===15?"Luar biasa, "+playerName()+"! Satu miliar rupiah!":"Benar! Kamu baru saja memenangkan "+rp(LADDER[S.level-1])+".");
    $("nextBtn").textContent=S.level===15?"Lihat cek hadiah":"Lanjut ke "+place(S.level+1);
    $("nextBtn").onclick=S.level===15?function(){finish("win",LADDER[14]);}:function(){S.level++;loadLevel();};
  }else{
    SFX.wrong();buzz([70,50,70]);
    stamp($("fbStamp"),timedOut?"Waktu habis":"Salah","bad");
    $("fbTitle").textContent=timedOut?"Waktunya habis.":"Belum tepat.";
    $("fbAnswer").textContent="Jawaban yang benar: "+q.o[0]+".";
    say("Sayang sekali, "+playerName()+". Kamu pulang membawa "+rp(safePrize(S.level))+".");
    $("nextBtn").textContent="Lihat cek hadiah";
    $("nextBtn").onclick=function(){finish(timedOut?"timeout":"wrong",safePrize(S.level));};
  }
  announce($("fbTitle").textContent+" "+$("fbAnswer").textContent);
  renderRoute(ok?S.level:null);
  $("nextBtn").focus({preventScroll:true});
  $("feedback").scrollIntoView({block:"nearest",behavior:reduced?"auto":"smooth"});
}

/* timer */
function startTimer(){
  stopTimer();var total=timeFor(S.level);S.total=total;var el=$("timer");
  if(!total){S.timeLeft=0;$("timerNum").innerHTML='<span class="free">tanpa<br>batas</span>';$("timerArc").style.strokeDashoffset="0";el.classList.remove("low");el.setAttribute("aria-label","Tanpa batas waktu");return;}
  S.timeLeft=total;S.deadline=Date.now()+total*1000;S.paused=false;drawTimer();
  S.timerId=setInterval(tickTimer,200);
}
function tickTimer(){
  if(S.paused)return;
  var left=Math.max(0,Math.ceil((S.deadline-Date.now())/1000));
  if(left!==S.timeLeft){S.timeLeft=left;drawTimer();if(left<=5&&left>0)SFX.tick();if(left===10)announce("Sisa 10 detik.");}
  if(left===0){stopTimer();$("confirm").hidden=true;closeDialogs();reveal(true);}
}
function drawTimer(){
  var frac=S.total?S.timeLeft/S.total:1;$("timerNum").textContent=S.timeLeft;
  $("timerArc").style.strokeDashoffset=String(150.8*(1-frac));
  $("timer").classList.toggle("low",S.timeLeft<=5);
  $("timerArc").style.stroke=S.timeLeft<=5?"var(--merah-text)":"var(--sogan)";
  $("timer").setAttribute("aria-label","Sisa waktu "+S.timeLeft+" detik");
}
function stopTimer(){if(S&&S.timerId){clearInterval(S.timerId);S.timerId=null;}}
function pauseTimer(){if(S.timerId&&!S.paused){S.paused=true;S.pausedLeft=S.deadline-Date.now();}}
function resumeTimer(){if(S.timerId&&S.paused){S.paused=false;S.deadline=Date.now()+S.pausedLeft;}}

/* lifelines */
var LIFE=[["lFifty","fifty","50:50"],["lPoll","poll","Tanya Penonton"],["lFriend","friend","Tanya Kawan"],["lSwitch","sw","Ganti Soal"],["lDouble","dd","Dua Kali Jawab"]];
function renderLifelines(){
  var active=S.phase==="answering"||S.phase==="confirm";
  LIFE.forEach(function(x){
    var b=$(x[0]),key=x[1],used=S.used[key],locked=UNLOCK[key]&&S.level<UNLOCK[key];
    var blocked=(key==="fifty"&&S.ddActive)||(key==="dd"&&S.fiftyHere)||(key==="sw"&&S.ddActive);
    b.disabled=used||locked||!active||blocked;
    b.classList.toggle("used",used);b.classList.toggle("waiting",!!locked);
    var lk=b.querySelector(".lock");if(lk)lk.hidden=!locked;
    b.setAttribute("aria-label",x[2]+(used?", sudah dipakai":locked?", terbuka setelah "+(key==="sw"?place(5):place(10)):blocked?", tidak bisa digabung dengan bantuan yang sedang aktif":""));
  });
  $("lQuit").disabled=!active||S.ddActive;
}
function liveIdx(){var a=[];S.opts.forEach(function(o,i){if(!S.removed[i]&&!S.marked[i])a.push(i);});return a;}
function correctOf(){return S.opts.findIndex(function(o){return o.correct;});}
function useFifty(){
  if(S.used.fifty||S.ddActive)return;S.used.fifty=true;S.fiftyHere=true;SFX.life();
  var wrong=[];S.opts.forEach(function(o,i){if(!o.correct)wrong.push(i);});
  shuffle(wrong).slice(0,2).forEach(function(i){S.removed[i]=true;});
  if(S.removed[S.sel]){S.sel=-1;S.phase="answering";$("confirm").hidden=true;}
  paintAnswers();renderLifelines();
  var left=liveIdx().map(function(i){return KEYS[i];}).join(" dan ");
  say("Dua jawaban yang salah kita buang. Tersisa "+left+".");
  announce("Dua jawaban salah dibuang. Tersisa "+left+".");
  var first=[].find.call($("answers").children,function(b){return !b.disabled;});if(first)first.focus({preventScroll:true});
}
function usePoll(){
  if(S.used.poll)return;S.used.poll=true;SFX.life();
  var t=tierOf(S.level),live=liveIdx(),ci=correctOf();
  var trust=[.95,.85,.7,.55,.45][t-1];
  var others=live.filter(function(i){return i!==ci;});
  var fav=Math.random()<trust||!others.length?ci:others[Math.floor(Math.random()*others.length)];
  var w={};live.forEach(function(i){w[i]=5+Math.random()*20;});
  w[fav]+= live.length===2?40+Math.random()*30:(70-t*6)+Math.random()*25;
  var sum=0;live.forEach(function(i){sum+=w[i];});
  var pct={},tot=0;live.forEach(function(i){pct[i]=Math.round(w[i]/sum*100);tot+=pct[i];});pct[fav]+=100-tot;
  var h=$("helper");h.hidden=false;
  var desc=live.map(function(i){return KEYS[i]+" "+pct[i]+" persen";}).join(", ");
  var html='<h2>Tanya Penonton</h2><div class="poll" role="img" aria-label="'+desc+'">';
  for(var i=0;i<4;i++){var on=live.indexOf(i)>=0;html+='<div class="bar"><b>'+(on?pct[i]+"%":"")+'</b><div class="fill" style="height:0%" data-h="'+(on?pct[i]:0)+'"></div><span>'+KEYS[i]+'</span></div>';}
  h.innerHTML=html+'</div>';
  requestAnimationFrame(function(){requestAnimationFrame(function(){[].forEach.call(h.querySelectorAll(".fill"),function(f){f.style.height=(f.dataset.h*0.8)+"%";});});});
  say("Penonton di studio, silakan pilih. Ini hasilnya.");
  renderLifelines();announce("Hasil tanya penonton: "+desc);
  h.scrollIntoView({block:"nearest",behavior:reduced?"auto":"smooth"});
}
function openFriends(){
  if(S.used.friend)return;pauseTimer();
  var list=$("friendList");list.innerHTML="";
  FRIENDS.forEach(function(f){
    var b=document.createElement("button");b.type="button";b.className="friend";
    b.innerHTML='<span class="av" style="background:'+f.color+'" aria-hidden="true">'+f.name.split(" ")[1][0]+'</span><span><b></b><small></small></span>';
    b.querySelector("b").textContent=f.name;b.querySelector("small").textContent=f.role+". Paham "+f.fields.join(", ").toLowerCase()+".";
    b.addEventListener("click",function(){closeDlg("friendDlg");askFriend(f);});
    list.appendChild(b);
  });
  openDlg("friendDlg");
}
function askFriend(f){
  S.used.friend=true;SFX.life();
  var q=S.qs[S.level-1],t=tierOf(S.level),expert=f.fields.indexOf(q.c)>=0;
  var acc=expert?.9:[.8,.7,.55,.45,.35][t-1];
  var live=liveIdx(),ci=correctOf();
  var others=live.filter(function(i){return i!==ci;});
  var right=Math.random()<acc||!others.length,pick=right?ci:shuffle(others)[0];
  var line;
  if(expert&&right) line="Ini bidang saya. Saya yakin jawabannya "+KEYS[pick]+", "+S.opts[pick].text+".";
  else if(expert) line="Hmm, saya cukup yakin "+KEYS[pick]+", "+S.opts[pick].text+". Tapi coba pikirkan lagi.";
  else line="Waduh, ini di luar bidang saya. Kalau harus menebak, saya pilih "+KEYS[pick]+", "+S.opts[pick].text+".";
  var h=$("helper");h.hidden=false;
  h.innerHTML='<h2>Tanya Kawan</h2><p class="quote"></p><p class="quote-by"></p>';
  h.querySelector(".quote").textContent="“"+line+"”";
  h.querySelector(".quote-by").textContent=f.name+", "+f.role.toLowerCase();
  say("Halo, "+f.name+"? Bang Rizal di sini. "+playerName()+" butuh bantuanmu.");
  renderLifelines();announce(f.name+" berkata: "+line);
  h.scrollIntoView({block:"nearest",behavior:reduced?"auto":"smooth"});
}
function useSwitch(){
  if(S.used.sw||S.level<UNLOCK.sw||S.ddActive)return;
  var old=S.qs[S.level-1];
  var nq=freshest(BANK.filter(function(q){return q.t===old.t&&S.qs.indexOf(q)<0&&inMode(q,S.mode);}),1)[0];
  if(!nq)return;
  S.used.sw=true;SFX.life();
  S.history.push({level:S.level,q:old,picked:null,answer:old.o[0],ok:null,switched:true});
  S.qs[S.level-1]=nq;
  var h=$("helper");h.hidden=false;h.innerHTML='<h2>Ganti Soal</h2><p></p>';
  h.querySelector("p").textContent="Soal diganti. Jawaban soal yang tadi: "+old.o[0]+".";
  say("Baik, soalnya kita ganti. Bantuan yang sudah terpakai tetap terpakai.");
  loadLevel(true);
}
function useDouble(){
  if(S.used.dd||S.level<UNLOCK.dd||S.fiftyHere)return;
  S.used.dd=true;S.ddActive=true;SFX.life();
  if(S.phase==="confirm"){S.sel=-1;S.phase="answering";$("confirm").hidden=true;paintAnswers();}
  var h=$("helper");h.hidden=false;h.innerHTML='<h2>Dua Kali Jawab aktif</h2><p>Kalau jawaban pertamamu salah, kamu boleh menjawab sekali lagi. Selama bantuan ini aktif, kamu tidak bisa turun di pertanyaan ini.</p>';
  say("Dua Kali Jawab aktif. Dua kesempatan, tapi tidak bisa mundur di soal ini.");
  renderLifelines();announce("Dua Kali Jawab aktif.");
}
function openQuit(){
  if(S.ddActive)return;pauseTimer();
  $("quitBody").textContent=S.level>1?"Kamu turun di "+place(S.level-1)+" dan membawa pulang "+rp(heldPrize(S.level))+". Jawaban pertanyaan ini akan ditunjukkan.":"Kamu belum melewati satu kota pun, jadi hadiahnya Rp0.";
  openDlg("quitDlg");
}
function doQuit(){
  closeDlg("quitDlg");stopTimer();stopDrone();
  var q=S.qs[S.level-1];S.sel=-1;S.phase="quit";$("confirm").hidden=true;paintAnswers();renderLifelines();
  S.history.push({level:S.level,q:q,picked:null,answer:q.o[0],ok:null,quit:true});
  $("feedback").hidden=false;stamp($("fbStamp"),"Turun","neutral");
  $("fbTitle").textContent=S.level>1?"Kamu turun di "+place(S.level-1)+".":"Kamu turun sebelum berangkat.";
  $("fbAnswer").textContent="Kalau lanjut, jawaban yang benar: "+q.o[0]+".";
  say("Keputusan yang bijak. "+playerName()+" pulang membawa "+rp(heldPrize(S.level))+".");
  $("fbFact").textContent=q.f;$("nextBtn").textContent="Lihat cek hadiah";
  $("nextBtn").onclick=function(){finish("quit",heldPrize(S.level));};
  $("nextBtn").focus({preventScroll:true});
}
function closeDialogs(){["quitDlg","friendDlg","routeDlg","leaveDlg"].forEach(closeDlg);}

/* route (prize ladder) */
function routeHTML(passed){
  var reached=passed!=null?passed:S.level-1,h='<h2>Rute <small>15 kota</small></h2><ol>';
  for(var lv=15;lv>=1;lv--){
    var cls=[];if(SAFE[lv])cls.push("safe");if(lv<=reached)cls.push("done");if(lv===15)cls.push("top");
    var now=passed==null&&lv===S.level&&(S.phase==="answering"||S.phase==="confirm"||S.phase==="locked");if(now)cls.push("now");
    h+='<li class="'+cls.join(" ")+'"'+(now?' aria-current="step"':'')+'><span class="dot" aria-hidden="true"></span><span class="stop">'+place(lv)+(SAFE[lv]?'<small>pos aman</small>':'')+'</span><span class="amt">'+rp(LADDER[lv-1])+'</span></li>';
  }
  return h+'</ol><p class="legend">Salah jawab: pulang membawa hadiah pos aman terakhir yang sudah dilewati.</p>';
}
function renderRoute(passed){var h=routeHTML(passed);$("routeSide").innerHTML=h;$("routePop").innerHTML=h;}

/* end */
function finish(kind,prize){
  stopTimer();closeDialogs();
  var games=store.get("games",0)+1,best=store.get("best",0);var isBest=prize>best&&prize>0;
  store.set("games",games);if(isBest)store.set("best",prize);
  var answered=S.history.filter(function(h){return !h.switched&&!h.quit;});
  var correct=answered.filter(function(h){return h.ok;}).length;
  var stop=place(S.level);
  var titles={win:"Kamu sampai di "+place(15)+".",wrong:"Perjalanan terhenti di "+stop+".",timeout:"Waktu habis di "+stop+".",quit:S.level>1?"Kamu turun di "+place(S.level-1)+".":"Kamu turun sebelum berangkat."};
  $("endEyebrow").textContent=kind==="win"?"Selamat, "+playerName():"Perjalanan selesai";
  $("endTitle").textContent=titles[kind];
  $("endPrize").textContent=rp(prize);
  $("chName").textContent=playerName();
  $("chWords").textContent=terbilang(prize);
  $("chDate").textContent=new Date().toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});
  stamp($("chStamp"),kind==="win"?"Puncak":prize>0?"Sah":"Nihil",kind==="win"||prize>0?"":"bad");
  var t="";for(var lv=1;lv<=15;lv++){var h=answered[lv-1];if(lv>1)t+="<i></i>";t+='<span class="'+(h?(h.ok?"ok":h.ok===false?"x":""):"")+'"></span>';}
  $("trip").innerHTML=t;
  $("endStats").innerHTML='<span>Benar <b>'+correct+'</b> dari '+answered.length+'</span><span>Rekor <b>'+rp(Math.max(best,prize))+'</b>'+(isBest?' (baru)':'')+'</span><span>Perjalanan ke-<b>'+games+'</b></span>';
  var r='<h2>Catatan perjalanan</h2>';
  S.history.forEach(function(h){
    var st=h.switched?'<span>Soal diganti</span>':h.quit?'<span>Turun di sini</span>':h.ok?'<span class="r-ok">Benar</span>':h.timedOut?'<span class="r-bad">Waktu habis</span>':'<span class="r-bad">Salah: '+esc(h.picked)+'</span>';
    r+='<div class="ritem"><div class="meta"><span>'+place(h.level)+'</span><span>'+rp(LADDER[h.level-1])+' · '+esc(h.q.c)+'</span>'+st+'</div><div><p class="q">'+esc(h.q.q)+'</p><p>Jawaban: <b>'+esc(h.answer)+'</b></p><p class="f">'+esc(h.q.f)+'</p></div></div>';
  });
  $("review").innerHTML=r;reviewFilter($("review"));wrongButtons();
  var usedN=0;for(var k in S.used)if(S.used[k])usedN++;
  S.result={kind:kind,prize:prize,reached:kind==="win"?place(15):kind==="quit"?(S.level>1?place(S.level-1):place(1)):stop,correct:correct,answered:answered.length,lifelines:usedN,trip:answered.map(function(h){return h.ok;})};
  prepareShare();
  show("end");$("endTitle").focus({preventScroll:true});
  if(kind==="win")SFX.win();
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function renderStats(){
  var g=store.get("games",0),b=store.get("best",0),ff=store.get("ffBest",0);
  $("stats").innerHTML=g?'<span>Rekor <b>'+rp(b)+'</b></span>'+(ff?'<span>Jari Tercepat <b>'+secs(ff)+' detik</b></span>':'')+'<span>Sudah berangkat <b>'+g+'</b> kali</span>':'<span>Bank soal: <b>'+BANK.length+'</b> pertanyaan, dari prasasti Yupa sampai deret angka.</span>';
  $("ticketNo").textContent="No. "+String(1000+g+1).slice(-4);
  raporTeaser();moreTeasers();
}
function announce(t){var l=$("live");l.textContent="";setTimeout(function(){l.textContent=t;},30);}
function currentMode(){return document.querySelector('input[name="mode"]:checked').value;}
function begin(e){
  if(e)e.preventDefault();
  store.set("mode",currentMode());store.set("name",($("pName").value||"").trim());store.set("ff",$("ffOn").checked);
  if($("ffOn").checked)startFF();else newGame(currentMode());
}

/* phones: keep the screen on while playing, and pause the clock when the app is in the background (a call, a notification) */
function buzz(p){if(!muted&&SET.vib&&navigator.vibrate){try{navigator.vibrate(p);}catch(e){}}}
var wake=null;
function keepAwake(on){
  try{
    if(on&&!wake&&navigator.wakeLock){navigator.wakeLock.request("screen").then(function(w){wake=w;w.addEventListener("release",function(){wake=null;});}).catch(function(){});}
    if(!on&&wake){wake.release();wake=null;}
  }catch(e){}
}
var hiddenAt=0;
document.addEventListener("visibilitychange",function(){
  var playing=S&&!$("game").hidden&&(S.phase==="answering"||S.phase==="confirm");
  var ffOn=F&&!$("ff").hidden&&!F.done;
  var exOn=E&&!$("exam").hidden&&!E.done;
  if(document.hidden){
    hiddenAt=performance.now();
    if(exOn)exPause();
    drPause();
    if(playing&&!anyDlgOpen())pauseTimer();
    stopDrone();
  }else{
    if(ffOn&&hiddenAt)F.start+=performance.now()-hiddenAt;
    if(exOn&&!anyDlgOpen())exResume();
    drResume();
    if(playing&&!anyDlgOpen()){resumeTimer();startDrone(S.level);}
    if(!$("game").hidden||!$("ff").hidden||!$("exam").hidden||!$("drill").hidden)keepAwake(true);
    hiddenAt=0;
  }
});
document.addEventListener("pointerdown",function(){if(ac&&ac.state!=="running"&&ac.resume)ac.resume();},{passive:true});

/*EXTRA*/

/* wiring */
$("ticket").addEventListener("submit",begin);
$("ffSubmit").addEventListener("click",function(){ffSubmit(false);});
$("ffReset").addEventListener("click",function(){F.seq=[];ffPaint();});
$("ffGo").addEventListener("click",function(){newGame(currentMode());});
$("ffRetry").addEventListener("click",startFF);
$("againBtn").addEventListener("click",function(){if($("ffOn").checked)startFF();else newGame(S.mode);});
$("homeBtn").addEventListener("click",function(){renderStats();show("start");$("pName").focus();});
$("shareBtn").addEventListener("click",function(){shareNow(gameText());});
$("imgBtn").addEventListener("click",showImage);
$("imgDl").addEventListener("click",saveImage);
$("raporBtn").addEventListener("click",openRapor);
$("raporBtn2").addEventListener("click",openRapor);
$("raporClear").addEventListener("click",clearRapor);
$("examBtn").addEventListener("click",startExam);
$("exPrev").addEventListener("click",function(){exGo(E.i-1);});
$("exNext").addEventListener("click",function(){if(E.i===E.items.length-1)openSubmit();else exGo(E.i+1);});
$("exList").addEventListener("click",openExList);
$("exSubmitOpen").addEventListener("click",function(){closeDlg("exListDlg");openSubmit();});
$("exSubmitYes").addEventListener("click",function(){closeDlg("exSubmitDlg");submitExam(false);});
["exListDlg","exSubmitDlg"].forEach(function(id){$(id).addEventListener("close",function(){if(E&&!E.done&&!$("exam").hidden&&!anyDlgOpen())exResume();});});
$("exShare").addEventListener("click",function(){shareNow(examText());});
$("exAgain").addEventListener("click",startExam);
$("exHome").addEventListener("click",function(){renderStats();show("start");});
$("installBtn").addEventListener("click",function(){if(!installEvt)return;installEvt.prompt();installEvt.userChoice.then(function(){installEvt=null;$("installCard").hidden=true;});});
$("lockBtn").addEventListener("click",lockIn);
$("cancelBtn").addEventListener("click",cancelChoice);
$("lFifty").addEventListener("click",useFifty);
$("lPoll").addEventListener("click",usePoll);
$("lFriend").addEventListener("click",openFriends);
$("lSwitch").addEventListener("click",useSwitch);
$("lDouble").addEventListener("click",useDouble);
$("lQuit").addEventListener("click",openQuit);
$("quitYes").addEventListener("click",doQuit);
$("routeOpen").addEventListener("click",function(){openDlg("routeDlg");});
$("muteBtn").addEventListener("click",function(){setMuted(!muted);});
[].forEach.call(document.querySelectorAll("[data-close]"),function(b){b.addEventListener("click",function(){closeDlg(b.closest("dialog"));});});
["quitDlg","friendDlg"].forEach(function(id){$(id).addEventListener("close",function(){if(S&&(S.phase==="answering"||S.phase==="confirm"))resumeTimer();});});
document.addEventListener("keydown",function(e){
  if(anyDlgOpen()&&e.key==="Escape"){var od=document.querySelector("dialog.pn-open");if(od){e.preventDefault();closeDlg(od);}return;}
  if(anyDlgOpen()||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==="INPUT")return;
  var k=e.key.toUpperCase(),i=KEYS.indexOf(k);
  if(!$("ff").hidden&&F&&!F.done&&i>=0){e.preventDefault();ffPick(i);return;}
  if(!$("exam").hidden&&E&&!E.done){
    var xi="ABCDE".indexOf(k);
    if(xi>=0&&xi<E.items[E.i].opts.length){e.preventDefault();exPick(xi);}
    else if(e.key==="ArrowRight"){e.preventDefault();exGo(E.i+1);}
    else if(e.key==="ArrowLeft"){e.preventDefault();exGo(E.i-1);}
    return;
  }
  if(!$("drill").hidden&&D&&D.phase==="ask"&&i>=0){e.preventDefault();drPick(i);return;}
  if(!S||$("game").hidden)return;
  if(i>=0&&(S.phase==="answering"||S.phase==="confirm")){e.preventDefault();choose(i);}
  else if(e.key==="Escape"&&S.phase==="confirm"){e.preventDefault();cancelChoice();}
});
var savedMode=store.get("mode","mix");if(!MODES[savedMode])savedMode="mix";var modeInput=document.querySelector('input[name="mode"][value="'+savedMode+'"]');if(modeInput)modeInput.checked=true;
$("pName").value=store.get("name","");$("ffOn").checked=store.get("ff",true);
useRoute(store.get("route","nusantara"));
setMuted(muted);applySettings();renderStats();
setupInstall();wireMore();
window.__pn={on:function(){return O;},mus:function(){return MUS;},bank:BANK,state:function(){return S;},ff:function(){return F;},exam:function(){return E;},drill:function(){return D;},daily:dailyQuestions,toast:showToast};
})();
