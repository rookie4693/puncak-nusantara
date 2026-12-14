
/* ================= online.js: Duel Daring, two phones, one invite code, a small WebSocket server ================= */
var DUEL_URL=/*DUELURL*/"";
var O=null;
function duelUrl(){var u=store.get("duelUrl","");return u||DUEL_URL;}
function okUrl(u){return /^wss:\/\/[a-z0-9.-]+(:\d+)?(\/[\w\/.-]*)?$/i.test(u)||/^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[\w\/.-]*)?$/i.test(u);}
function bankVer(){return hid(BANK.map(function(q){return q.id;}).join(","));}
function onSend(m){if(O&&O.ws&&O.ws.readyState===1)O.ws.send(JSON.stringify(m));}
function onNet(t){var el=$("onNet");el.hidden=!t;el.textContent=t||"";}

function onConnect(first){
  var url=duelUrl(),ws;
  try{ws=new WebSocket(url);}catch(e){onFail("Server duel tidak bisa dihubungi.");return;}
  O.ws=ws;O.opened=false;
  var guard=setTimeout(function(){if(!O||O.ws!==ws||ws.readyState===1)return;try{ws.close();}catch(e){}},8000);
  ws.onopen=function(){clearTimeout(guard);if(!O||O.ws!==ws)return;O.opened=true;O.tries=0;onNet("");ws.send(JSON.stringify(first()));};
  ws.onmessage=function(e){if(!O||O.ws!==ws)return;var m;try{m=JSON.parse(e.data);}catch(x){return;}onMsg(m);};
  ws.onclose=function(){clearTimeout(guard);if(!O||O.ws!==ws||O.quit)return;
    if(!O.code){onFail(O.opened?"Sambungan ke server terputus. Coba lagi.":"Server duel tidak bisa dihubungi. Periksa sinyal, lalu coba lagi.");return;}
    onRetry();
  };
}
function onRetry(){
  if(!O||O.quit)return;
  O.tries=(O.tries||0)+1;
  if(O.tries>12){onNet("Sambungan ke server duel terputus. Kamu bisa keluar dan membuat ruang baru.");return;}
  onNet("Sambungan terputus. Menyambung ulang...");
  clearTimeout(O.rt);O.rt=setTimeout(function(){if(O&&!O.quit)onConnect(function(){return {t:"resume",code:O.code,token:O.token};});},Math.min(5000,700*O.tries));
}
function onFail(msg){
  var inDlg=$("onDlg").open||$("onDlg").hasAttribute("open");
  if(inDlg){$("onErr").textContent=msg;$("onErr").hidden=false;$("onGo").disabled=false;}
  else{onNet(msg);}
  if(O&&!O.code){O.quit=true;try{O.ws.close();}catch(e){}O=null;}
}

function onMsg(m){
  if(m.t==="err"){
    if(m.code==="gone"){O.quit=true;onNet(m.msg);onShowEndless();return;}
    if(!O.code){onFail(m.msg);return;}
    onNet(m.msg);return;
  }
  if(m.t==="state"){
    var fresh=!O.code;
    O.code=m.code;O.token=m.token;O.you=m.you;O.players=m.players;
    if(fresh){closeDlg("onDlg");$("onGo").disabled=false;show("online");}
    if(m.ids)onLoadQs(m.ids);
    if(m.phase==="lobby")onLobby();
    else if(m.phase==="ask"){O.i=m.i;onAsk(m.left,m.mine);}
    else if(m.phase==="reveal"&&m.res){O.i=m.i;if(!O.opts||O.shownI!==m.i)onAsk(0,null);onReveal({res:m.res,players:m.players,last:m.i>=m.n-1,next:3000});}
    else if(m.phase==="end"){O.i=m.i;onEnd();}
    else if(m.phase==="ready")onReady();
    else onBar();
    return;
  }
  if(m.t==="start"){O.players=m.players;if(!onLoadQs(m.ids))return;O.res=[];O.counted={};O.tallied=false;onReady();return;}
  if(m.t==="q"){O.i=m.i;O.players=m.players;onAsk(m.left,null);return;}
  if(m.t==="opp"){O.oppDone=true;onBar();return;}
  if(m.t==="reveal"){onReveal(m);return;}
  if(m.t==="end"){O.players=m.players;onEnd();return;}
  if(m.t==="left"){
    if(m.players)O.players=m.players;
    if(m.gone){onNet(m.name+" keluar dari ruang.");}
    else{onNet(m.name+" terputus. Menunggu dia kembali...");if(O.players[1-O.you])O.players[1-O.you].on=false;}
    onBar();return;
  }
  if(m.t==="back"){O.players=m.players;onNet("");announce(m.name+" tersambung lagi.");onBar();return;}
}
function onLoadQs(ids){
  var qs=ids.map(function(id){return BYID[id];});
  if(qs.some(function(q){return !q;})){onSend({t:"miss"});return false;}
  O.ids=ids;O.qs=qs;return true;
}
function onBar(){
  if(!O||!O.players)return;
  $("onBar").innerHTML=O.players.map(function(p,k){
    var st=!p.on?"terputus":(O.phase==="ask"&&k!==O.you&&O.oppDone?"sudah menjawab":(O.phase==="ask"&&k===O.you&&O.picked!=null?"sudah menjawab":""));
    return '<div class="pl'+(k===O.you?" me":"")+(p.on?"":" off")+'"><span>'+esc(p.name)+(k===O.you?" (kamu)":"")+'</span><b>'+p.score+'</b>'+(st?'<i>'+st+'</i>':'')+'</div>';
  }).join("");
  var me=O.players[O.you];$("onMe").textContent=me?me.score:0;
}
function onPanels(which){$("onBar").hidden=which==="end";$("onLobby").hidden=which!=="lobby";$("onPlay").hidden=which!=="play";$("onEnd").hidden=which!=="end";$("onTime").hidden=which!=="play";}
function onLobby(){
  O.phase="lobby";onStopTimer();onPanels("lobby");
  var two=O.players.length>1,host=O.you===0;
  $("onCount").textContent="Ruang tunggu";$("onCode").textContent=O.code;
  $("onLobbyMsg").textContent=!two?"Kirim kode ini ke temanmu. Dia pilih Duel daring, lalu Masuk pakai kode.":host?O.players[1].name+" sudah masuk. Tekan Mulai duel kalau sudah siap.":"Kamu sudah masuk. Menunggu "+O.players[0].name+" memulai duel.";
  $("onStart").hidden=!(host&&two);$("onInvite").hidden=two;
  onBar();
  announce($("onLobbyMsg").textContent);
}
function onReady(){
  O.phase="ready";onPanels("play");$("onTime").hidden=true;
  $("onCount").textContent="Bersiap";$("onCat").textContent="";$("onCat").className="label";$("onText").textContent="Soal pertama muncul sebentar lagi. Siapkan jempolmu.";
  $("onOpts").innerHTML="";$("onFb").hidden=true;$("onFig").hidden=true;
  O.players.forEach(function(p){p.score=0;p.right=0;});onBar();
  announce("Duel dimulai. Soal pertama muncul sebentar lagi.");
}
function onAsk(left,mine){
  O.phase="ask";O.oppDone=false;O.picked=null;O.shownI=O.i;onPanels("play");
  var q=O.qs[O.i];O.q=q;
  $("onCount").textContent="Soal "+(O.i+1)+" dari "+O.qs.length;
  catChip($("onCat"),q.c,", tingkat "+q.t);qPhoto("on",q);$("onText").textContent=q.q;
  O.opts=shuffle(q.o.map(function(t,k){return {text:t,k:k};}));
  var box=$("onOpts");box.innerHTML="";
  O.opts.forEach(function(o,j){
    var b=document.createElement("button");b.type="button";b.className="ans";
    b.innerHTML='<span class="key" aria-hidden="true">'+KEYS[j]+'</span><span class="txt"></span>';b.querySelector(".txt").textContent=o.text;
    b.setAttribute("aria-label","Jawaban "+KEYS[j]+": "+o.text);b.addEventListener("click",function(){onPick(j);});box.appendChild(b);
  });
  $("onFb").hidden=true;
  if(mine!=null){O.picked=mine;onLockUI();}
  onTimer(left);onBar();
  $("onText").focus({preventScroll:true});window.scrollTo(0,0);
  announce("Soal "+(O.i+1)+". "+q.q);
}
function onTimer(left){
  onStopTimer();O.deadline=Date.now()+left;O.left=-1;
  var tick=function(){
    var s=Math.max(0,Math.ceil((O.deadline-Date.now())/1000)),el=$("onTime");
    if(s!==O.left){O.left=s;el.innerHTML=s+'<small>detik</small>';el.classList.toggle("low",s<=5);el.setAttribute("aria-label","Sisa waktu "+s+" detik");if(s<=5&&s>0&&O.picked==null)SFX.tick();}
    if(s===0){onStopTimer();if(O.picked==null&&O.phase==="ask"){O.picked=-1;onLockUI();}}
  };
  tick();O.timer=setInterval(tick,200);
}
function onStopTimer(){if(O&&O.timer){clearInterval(O.timer);O.timer=null;}}
function onPick(j){
  if(!O||O.phase!=="ask"||O.picked!=null)return;
  var o=O.opts[j];O.picked=o.k;
  onSend({t:"ans",i:O.i,ok:o.k===0,pick:o.k});
  onLockUI();buzz(20);onBar();
}
function onLockUI(){
  var btns=$("onOpts").children;
  for(var j=0;j<btns.length;j++){btns[j].disabled=true;if(O.opts[j].k===O.picked)btns[j].classList.add("mine");}
  if(O.picked===-1)announce("Waktu habis.");else announce("Jawaban terkunci. Menunggu lawan.");
}
function onReveal(m){
  O.phase="reveal";onStopTimer();O.players=m.players;$("onTime").hidden=true;
  var q=O.q,me=m.res[O.you],op=m.res[1-O.you],opp=O.players[1-O.you],btns=$("onOpts").children;
  for(var j=0;j<btns.length;j++){var b=btns[j];b.disabled=true;if(O.opts[j].k===0){b.classList.add("correct");addTag(b,"Benar");}else if(me&&O.opts[j].k===me.pick){b.classList.add("wrong");addTag(b,"Jawabanmu");}}
  var ok=!!(me&&me.ok);
  O.res=O.res||[];O.res[O.i]={q:q,me:me,op:op};
  if(!O.counted)O.counted={};
  if(!O.counted[O.i]){O.counted[O.i]=1;markSeen(q);recordCat(q.c,ok);noteWrong(q,ok);}
  stamp($("onStamp"),ok?"+"+me.pts:me&&me.pick!=null?"Salah":"Waktu habis",ok?"":"bad");
  var oname=opp?opp.name:"Lawan";
  var otxt=!op||op.pick==null?oname+" tidak menjawab.":op.ok?oname+(ok?" juga":"")+" benar, +"+op.pts+".":oname+" memilih "+q.o[op.pick]+".";
  $("onFbTitle").textContent=(ok?"Benar, +"+me.pts+" poin.":me&&me.pick!=null?"Belum tepat.":"Waktu habis.")+" "+otxt;
  $("onFbAnswer").textContent=ok?"":"Jawaban yang benar: "+q.o[0]+".";$("onFbAnswer").hidden=ok;
  $("onFbFact").textContent=q.f;
  $("onNextMsg").textContent=m.last?"Itu soal terakhir. Hasil akhir sebentar lagi.":"Soal berikutnya muncul otomatis.";
  $("onFb").hidden=false;onBar();
  if(ok){SFX.correct();buzz(30);}else{SFX.wrong();buzz([70,50,70]);}
  announce($("onFbTitle").textContent+" "+$("onFbAnswer").textContent);
  $("onFb").scrollIntoView({block:"nearest",behavior:reduced?"auto":"smooth"});
}
function onEnd(){
  O.phase="end";onStopTimer();onPanels("end");$("onNet").hidden=true;
  var me=O.players[O.you],op=O.players[1-O.you],title;
  $("onCount").textContent="Selesai";
  if(!op)title="Duel selesai.";
  else if(me.score===op.score)title="Seri, "+me.score+" lawan "+op.score+".";
  else title=(me.score>op.score?"Kamu menang":op.name+" menang")+", "+Math.max(me.score,op.score)+" lawan "+Math.min(me.score,op.score)+".";
  $("onEndTitle").textContent=title;
  var n=O.qs?O.qs.length:10;
  $("onEndSum").innerHTML='<div class="duelbar">'+O.players.map(function(p,k){return '<div class="pl'+(k===O.you?" me":"")+'"><span>'+esc(p.name)+'</span><b>'+p.score+'</b><small>'+p.right+' dari '+n+' benar</small></div>';}).join("")+'</div>'+(O.you!==0&&op?'<p class="note">'+esc(op.name)+' bisa memulai duel berikutnya di ruang yang sama.</p>':'');
  if(!O.tallied){O.tallied=true;store.set("duels",store.get("duels",0)+1);}
  var r='<h2>Pembahasan</h2>';
  (O.res||[]).forEach(function(h,i){
    if(!h)return;var st=h.me&&h.me.ok?'<span class="r-ok">Benar +'+h.me.pts+'</span>':h.me&&h.me.pick!=null?'<span class="r-bad">Salah: '+esc(h.q.o[h.me.pick])+'</span>':'<span class="r-bad">Tidak menjawab</span>';
    r+='<div class="ritem"><div class="meta"><span>Soal '+(i+1)+'</span><span>'+esc(h.q.c)+' · tingkat '+h.q.t+'</span>'+st+'</div><div><p class="q">'+esc(h.q.q)+'</p><p>Jawaban: <b>'+esc(h.q.o[0])+'</b></p><p class="f">'+esc(h.q.f)+'</p></div></div>';
  });
  $("onReview").innerHTML=r;
  $("onAgain").hidden=O.you!==0||!op;
  SFX.gong();$("onEndTitle").focus({preventScroll:true});announce(title);
}
function onShowEndless(){onStopTimer();$("onStart").hidden=true;}
function onPickQs(){
  var mode=currentMode(),qs=[];
  for(var r=1;r<=5;r++)for(var p=0;p<2;p++){var x=freshest(BANK.filter(function(q){return q.t===r&&qs.indexOf(q)<0&&inMode(q,mode);}),1)[0];if(x)qs.push(x);}
  return qs.map(function(q){return q.id;});
}
function onClose(){
  if(!O)return;O.quit=true;onStopTimer();clearTimeout(O.rt);
  try{if(O.ws&&O.ws.readyState===1)O.ws.send(JSON.stringify({t:"quit"}));O.ws.close();}catch(e){}
  O=null;onNet("");
}
function onInviteText(){return "Ayo duel otak di Puncak Nusantara. Kode ruangku: "+O.code+"\nBuka "+GAME_URL+"?gabung="+O.code;}
function onKindSync(){var j=$("onKindJoin").checked;$("onCodeField").hidden=!j;$("onGo").textContent=j?"Masuk":"Buat ruang";$("onErr").hidden=true;}
function openOnline(code){
  $("onName").value=store.get("onName","")||playerName();
  if(code){$("onKindJoin").checked=true;$("onCodeIn").value=code;}
  onKindSync();$("onGo").disabled=false;openDlg("onDlg");
}
function wireOnline(){
  var q=new URLSearchParams(location.search),du=q.get("duel"),gab=q.get("gabung");
  if(du&&okUrl(du))store.set("duelUrl",du);
  if(du==="off")store.set("duelUrl","");
  var avail=okUrl(duelUrl())&&typeof WebSocket!=="undefined";
  $("onBtn").hidden=!avail;
  if(avail)$("duelText").textContent="Lawan teman di HP ini secara bergantian, atau dari HP masing-masing pakai kode undangan.";
  $("onBtn").addEventListener("click",function(){openOnline("");});
  $("onKindNew").addEventListener("change",onKindSync);$("onKindJoin").addEventListener("change",onKindSync);
  $("onCodeIn").addEventListener("input",function(){var v=this.value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(v!==this.value)this.value=v;});
  $("onForm").addEventListener("submit",function(e){
    e.preventDefault();
    var name=($("onName").value||"").trim()||playerName(),join=$("onKindJoin").checked,code=($("onCodeIn").value||"").trim().toUpperCase();
    if(join&&code.length!==5){$("onErr").textContent="Kode ruang terdiri dari lima huruf atau angka.";$("onErr").hidden=false;$("onCodeIn").focus();return;}
    store.set("onName",name);$("onErr").hidden=true;$("onGo").disabled=true;
    if(O)onClose();
    O={code:"",quit:false};
    onConnect(function(){return join?{t:"join",code:code,name:name,ver:bankVer()}:{t:"create",name:name,ver:bankVer()};});
  });
  $("onDlg").addEventListener("close",function(){if(O&&!O.code)onClose();});
  $("onInvite").addEventListener("click",function(){shareFile=null;shareNow(onInviteText());});
  $("onStart").addEventListener("click",function(){var ids=onPickQs();$("onStart").hidden=true;onSend({t:"start",ids:ids});});
  $("onAgain").addEventListener("click",function(){onSend({t:"again"});});
  $("onShare").addEventListener("click",function(){
    var me=O&&O.players[O.you],op=O&&O.players[1-O.you];if(!me)return;
    shareFile=null;shareNow("Duel daring Puncak Nusantara: "+me.name+" "+me.score+(op?", "+op.name+" "+op.score:"")+". Tantang aku: "+GAME_URL);
  });
  $("onQuit").addEventListener("click",function(){var msg=activeWhat();if(msg){$("leaveBody").textContent=msg;openDlg("leaveDlg");return;}onClose();renderStats();show("start");});
  if(gab&&avail){history.replaceState(null,"",location.pathname);setTimeout(function(){openOnline(gab.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5));},300);}
}
