const fs = require('node:fs');
const path = require('node:path');
function integration(rules,game){
 const nodes=new Map(),storage=new Map();
 const document={querySelector(s){if(!nodes.has(s))nodes.set(s,{textContent:"",innerHTML:"",style:{},classList:{add(){},toggle(){}},addEventListener(){},append(){}});return nodes.get(s)},querySelectorAll(){return []},createElement(){return {style:{}}}};
 const localStorage={getItem(k){return storage.get(k)||null},setItem(k,v){storage.set(k,v)}};
 const run=(body)=>new Function("document","localStorage",rules+"\n"+game+"\n"+body)(document,localStorage);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const first=run(`startTour(); for(let i=0;i<4;i++)ride("steady"); return {stage:state.stage,bonus:state.result.bonus,provisional:state.provisional,points:state.points};`);
 check(first.stage===0&&first.bonus===0&&first.provisional&&first.points.every(p=>p===0),"Opening TTT");
 const full=run(`nextStage(); for(let s=1;s<21;s++){for(let i=0;i<4;i++)ride(i===3?"attack":"steady");if(state.out[0]||s===20)break;nextStage();} return {stage:state.stage+1,done:state.stageDone,out:state.out[0],points:state.points[0],kom:state.kom[0]};`);
 check(full.stage===21&&full.done&&!full.out&&full.points>0&&full.kom>0,"Complete race after saved stage");
 storage.clear();
 const eliminated=run(`startTour();state.actions=[{score:-1000},{score:-1000},{score:-1000},{score:-1000}];state.sector=4;finishStage();const eliminated=state.out[0]&&state.result.time>state.result.limit&&!getStandings().some(r=>r.player);nextStage();return {eliminated,reset:!state.started&&state.stage===0};`);
 check(eliminated.eliminated&&eliminated.reset,"Time cut and restart");
 return {first,full,eliminated};
}
console.log(integration(fs.readFileSync(path.join(__dirname,'rules.js'),'utf8'),fs.readFileSync(path.join(__dirname,'game.js'),'utf8')));
