function depthTests(R){
 const ok=(x,m)=>{if(!x)throw Error(m)};
 ok(R.profiles.length===3,"three specialties");
 let s=R.start("RN","solo","climber");ok(s.profile==="climber","selected specialty");
 ok(R.start("RN","solo","bogus")===null,"unknown specialty");
 const cond=R.conditions(s);ok(cond.surface&&cond.weather&&cond.sector,"conditions available");
 ok(JSON.stringify(cond)===JSON.stringify(R.conditions(s)),"deterministic weather");
 ok(R.events.every(e=>e.stages.every((_,i)=>{const c=R.conditions({...R.start(e.uf,"solo"),stage:i});return c.factor>0&&c.cost>0;})),"conditions for 189 stages");
 const attack=R.ride(s,"attack"),save=R.ride(s,"save");
 ok(attack.elapsed<save.elapsed&&attack.energy<save.energy,"attack trades energy for time");
 ok(s.sector===0&&s.energy===100,"immutable start");
 ok(JSON.stringify(attack)===JSON.stringify(R.ride(s,"attack")),"deterministic action replay");
 ok(JSON.stringify(R.ride(s,"attack").rivalElapsed)===JSON.stringify(R.ride(s,"save").rivalElapsed),"rivals independent of player tactic");
 const p=R.start("RN","solo","endurance");ok(R.ride(p,"steady").energy>R.ride(s,"steady").energy,"endurance economy");
 const finish=(uf,mode,profile,pattern)=>{let v=R.start(uf,mode,profile);for(let i=0;i<28;i++)v=R.ride(v,pattern[i%pattern.length]);return v;};
 for(const e of R.events)for(const mode of ["solo","duo"]){const v=finish(e.uf,mode,"allround",["save","steady","steady","attack"]);ok(v.done&&v.history.length===7&&v.times.every(t=>Number.isFinite(t)&&t>0)&&v.energy>=0&&v.energy<=100,"complete "+e.uf+" "+mode);}
 const aggressive=finish("RN","solo","allround",["attack"]),balanced=finish("RN","solo","allround",["save","steady","steady","attack"]);ok(balanced.times[0]<aggressive.times[0],"balanced tactics beat all-out RN");
 return "Race depth: deterministic replay, profiles, conditions, tactics and 54 full events passed";
}
console.log(depthTests(require('./mtb.js')));
