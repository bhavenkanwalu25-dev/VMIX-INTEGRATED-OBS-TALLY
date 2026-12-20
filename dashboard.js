const STATE_WORD={PROGRAM:"PROGRAM",PREVIEW:"PREVIEW",NOT_LIVE:"NOT LIVE",ATEM_OFFLINE:"ATEM OFFLINE"};
const CONN_WORD={online:"Tuned in",late:"Heartbeat is slow",offline:"Dropped off",never:"Hasn't checked in yet"};
let simBuilt=false, lost=false;

function chip(id,cls){const c=$(id);c.className="chip "+cls}

function render(s){
  lost=false;
  const a=s.atem, sv=s.server, banners=[];
  if(a.source==="simulator") banners.push('<div class="banner sim">SIMULATOR MODE. These tallies are made up for testing. They are not coming from your ATEM.</div>');
  if(sv.restart_needed) banners.push('<div class="banner warn">The server address or port changed. Restart the server on the Wire it up page to use it.</div>');
  Object.entries(s.duplicates).forEach(([inp,ids])=>banners.push(`<div class="banner warn">Input ${inp} is shared by ${ids.join(" and ")}. They'll light up together.</div>`));
  $("banners").innerHTML=banners.join("");

  if(a.online){chip("chipAtem","good");$("atemT").textContent=a.source==="simulator"?"Pretend switcher is up":"Switcher is talking";$("atemS").textContent=(a.ip?a.ip+", ":"")+"tally from M/E "+a.me}
  else{chip("chipAtem","bad");$("atemT").textContent="Switcher is silent";$("atemS").textContent=a.error||"Waiting..."}
  if(sv.running){chip("chipServer","good");$("srvT").textContent="Server is open";$("srvS").textContent="Observers connect to "+sv.ip+" on port "+sv.port}
  else{chip("chipServer","bad");$("srvT").textContent="Server is closed";$("srvS").textContent=sv.error||"Restart it from Wire it up"}
  const n=s.connected_count;
  chip("chipObs",n===6?"gold":(n===0?"bad":"good"));
  $("obsT").textContent=n+" of 6 observers tuned in";
  $("obsS").textContent=n===6?"Everyone showed up.":(n===0?"Nobody has checked in yet.":"Waiting on "+s.observers.filter(o=>o.connection!=="online"&&o.connection!=="late").map(o=>o.id).join(", "));

  const pgm=$("scrPgm"),pvw=$("scrPvw");
  if(a.online){
    pgm.className="screen pgm";pvw.className="screen pvw";
    $("pgmBig").textContent=a.program_label.replace("Input ","");$("pgmNote").textContent=a.program<=40?"Input "+a.program+" is what the world sees.":a.program_label+" is on the air.";
    $("pvwBig").textContent=a.preview_label.replace("Input ","");$("pvwNote").textContent=a.preview===null?"Nothing is lined up yet.":(a.preview<=40?"Input "+a.preview+" is lined up and waiting.":a.preview_label+" is lined up.");
  }else{
    pgm.className="screen dim";pvw.className="screen dim";
    $("pgmBig").textContent="?";$("pvwBig").textContent="?";
    $("pgmNote").textContent="The switcher went quiet, so we won't guess.";$("pvwNote").textContent="Tallies stay on ATEM OFFLINE until it talks again.";
  }

  $("cards").innerHTML=s.observers.map(o=>{
    const gone=o.connection==="offline"||o.connection==="never";
    const cls=gone?"gone":o.state;
    const word=gone?"DISCONNECTED":STATE_WORD[o.state];
    const cam=o.camera_name?`<div class="meta">${esc(o.camera_name)}</div>`:"";
    const would=gone&&a.online?`<div class="meta">It would show ${STATE_WORD[o.state]} right now.</div>`:"";
    const hb=o.age===null?"No heartbeat yet":"Last heartbeat "+ago(o.age);
    return `<article class="card ${cls}">
      <div class="id">${o.id}</div>${cam}
      <div class="st">${word}</div>${would}
      <div class="meta">Watching ATEM input ${o.input}${o.remote_ip?", PC at "+esc(o.remote_ip):(o.pc_label?", PC "+esc(o.pc_label):"")}</div>
      <div class="conn ${o.connection}"><i></i>${CONN_WORD[o.connection]}</div>
      <div class="meta">${hb}</div></article>`}).join("");

  const sim=$("simBox");
  sim.hidden=a.source!=="simulator";
  if(!sim.hidden&&!simBuilt){
    simBuilt=true;
    for(let i=1;i<=40;i++){
      $("simPgm").insertAdjacentHTML("beforeend",`<button class="red" data-p="${i}">On air ${i}</button>`);
      $("simPvw").insertAdjacentHTML("beforeend",`<button data-v="${i}">Up next ${i}</button>`);
    }
    $("simPgm").onclick=e=>{if(e.target.dataset.p)api("/api/sim",{program:+e.target.dataset.p})};
    $("simPvw").onclick=e=>{if(e.target.dataset.v)api("/api/sim",{preview:+e.target.dataset.v})};
    $("simOff").onclick=()=>api("/api/sim",{online:false});
    $("simOn").onclick=()=>api("/api/sim",{online:true});
  }
}

liveStatus(render,()=>{
  if(lost) return; lost=true;
  $("banners").innerHTML='<div class="banner lost">Lost touch with the controller. Trying again every second...</div>';
});
