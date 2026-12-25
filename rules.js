function buildTourRules(){
 const coefficients=[7,3,3,2,1,4,1,1,3,4,1,1,2,4,4,6,2,3,5,5,2];
 const scales={1:[70,50,40,35,30,26,24,22,20,18,16,14,12,10,8,6,4,2],2:[50,30,20,18,16,14,12,10,8,7,6,5,4,3,2],3:[30,25,22,19,17,15,13,11,9,7,6,5,4,3,2],4:[20,17,15,13,11,10,9,8,7,6,5,4,3,2,1]};
 const mountains={HC:[20,15,12,10,8,6,4,2],1:[10,8,6,4,2,1],2:[5,3,2,1],3:[2,1],4:[1]};
 const sprintScale=[25,20,16,14,12,10,9,8,7,6,5,4,3,2,1];
 const road=i=>coefficients[i]<=5;
 const bonus=(i,place)=>road(i)?([10,6,4][place]||0):0;
 const finishPoints=(i,place)=>coefficients[i]===7?0:((scales[Math.min(4,coefficients[i])]||[])[place]||0);
 const sprint=place=>sprintScale[place]||0;
 const climb=(category,place)=>(mountains[category]||[])[place]||0;
 function cutPercent(coefficient,speed){
   if(coefficient===6||coefficient===7)return 30;
   const config={1:[38,2,5,12],2:[37,1,8,18],3:[36,1,11,20],4:[31,1,9,19],5:[29,1,11,19]}[coefficient];
   if(!config||!Number.isFinite(speed)||speed<=0)throw new RangeError("Velocidade ou coeficiente inválido");
   const [start,step,min,max]=config;return Math.min(max,min+Math.max(0,Math.ceil((speed-start)/step)));
 }
 const timeLimit=(i,km,winner)=>Math.floor(winner*(100+cutPercent(coefficients[i],km*3600/winner))/100);
 const young=year=>year>=2001;
 const rank=(times,out)=>times.map((_,i)=>i).filter(i=>!out[i]).sort((a,b)=>times[a]-times[b]||a-b);
 function teamTime(times,ids,out){const valid=ids.filter(i=>!out[i]).map(i=>times[i]).sort((a,b)=>a-b);return valid.length<3?null:valid.slice(0,3).reduce((a,b)=>a+b,0);}
 return {coefficients,road,bonus,finishPoints,sprint,climb,cutPercent,timeLimit,young,rank,teamTime};
}
const TourRules = buildTourRules();
if (typeof module !== 'undefined') module.exports = TourRules;
