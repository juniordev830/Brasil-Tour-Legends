(function browser(){
 const $=id=>document.getElementById(id),key="uci-copa-mtb-v1";
 let storageWarning="";
 const read=()=>{
  try{
   const v=JSON.parse(localStorage.getItem(key));
   if(!v||typeof v!=="object"||Array.isArray(v))return null;
   const records={};
   // Keep independently valid standings even if the active race cannot resume.
   for(const category of ["solo","duo"])for(const event of MTB.events){
    const k=category+":"+event.uf,rank=v.records?.[k];
    if(Number.isInteger(rank)&&rank>=1&&rank<=6)records[k]=rank;
   }
   const uf=v.uf??"RN",mode=v.mode??"solo",profile=v.profile??"allround";
   const knownUf=MTB.events.some(e=>e.uf===uf),knownMode=["solo","duo"].includes(mode);
   const knownProfile=MTB.profiles.some(p=>p.id===profile);
   const validActions=Array.isArray(v.actions)&&v.actions.length<=28&&
     v.actions.every(a=>["save","steady","attack"].includes(a));
   const resumable=knownUf&&knownMode&&knownProfile&&validActions;
   return {uf:knownUf?uf:"RN",mode:knownMode?mode:"solo",profile:knownProfile?profile:"allround",
    actions:resumable?v.actions:[],records,active:resumable&&(v.active===true||v.actions.length>0),
    recovered:!resumable&&(v.active===true||Array.isArray(v.actions)&&v.actions.length>0)};
  }catch{storageWarning="Não foi possível carregar a partida salva.";return null;}
 };
 let saved=read(),records=saved?.records||{},selected=saved?.uf||"RN",mode=saved?.mode||"solo",profile=saved?.profile||"allround",actions=saved?.actions||[],state=saved?.active?MTB.start(selected,mode,profile):null,recovered=!!saved?.recovered;
 if(state)for(const a of actions)state=MTB.ride(state,a);
 const save=()=>{try{localStorage.setItem(key,JSON.stringify({uf:selected,mode,profile,actions,records,active:!!state}));storageWarning="";}catch{storageWarning="Não foi possível salvar o progresso. Você pode continuar, mas não feche nem recarregue a página enquanto o aviso estiver visível.";}};
 const format=t=>{const x=Math.round(t);return [Math.floor(x/3600),Math.floor(x%3600/60),x%60].map(v=>String(v).padStart(2,"0")).join(":");};
 const add=(parent,tag,str)=>{const el=document.createElement(tag);el.textContent=str;parent.append(el);return el;};
 for(const region of new Set(MTB.events.map(e=>e.region))){const el=add($("region"),"option",region);el.value=region;}
 $("mode").value=mode;for(const p of MTB.profiles){const el=add($("profile"),"option",p.name);el.value=p.id;}$("profile").value=profile;
 function render(){
  const warning=$("storage-warning");warning.textContent=storageWarning;warning.hidden=!storageWarning;
  const e=MTB.events.find(v=>v.uf===selected);
  const eventList=$("events");
  const focusUf=document.activeElement?.parentElement===eventList?document.activeElement.dataset.uf:null;
  eventList.replaceChildren();
  MTB.events.filter(v=>!$("region").value||v.region===$("region").value).forEach(v=>{const b=add($("events"),"button",v.uf+" · "+v.name);b.type="button";b.dataset.uf=v.uf;b.setAttribute("aria-pressed",String(v.uf===selected));b.onclick=()=>{if(v.uf===selected)return;if(state&&!state.done&&!confirm("Abandonar o evento em andamento?"))return;selected=v.uf;state=null;actions=[];save();render();};if(v.uf===focusUf)b.focus({preventScroll:true});});
  const atlas = $("current-atlas");
  if (atlas) atlas.href = state ? "atlas.html?stage=" + e.uf.toLowerCase() + "-0" + (state.stage + 1) + "#atlas" : "atlas.html?uf=" + e.uf + "#atlas";
  $("event-title").textContent=e.name+" · "+e.base;$("event-desc").textContent=e.terrain+" · circuito fictício"+(recovered?" · Partida salva inválida; recordes válidos preservados.":"");
  $("event-stats").textContent=e.stages.reduce((sum,s)=>sum+s.km,0)+" km · "+e.stages.reduce((sum,s)=>sum+s.gain,0)+" m D+ · 7 etapas";
  $("elevation").replaceChildren();const maxGain=Math.max(...e.stages.map(s=>s.gain));e.stages.forEach((s,i)=>{const col=add($("elevation"),"div","");const bar=add(col,"span","");bar.style.height=(s.gain/maxGain*100)+"%";bar.title=s.gain+" m D+";add(col,"small",String(i+1));});
  $("itinerary").replaceChildren();e.stages.forEach((s,i)=>add($("itinerary"),"li",(i+1)+". "+s.title+" · "+s.km+" km · "+s.gain+" m D+"));
  $("abandon").hidden=!state||state.done;$("start").disabled=!!state&&!state.done;$("mode").disabled=!!state&&!state.done;$("race").hidden=!state;$("profile").disabled=!!state&&!state.done;$("profile-desc").textContent=MTB.profiles.find(p=>p.id===profile).desc;
  if(state){const st=e.stages[state.stage];$("stage").textContent=state.done?"Ultramaratona concluída":"Etapa "+(state.stage+1)+"/7 · "+st.title;$("terrain").textContent=state.done?e.terrain:st.km+" km · "+st.gain+" m D+ · setor "+(state.sector+1)+"/4";
   const c=MTB.conditions(state);$("conditions").textContent=state.done?"Prova encerrada":c.sector+" · "+c.surface+" · "+c.weather;$("race-clock").textContent=format(state.times[0]+state.elapsed);$("sector-track").replaceChildren();for(let i=0;i<4;i++){const dot=add($("sector-track"),"span",String(i+1));dot.className=state.done||i<state.sector?"complete":i===state.sector?"current":"";}
   $("metrics").replaceChildren();for(const [name,value] of [["Energia",state.energy],["Desgaste",state.fatigue],...(state.mode==="duo"?[["Energia da dupla",state.partner]]:[])]){const l=add($("metrics"),"label",name+" · "+Math.round(value)+"%");const p=document.createElement("progress");p.max=100;p.value=value;l.append(p);}
   $("standings").replaceChildren();MTB.order(state.times).forEach(i=>add($("standings"),"li",MTB.riders[i]+" · "+format(state.times[i])));
   $("podium").replaceChildren();const latest=state.history.at(-1);if(latest){MTB.order(latest.times).slice(0,3).forEach(i=>add($("podium"),"li",MTB.riders[i]+" · "+format(latest.times[i])));}else add($("podium"),"li","Aguardando chegada");
   $("status").textContent=state.done?"Posição final: "+state.rank+"º · "+MTB.points(state.rank)+" pontos":state.history.length?"Última etapa: "+state.history.at(-1).rank+"º":"Escolha a tática para o setor.";
  }
  document.querySelectorAll("[data-tactic]").forEach(b=>b.disabled=!state||state.done);
  const rows=MTB.events.map(v=>({e:v,r:records[mode+":"+v.uf]})).filter(v=>Number.isInteger(v.r)&&v.r>=1&&v.r<=6);
  $("championship").textContent=rows.length+"/27 eventos · "+rows.reduce((n,v)=>n+MTB.points(v.r),0)+" pontos ("+mode+")";
  $("career-progress").value=rows.length;$("completed").replaceChildren();rows.forEach(v=>add($("completed"),"li",v.e.uf+" · "+v.r+"º · "+MTB.points(v.r)+" pts"));
 }
 $("region").onchange=render;$("mode").onchange=()=>{mode=$("mode").value;state=null;actions=[];save();render();};
 $("profile").onchange=()=>{profile=$("profile").value;state=null;actions=[];save();render();};
 $("start").onclick=()=>{state=MTB.start(selected,mode,profile);actions=[];recovered=false;save();render();};
 $("abandon").onclick=()=>{if(!state||state.done||!confirm("Abandonar o evento em andamento?"))return;state=null;actions=[];recovered=false;save();render();$("start").focus();};
 document.querySelectorAll("[data-tactic]").forEach(b=>b.onclick=()=>{const next=MTB.ride(state,b.dataset.tactic);if(next===state)return;state=next;actions.push(b.dataset.tactic);if(state.done){const k=mode+":"+selected;records[k]=Math.min(records[k]||6,state.rank);}save();render();});
 render();
})();
