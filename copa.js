(function browser(){
 const $=id=>document.getElementById(id),key="uci-copa-mtb-v1";
 const read=()=>{try{const v=JSON.parse(localStorage.getItem(key));return v&&Array.isArray(v.actions)&&v.actions.length<=28&&v.records&&typeof v.records==="object"?v:null;}catch{return null;}};
 let saved=read(),records=saved?.records||{},selected=saved?.uf||"RN",mode=saved?.mode||"solo",actions=saved?.actions||[],state=actions.length?MTB.start(selected,mode):null;
 if(!MTB.events.some(e=>e.uf===selected))selected="RN";
 if(state)for(const a of actions)state=MTB.ride(state,a);
 const save=()=>{try{localStorage.setItem(key,JSON.stringify({uf:selected,mode,actions,records}));}catch{}};
 const format=t=>{const x=Math.round(t);return [Math.floor(x/3600),Math.floor(x%3600/60),x%60].map(v=>String(v).padStart(2,"0")).join(":");};
 const add=(parent,tag,str)=>{const el=document.createElement(tag);el.textContent=str;parent.append(el);return el;};
 for(const region of new Set(MTB.events.map(e=>e.region))){const el=add($("region"),"option",region);el.value=region;}
 $("mode").value=mode;
 function render(){
  const e=MTB.events.find(v=>v.uf===selected);
  $("events").replaceChildren();
  MTB.events.filter(v=>!$("region").value||v.region===$("region").value).forEach(v=>{const b=add($("events"),"button",v.uf+" · "+v.name);b.type="button";b.setAttribute("aria-pressed",String(v.uf===selected));b.onclick=()=>{if(state&&!state.done&&!confirm("Abandonar o evento em andamento?"))return;selected=v.uf;state=null;actions=[];save();render();};});
  $("event-title").textContent=e.name+" · "+e.base;$("event-desc").textContent=e.terrain+" · circuito fictício";
  $("itinerary").replaceChildren();e.stages.forEach((s,i)=>add($("itinerary"),"li",(i+1)+". "+s.title+" · "+s.km+" km · "+s.gain+" m D+"));
  $("start").disabled=!!state&&!state.done;$("mode").disabled=!!state&&!state.done;$("race").hidden=!state;
  if(state){const st=e.stages[state.stage];$("stage").textContent=state.done?"Ultramaratona concluída":"Etapa "+(state.stage+1)+"/7 · "+st.title;$("terrain").textContent=state.done?e.terrain:st.km+" km · "+st.gain+" m D+ · setor "+(state.sector+1)+"/4";
   $("metrics").replaceChildren();for(const [name,value] of [["Energia",state.energy],["Desgaste",state.fatigue],...(state.mode==="duo"?[["Energia da dupla",state.partner]]:[])]){const l=add($("metrics"),"label",name+" · "+Math.round(value)+"%");const p=document.createElement("progress");p.max=100;p.value=value;l.append(p);}
   $("standings").replaceChildren();MTB.order(state.times).forEach(i=>add($("standings"),"li",MTB.riders[i]+" · "+format(state.times[i])));
   $("status").textContent=state.done?"Posição final: "+state.rank+"º · "+MTB.points(state.rank)+" pontos":state.history.length?"Última etapa: "+state.history.at(-1).rank+"º":"Escolha a tática para o setor.";
  }
  document.querySelectorAll("[data-tactic]").forEach(b=>b.disabled=!state||state.done);
  const rows=MTB.events.map(v=>({e:v,r:records[mode+":"+v.uf]})).filter(v=>Number.isInteger(v.r)&&v.r>=1&&v.r<=6);
  $("championship").textContent=rows.length+"/27 eventos · "+rows.reduce((n,v)=>n+MTB.points(v.r),0)+" pontos ("+mode+")";
  $("completed").replaceChildren();rows.forEach(v=>add($("completed"),"li",v.e.uf+" · "+v.r+"º · "+MTB.points(v.r)+" pts"));
 }
 $("region").onchange=render;$("mode").onchange=()=>{mode=$("mode").value;state=null;actions=[];save();render();};
 $("start").onclick=()=>{state=MTB.start(selected,mode);actions=[];save();render();};
 document.querySelectorAll("[data-tactic]").forEach(b=>b.onclick=()=>{const next=MTB.ride(state,b.dataset.tactic);if(next===state)return;state=next;actions.push(b.dataset.tactic);if(state.done){const k=mode+":"+selected;records[k]=Math.min(records[k]||6,state.rank);}save();render();});
 render();
})();
