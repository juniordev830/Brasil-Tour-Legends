const assert = require('node:assert/strict');
const R = require('./rules.js');
function checkRules(R){
 const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": "+JSON.stringify(a)+" != "+JSON.stringify(b))};
 eq(R.coefficients,[7,3,3,2,1,4,1,1,3,4,1,1,2,4,4,6,2,3,5,5,2],"21 coefficients");
 eq([R.bonus(1,0),R.bonus(1,1),R.bonus(1,2),R.bonus(1,3),R.bonus(0,0),R.bonus(15,0)],[10,6,4,0,0,0],"bonuses");
 eq([R.finishPoints(4,0),R.finishPoints(3,0),R.finishPoints(2,0),R.finishPoints(5,0),R.finishPoints(15,0),R.finishPoints(0,0)],[70,50,30,20,20,0],"finish points");
 eq([R.sprint(0),R.sprint(6),R.sprint(14),R.sprint(15)],[25,9,1,0],"sprint");
 eq([R.climb("HC",0),R.climb("1",0),R.climb("2",0),R.climb("3",0),R.climb("4",0)],[20,10,5,2,1],"climbs");
 eq([R.cutPercent(1,38),R.cutPercent(1,38.1),R.cutPercent(1,50.1),R.cutPercent(2,46),R.cutPercent(3,44),R.cutPercent(4,31),R.cutPercent(5,36.1),R.cutPercent(6,45),R.cutPercent(7,45)],[5,6,12,17,19,9,19,30,30],"time limits");
 eq(R.timeLimit(15,30,2400),3120,"time trial deadline");
 eq([R.young(2002),R.young(2000)],[true,false],"young riders");
 eq(R.rank([50,40,30],[false,true,false]),[2,0],"exclude eliminated");
 eq(R.teamTime([90,80,100],[0,1,2],[false,false,false]),270,"team sum");
 eq(R.teamTime([90,80,100],[0,1,2],[false,true,false]),null,"team minimum");
}
checkRules(R);
console.log('Regulamento: 11 grupos de verificações passaram.');
