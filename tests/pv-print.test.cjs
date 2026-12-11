/* Run with: node tests/pv-print.test.cjs. All sales and authentication are synthetic. */
const fs = require("node:fs");
const path = require("node:path");
const SOURCE = fs.readFileSync(path.join(__dirname, "..", "kassa-pv.js"), "utf8");
const assert = require("node:assert/strict");
const vm = require("node:vm");
class Classes {
  constructor() {this.set=new Set();}
  toggle(x,flag) {if(flag===undefined)flag=!this.set.has(x); if(flag)this.add(x);else this.remove(x);}
  add(x) {this.set.add(x);}
  remove(x) {this.set.delete(x);}
  contains(x) {return this.set.has(x);}
}
class El {
  constructor() {this.state={};this.handlers={};this.innerHTML="";this.classList=new Classes();}
  async fire(type) {return this.handlers[type]?.({preventDefault(){}});}
  addEventListener(type, cb){this.handlers[type]=cb;}
  replaceChildren(){this.innerHTML="";}
  showModal(){this.open=true;}
  close(){this.open=false;}
  focus(){}
  reset(){}
  scrollIntoView(){}
}
const fields={};
const doc={body:new El(), getElementById(id){return fields[id]??=new El();}};
doc.body.insertAdjacentHTML=(_position,html)=>{doc.template=html;};
const el=(s)=>doc.getElementById("pv"+s);
const saleRows=[],itemRows=[];
const add=(id, showroom, ts, payment_method, products=1) => {
  saleRows.push({ id,showroom,sold_at:ts,payment_method });
  for(let n=0;n<products;n++)
  itemRows.push({id:id+"-"+String(n).padStart(3,"0"),sale_id:id,product_title:n===0?"ART-"+id:"Detail "+n,quantity:1,unit_price:0.11});
};
for(let n=0;n<230;n++)add("K-"+String(n).padStart(3,"0"),"kortrijk","2026-11-05T13:45:00.000Z","Bancontact");
add("GIFT", "kortrijk", "2026-11-04T11:00:00.000Z","Cadeau klant");
add("OWN", "kortrijk", "2026-11-04T12:00:00.000Z","Eigen gebruik");
add("LOWER-IN", "kortrijk","2026-11-03T23:00:00.000Z","Overschrijving");
add("LOWER-OUT","kortrijk","2026-11-03T22:59:59.999Z","Bancontact");
add("UPPER-IN", "kortrijk","2026-11-05T22:59:59.999Z","Bancontact",210);
add("UPPER-OUT","kortrijk","2026-11-05T23:00:00.000Z",null);
add("OTHER-SHOWROOM","gent","2026-11-05T14:00:00.000Z","Bancontact");
add("DST-IN","kortrijk","2026-03-29T21:59:59.999Z","Bancontact");
add("DST-OUT","kortrijk","2026-03-29T22:00:00.000Z","Bancontact");
const requests=[];
let failNext=false;
let pauseNext=null;
let computeWait=null;
let logouts=0;
function query(table) {
  const request = {table,ops:[],sorts:[],signal:null};
  const b = {select(cols){request.select=cols;return b;}, order(prop, opts){request.sorts.push([prop,opts]);return b;}, 
    lt(prop,v){request.ops.push(r=>r[prop]<v); request.upper=v;return b;}, 
    gte(prop,v){request.ops.push(r=>r[prop]>=v); request.lower=v;return b;},
    range(low,high){request.range=[low,high];return b;}, 
    in(prop,ids){request.ops.push(r=>ids.includes(r[prop]));return b;},
    eq(prop,v){request.ops.push(r=>r[prop]===v);if(prop==="showroom")request.showroom=v;return b;},
    abortSignal(v){request.signal=v;return b;},
    maybeSingle(){return Promise.resolve({data:{user_id:"fixture"}});},
    then(resolve,reject){
      requests.push(request);
      const dataset=table==="showroom_stock_sales"?saleRows:itemRows;
      let rows=dataset.filter(r=>request.ops.every(p=>p(r)));
      rows.sort((a,b)=>{for(const [prop,o] of request.sorts){if(a[prop]===b[prop])continue;return (a[prop]>b[prop]?1:-1)*(o?.ascending===false?-1:1);}return 0;});
      const result=failNext?{error:new Error("mock read error")}:{data:rows.slice(request.range[0],request.range[1]+1)};
      failNext=false;
      if(pauseNext){const release=pauseNext;pauseNext=null;return release.then(()=>resolve(result),reject);}
      return Promise.resolve(result).then(resolve,reject);
    }
  };return b;
}
const handlers={};
const prints=[];
const window={
  supabase:{createClient(){return { auth:{signInWithPassword:async()=>({data:{user:{id:"fixture"}}}),signOut:async()=>{logouts++;}}, from:query };}},
  addEventListener(event,cb){handlers[event]=cb;},
  print(){assert.equal(doc.body.classList.contains("pv-print-active"),true);assert.equal(el("PrintDialog").open,false);prints.push(el("PrintRoot").innerHTML);handlers.afterprint();}
};
const euros=new Intl.NumberFormat("nl-BE",{style:"currency",currency:"EUR"});
const dateFixed=new Date("2026-12-11T13:18:00.000Z");
class TestDate extends Date {constructor(...args){super(...(args.length?args:[dateFixed.valueOf()]));}}
const escapeHtml=s=>String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
vm.runInNewContext(SOURCE, {document:doc,window, els:{app:new El()}, Date:TestDate, Intl, AbortController, setTimeout:()=>123, clearTimeout(){}, SHOWROOMS:{kortrijk:"Kortrijk",gent:"Gent"}, STOCK_BACKEND:{mode:"supabase"}, euro:n=>euros.format(n), escapeHtml}, {filename:"kassa-pv.js"});
const open=()=>el("PrintOpen").fire("click");
const setRange=(from,to)=>{el("PrintFrom").value=from;el("PrintTo").value=to;};
const press=()=>el("PrintForm").fire("submit");
const rc=(table)=>requests.filter(r=>r.table===table);
(async()=>{
  assert.match(doc.template,/Lijst afdrukken/);
  assert.match(doc.template,/aria-haspopup="dialog"/);
  assert.match(doc.template,/id="pvPrintTo" type="date" required/);
  await open(); assert.equal(el("PrintDialog").open,undefined,"Print cannot open before login");
  await doc.getElementById("pvOpenBtn").fire("click");
  el("Password").value="fixture";
  await el("LoginForm").fire("submit");
  el("Showroom").value="kortrijk";
  el("Month").value="2026-11";
  await el("Filters").fire("submit");
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(el("Sales").innerHTML,/ART-UPPER-OUT/);
  assert.doesNotMatch(el("Sales").innerHTML,/ART-K-229/);
  assert.equal(el("Pagination").hidden,false);
  const initialScreen=el("Sales").innerHTML;
  const screenSummary=el("Summary").innerHTML;
  const firstLength=requests.length;
  await open();
  assert.equal(el("PrintFrom").value,"2026-11-01");
  assert.equal(el("PrintTo").value,"2026-11-30");
  assert.equal(el("PrintShowroom").textContent,"Showroom: Kortrijk");
  await press();
  assert.equal(requests.length,firstLength,"reuse deeply loaded matching report");
  const same=prints.at(-1);
  assert.match(same,/Particuliere verkopen/);
  assert.match(same,/ART-K-229/);
  assert.match(same,/Detail 209/);
  assert(!same.includes("OTHER-SHOWROOM"));
  assert(same.includes(screenSummary));
  assert.equal(el("Sales").innerHTML,initialScreen,"screen pagination maintained");
  assert.equal(el("PrintRoot").innerHTML,"","clean up print document after printing");
  await open(); 
  setRange("2026-11-05","2026-11-04");
  await press();
  assert.match(el("PrintStatus").textContent,/einddatum/);
  assert.equal(prints.length,1);
  setRange("2026-11-04","2026-11-05");
  const beforeCustom=requests.length;
  await press();
  assert(requests.length>beforeCustom+3,"both sales and item batches fetched");
  const custom=prints.at(-1);
  assert.match(custom,/ART-LOWER-IN/);
  assert.match(custom,/ART-UPPER-IN/);
  assert.doesNotMatch(custom,/LOWER-OUT|UPPER-OUT|OTHER-SHOWROOM/);
  assert.match(custom,/ART-GIFT/);
  assert.match(custom,/ART-OWN/);
  assert.match(custom,/234 registraties/);
  assert.match(custom,/Totaal verkopen<\/span><strong>€\s*48,51/);
  assert.match(custom,/Aantal verkopen<\/span><strong>232/);
  const customSales=rc("showroom_stock_sales").at(-1);
  assert.equal(customSales.upper,"2026-11-05T23:00:00.000Z");
  assert.equal(customSales.lower,"2026-11-03T23:00:00.000Z");
  assert.equal(customSales.showroom,"kortrijk");
  assert.equal(el("Month").value,"2026-11");
  assert.equal(el("Sales").innerHTML,initialScreen);
  await open();setRange("2026-03-29","2026-03-29");await press();
  const straddle=prints.at(-1);
  assert.match(straddle,/ART-DST-IN/);assert.doesNotMatch(straddle,/DST-OUT/);
  assert.equal(rc("showroom_stock_sales").at(-1).upper,"2026-03-29T22:00:00.000Z");
  assert.equal(rc("showroom_stock_sales").at(-1).lower,"2026-03-28T23:00:00.000Z");
  await open();setRange("2026-11-09","2026-11-09");await press();
  assert.match(el("PrintStatus").textContent,/Geen verkopen/);
  assert.equal(el("PrintDialog").open,true);assert.equal(prints.length,3);
  assert.equal(el("PrintSubmit").disabled,false);
  failNext=true;setRange("2026-12-01","2026-12-04");await press();
  assert.match(el("PrintStatus").textContent,/konden niet geladen/);
  assert.equal(el("PrintSubmit").disabled,false);
  await el("PrintDialog").fire("cancel");assert.equal(el("PrintDialog").open,false);
  await open();setRange("2026-11-04","2026-11-04");
  pauseNext=new Promise(resolve=>computeWait=resolve);
  const waiting=press();
  await Promise.resolve();
  await el("PrintCancel").fire("click");
  computeWait();
  await waiting;
  assert.equal(prints.length,3,"cancelled fetch did not print");
  assert.equal(el("PrintDialog").open,false);
  await el("Close").fire("click");
  assert.equal(el("Overview").hidden,true);
  assert.equal(el("PrintRoot").innerHTML,"");
  assert.equal(logouts,1);
  console.log("PV integration fixture passed: auth, selected month/showroom, printed 230+ sales/200+ item rows, exact totals and gift exclusions, alternate period, Brussels inclusivity + DST, empty/error/reversed dates, cancellation and logout.");
})().catch(err=>{console.error(err.message+"\n"+err.stack.split("\n").slice(1,3).join("\n"));process.exitCode=1;});
