const fs=require('node:fs');const path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function browserTest(engine,ui,html){
 const check=(x,m)=>{if(!x)throw Error(m)};
 check(html.includes("<title>Brazil Cycling Legends")&&html.includes('src="mtb.js"')&&!html.includes('src="game.js"'),"National home");
 const missing=[...new Set([...ui.matchAll(/\$\("([^"]+)"\)/g)].map(m=>m[1]))].filter(id=>!html.includes('id="'+id+'"'));check(!missing.length,"Missing "+missing);
 function stub(){return {children:[],value:"",style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(){}}}
 const store=new Map();
 function open(){const nodes=new Map(),buttons=["save","steady","attack"].map(t=>({...stub(),dataset:{tactic:t}}));const document={getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},createElement(){return stub()},querySelectorAll(){return buttons}};const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};new Function("document","localStorage","confirm",engine+"\n"+ui)(document,localStorage,()=>true);return {nodes,buttons};}
 let page=open();page.nodes.get("start").onclick();page=open();check(page.nodes.get("race").hidden===false,"Restore before first sector");
 for(let i=0;i<28;i++)page.buttons[i%4===3?2:1].onclick();
 check(page.nodes.get("career-progress").value===1,"Career progress");check(page.nodes.get("podium").children.length===3,"Podium");check(page.nodes.get("status").textContent.includes("Posição final"),"Finish");check(page.nodes.get("stage-history").children.length===7,"Full stage history");
 page=open();check(page.nodes.get("career-progress").value===1,"Restore career");check(page.nodes.get("elevation").children.length===7,"Stage chart");check(page.nodes.get("stage-history").children.length===7,"Restore stage history");
 page.nodes.get("mode").value="duo";page.nodes.get("mode").onchange();check(page.nodes.get("career-progress").value===0,"Separate modes");page.nodes.get("start").onclick();check(page.nodes.get("metrics").children.length===3,"Partner energy");
 store.set("uci-copa-mtb-v1",JSON.stringify({uf:"RN",mode:"solo",actions:["steady","invalid"],records:{"solo:RN":1},active:true}));
 page=open();check(page.nodes.get("race").hidden===true,"Reject invalid saved tactics");
 store.set("uci-copa-mtb-v1",JSON.stringify({uf:"RN",mode:"solo",actions:[],records:{"solo:RN":99},active:false}));
 page=open();check(page.nodes.get("career-progress").value===0,"Reject invalid saved career result");
 return "National home and simulated DOM: 14 checks passed";
}
console.log(browserTest(read('mtb.js'),read('copa.js'),read('index.html')));
