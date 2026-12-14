function tests(R){
 const assert=(x,m)=>{if(!x)throw Error(m)};
 assert(R.events.length===27&&new Set(R.events.map(e=>e.uf)).size===27,"27 UFs");
 assert(R.events.every(e=>e.stages.length===7&&e.stages.every(s=>s.km>0&&s.gain>0)),"189 stages");
 let s=R.start("RN","duo");
 assert(s.stage===0&&s.sector===0&&s.energy===100,"initial");
 assert(R.ride(s,"invalid")===s,"invalid tactic");
 for(let i=0;i<28;i++)s=R.ride(s,i%4===3?"attack":"steady");
 assert(s.done&&s.history.length===7&&s.rank>=1&&s.rank<=6&&s.times.every(t=>t>0),"full RN duo");
 assert(s.history.every(h=>h.times.length===6&&h.times.every(t=>t>0)),"stage times");
 assert(R.ride(s,"steady")===s,"finished immutability");
 let solo=R.start("RN","solo");for(let i=0;i<4;i++)solo=R.ride(solo,"steady");
 let duo=R.start("RN","duo");for(let i=0;i<4;i++)duo=R.ride(duo,"steady");
 assert(duo.history[0].times[0]>=solo.history[0].times[0],"duo waits for partner");
 let weak=R.start("AM","solo");for(let i=0;i<28;i++)weak=R.ride(weak,"attack");
 assert(weak.energy>=0&&weak.energy<=100&&weak.fatigue>=0&&weak.fatigue<=100,"bounded energy");
 assert(R.points(1)>R.points(2)&&R.points(6)>0,"championship");
 for(const event of R.events){let q=R.start(event.uf,"solo");for(let i=0;i<28;i++)q=R.ride(q,"steady");assert(q.done&&q.history.length===7, "complete "+event.uf);}
 assert(R.start("XX","solo")===null,"unknown state");
}
tests(require('./mtb.js'));
console.log('All MTB tests passed');
