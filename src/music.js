
/* ================= music.js: background music from Indonesian folk songs (WikiDendang recordings, CC BY-SA 4.0) ================= */
/* The songs are fetched only when they play (through the service worker, so a song heard once also plays offline),
   turned into a blob URL so seeking works on every browser, and played quietly behind the game. */
var MUSIC=JSON.parse(document.getElementById("music").textContent);
var MUS={el:null,list:[],i:-1,url:null,want:false,started:false,duck:1};
var MUS_VOL=[0.18,0.32,0.5];
function musicOn(){return MUSIC.length>0&&SET.music&&!muted;}
function musVolume(){return (MUS_VOL[SET.musicVol]||MUS_VOL[1])*MUS.duck;}
function musApply(){if(MUS.el)MUS.el.volume=Math.max(0,Math.min(1,musVolume()));}
function musDuck(v){MUS.duck=v;musApply();}
function musNowUI(){
  var t=MUS.i>=0&&MUSIC[MUS.list[MUS.i]],box=$("nowPlaying");if(!box)return;
  box.hidden=!musicOn()||!t;if(!t)return;
  $("npTitle").textContent=t.title;$("npRegion").textContent=t.region;
}
function musLoad(){
  var t=MUSIC[MUS.list[MUS.i]];if(!t)return;
  fetch(t.file).then(function(r){if(!r.ok)throw 0;return r.blob();}).then(function(b){
    if(MUS.url){try{URL.revokeObjectURL(MUS.url);}catch(e){}}
    MUS.url=URL.createObjectURL(b);MUS.el.src=MUS.url;musApply();
    if(MUS.want&&musicOn()&&!document.hidden){var p=MUS.el.play();if(p&&p.catch)p.catch(function(){});}
    musNowUI();
  }).catch(function(){musNext(true);});
}
var musFails=0;
function musNext(failed){
  if(!MUSIC.length)return;
  if(failed){if(++musFails>=MUSIC.length){musFails=0;return;}}else musFails=0; /* offline and nothing cached: stop trying */
  MUS.i++;if(MUS.i>=MUS.list.length){MUS.list=shuffle(MUS.list.slice());MUS.i=0;}
  musLoad();
}
function musStart(){
  if(!musicOn())return;
  MUS.want=true;
  if(!MUS.el){
    MUS.el=new Audio();MUS.el.preload="auto";
    MUS.el.addEventListener("ended",function(){musNext(false);});
    MUS.list=shuffle(MUSIC.map(function(t,i){return i;}));MUS.i=-1;
  }
  if(!MUS.el.src){musNext(false);return;}
  if(MUS.el.paused&&!document.hidden){var p=MUS.el.play();if(p&&p.catch)p.catch(function(){});}
  musNowUI();
}
function musPause(){if(MUS.el&&!MUS.el.paused)MUS.el.pause();}
function musStop(){MUS.want=false;musPause();musNowUI();}
/* where the music plays: quietly everywhere, a bit softer while a question is open, silent in the exam */
function musScreen(id){
  if(!MUSIC.length)return;
  if(id==="exam"){musPause();return;}
  musDuck(id==="game"||id==="ff"||id==="online"?0.7:1);
  if(MUS.want&&musicOn())musStart();
}
function musSettingsChanged(){
  if(musicOn()){if(MUS.started)musStart();}else musStop();
  musApply();musNowUI();
}
function wireMusic(){
  var row=$("musicRow");if(row)row.hidden=!MUSIC.length;
  if(!MUSIC.length)return;
  /* browsers only allow sound after a tap: start on the first one */
  var first=function(){if(MUS.started)return;MUS.started=true;if(musicOn()&&$("exam").hidden)musStart();};
  document.addEventListener("pointerdown",first,{passive:true});document.addEventListener("keydown",first);
  $("npNext").addEventListener("click",function(){MUS.want=true;MUS.started=true;if(!MUS.el){musStart();return;}musNext(false);});
  document.addEventListener("visibilitychange",function(){if(document.hidden)musPause();else if(MUS.want&&musicOn()&&$("exam").hidden)musStart();});
}
