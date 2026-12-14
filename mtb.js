function createMTB(){
 const data=[
 ["AC","Acre","Norte","Rio Branco","Floresta amazônica",1.15,1.0],
 ["AP","Amapá","Norte","Macapá","Floresta e savana",1.05,1.0],
 ["AM","Amazonas","Norte","Presidente Figueiredo","Floresta úmida",1.25,1.1],
 ["PA","Pará","Norte","Santarém","Floresta e areia",1.15,1.15],
 ["RO","Rondônia","Norte","Ji-Paraná","Floresta e terra",1.1,1.1],
 ["RR","Roraima","Norte","Boa Vista","Lavrado e serras",1.0,1.2],
 ["TO","Tocantins","Norte","Ponte Alta do Tocantins","Cerrado e areia",1.18,1.12],
 ["AL","Alagoas","Nordeste","Piranhas","Caatinga e cânions",1.12,1.25],
 ["BA","Bahia","Nordeste","Lençóis","Chapada Diamantina",1.28,1.55],
 ["CE","Ceará","Nordeste","Guaramiranga","Serra e mata",1.15,1.45],
 ["MA","Maranhão","Nordeste","Barreirinhas","Areia e restinga",1.25,0.8],
 ["PB","Paraíba","Nordeste","Cabaceiras","Cariri e serras",1.2,1.3],
 ["PE","Pernambuco","Nordeste","Triunfo","Sertão e serra",1.2,1.4],
 ["PI","Piauí","Nordeste","São Raimundo Nonato","Caatinga e rochas",1.16,1.25],
 ["RN","Rio Grande do Norte","Nordeste","Martins","Dunas, caatinga e serras",1.15,1.25],
 ["SE","Sergipe","Nordeste","Canindé de São Francisco","Sertão e cânions",1.08,1.2],
 ["DF","Distrito Federal","Centro-Oeste","Brasília","Cerrado e trilhas",1.0,1.1],
 ["GO","Goiás","Centro-Oeste","Pirenópolis","Cerrado e serras",1.15,1.4],
 ["MT","Mato Grosso","Centro-Oeste","Chapada dos Guimarães","Chapada e cerrado",1.16,1.4],
 ["MS","Mato Grosso do Sul","Centro-Oeste","Bonito","Cerrado e calcário",1.06,1.12],
 ["ES","Espírito Santo","Sudeste","Domingos Martins","Montanhas e mata",1.25,1.55],
 ["MG","Minas Gerais","Sudeste","Conceição do Mato Dentro","Espinhaço e rochas",1.3,1.65],
 ["RJ","Rio de Janeiro","Sudeste","Petrópolis","Serra e Mata Atlântica",1.27,1.65],
 ["SP","São Paulo","Sudeste","São Bento do Sapucaí","Mantiqueira",1.22,1.55],
 ["PR","Paraná","Sul","Morretes","Serra do Mar",1.2,1.45],
 ["RS","Rio Grande do Sul","Sul","Cambará do Sul","Campos e cânions",1.16,1.4],
 ["SC","Santa Catarina","Sul","Urubici","Serra catarinense",1.3,1.7]];
 const types=[["Prólogo",22,420],["Maratona",82,1250],["Trilhas técnicas",66,1500],["Etapa rainha",105,2200],["Resistência",88,1350],["Subidas",73,1800],["Final",58,950]];
 const events=data.map(([uf,name,region,base,terrain,technical,alt])=>({uf,name,region,base,terrain,technical,stages:types.map(([title,km,gain],i)=>({title,km:Math.round(km*(0.92+(technical-1)*0.45)),gain:Math.round(gain*alt/10)*10,technical:Math.min(1.6,technical+(i===2?.15:0))}))}));
 const riders=["Você","L. Martins","G. Moreau","T. Ribeiro","M. Duarte","P. Laurent"];
 const profiles=[{id:"allround",name:"Completo",desc:"Equilíbrio em todos os terrenos",climb:1,tech:1,efficiency:1},{id:"climber",name:"Escalador",desc:"Mais rápido em subidas, menor vantagem no plano",climb:1.10,tech:.97,efficiency:1.02},{id:"endurance",name:"Resistência",desc:"Economiza energia em etapas longas",climb:.98,tech:1,efficiency:.80}];
 const rivalProfiles=[profiles[1],profiles[2],profiles[0],profiles[1],profiles[2]];
 const options={save:{speed:0.88,cost:-3},steady:{speed:1,cost:5},attack:{speed:1.13,cost:12}};
 const clamp=(v)=>Math.max(0,Math.min(100,v));
 function start(uf,mode,profile="allround"){if(!events.some(e=>e.uf===uf)||!["solo","duo"].includes(mode)||!profiles.some(p=>p.id===profile))return null;return {uf,mode,profile,stage:0,sector:0,energy:100,fatigue:0,partner:100,elapsed:0,rivalEnergy:rivalProfiles.map(()=>100),rivalFatigue:rivalProfiles.map(()=>0),rivalElapsed:rivalProfiles.map(()=>0),times:riders.map(()=>0),history:[],done:false,rank:null};}
 const hash=(uf,stage,sector)=>((uf.charCodeAt(0)*31+uf.charCodeAt(1)*17+stage*37+sector*13)%101)/101;
 function conditions(s){
  const e=events.find(e=>e.uf===s.uf),st=e.stages[s.stage],r=hash(s.uf,s.stage,s.sector);
  const sectors=["Saída","Trecho técnico","Subida","Chegada"];
  const surface=s.sector===2?"Subida":s.sector===1?(e.region==="Norte"?"Lama":e.region==="Nordeste"?"Pedras e areia":"Trilha técnica"):"Estrada de terra";
  const wet=(e.region==="Norte"||e.region==="Sul"||e.region==="Sudeste")&&r<.40;
  const heat=!wet&&(e.region==="Nordeste"||e.region==="Centro-Oeste")&&r<.65;
  return {surface,weather:wet?"Chuva":heat?"Calor":"Tempo firme",sector:sectors[s.sector],factor:(s.sector===2?1.12:s.sector===1?1.10:.89)*(wet?1.10:1),cost:(heat?1.18:wet?1.08:1)*(s.sector===2?1.12:1),climb:s.sector===2,technical:s.sector===1,km:st.km/4};
 }
 function performance(profile,c,energy,fatigue,choice){
  const affinity=c.climb?profile.climb:c.technical?profile.tech:profile.id==="climber"?.98:1;
  return choice.speed*affinity*Math.max(.53,1-fatigue/200-Math.max(0,40-energy)/110);
 }
 function spend(energy,fatigue,choice,profile,c,technical){
  return [clamp(energy-choice.cost*technical*c.cost*profile.efficiency),clamp(fatigue+Math.max(0,choice.cost)*.93*c.cost*profile.efficiency-(choice.cost<0?5:0))];
 }
 const order=times=>times.map((_,i)=>i).sort((a,b)=>times[a]-times[b]||a-b);
 function ride(s,tactic){
  if(!s||s.done||!Object.hasOwn(options,tactic))return s;
  const e=events.find(e=>e.uf===s.uf),st=e.stages[s.stage],o=options[tactic];
  const n={...s,times:[...s.times],history:[...s.history],rivalEnergy:[...s.rivalEnergy],rivalFatigue:[...s.rivalFatigue],rivalElapsed:[...s.rivalElapsed]};
  const c=conditions(s),profile=profiles.find(p=>p.id===s.profile);
  const base=(st.km/4/(24/st.technical)*3600+st.gain/4*.6)*c.factor;
  const riderSpeed=performance(profile,c,s.energy,s.fatigue,o);
  const partnerSpeed=Math.max(.53,1.02-s.fatigue/230-Math.max(0,30-s.partner)/125);
  const speed=s.mode==="duo"?Math.min(riderSpeed,partnerSpeed):riderSpeed;
  n.elapsed+=Math.round(base/speed);
  [n.energy,n.fatigue]=spend(s.energy,s.fatigue,o,profile,c,st.technical);
  n.partner=clamp(s.partner-(o.cost<0?-4:o.cost*.83*c.cost));
  rivalProfiles.forEach((p,i)=>{
   const energy=s.rivalEnergy[i],fatigue=s.rivalFatigue[i];
   const choice=options[energy<36||fatigue>50?"save":((s.sector===2&&p.id==="climber")||(s.sector===3&&energy>65))?"attack":"steady"];
   const pace=performance(p,c,energy,fatigue,choice)*(0.96+i*.009+hash(s.uf,s.stage,i)*.04);
   n.rivalElapsed[i]+=Math.round(base/pace);
   [n.rivalEnergy[i],n.rivalFatigue[i]]=spend(energy,fatigue,choice,p,c,st.technical);
  });
  n.sector++;
  if(n.sector===4){
    const ts=[n.elapsed,...n.rivalElapsed];
    n.times=n.times.map((v,i)=>v+ts[i]);n.history.push({stage:s.stage+1,times:ts,rank:order(ts).indexOf(0)+1});
    n.rank=order(n.times).indexOf(0)+1;n.elapsed=0;n.rivalElapsed=rivalProfiles.map(()=>0);n.sector=0;
    if(s.stage===6)n.done=true;else{n.stage++;n.energy=clamp(n.energy+24);n.partner=clamp(n.partner+24);n.fatigue=clamp(n.fatigue-20);n.rivalEnergy=n.rivalEnergy.map(v=>clamp(v+24));n.rivalFatigue=n.rivalFatigue.map(v=>clamp(v-20));}
  }
  return n;
 }
 const points=rank=>[100,75,60,45,35,25][rank-1]||0;
 return {events,riders,profiles,start,ride,order,points,conditions};
}
const MTB = createMTB();
if(typeof module!=='undefined')module.exports=MTB;
