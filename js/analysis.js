import {VARIABLES} from "./data.js";
export function linearImpute(values){
  const out=[...values], valid=[];
  out.forEach((v,i)=>{if(Number.isFinite(v)) valid.push(i)});
  if(!valid.length) return out;
  for(let i=0;i<out.length;i++){
    if(Number.isFinite(out[i])) continue;
    let left=null,right=null;
    for(const j of valid){if(j<i)left=j; if(j>i){right=j;break}}
    if(left!==null&&right!==null){
      const ratio=(i-left)/(right-left);
      out[i]=out[left]+(out[right]-out[left])*ratio;
    }else if(left!==null) out[i]=out[left];
    else out[i]=out[right];
  }
  return out;
}
export function movingAverageImpute(values,radius=3){
  const out=[...values];
  for(let i=0;i<out.length;i++){
    if(Number.isFinite(out[i])) continue;
    const neighbors=[];
    for(let d=1;d<=radius;d++){
      if(i-d>=0&&Number.isFinite(values[i-d]))neighbors.push(values[i-d]);
      if(i+d<values.length&&Number.isFinite(values[i+d]))neighbors.push(values[i+d]);
    }
    if(neighbors.length) out[i]=neighbors.reduce((a,b)=>a+b,0)/neighbors.length;
  }
  return out.map((v,i)=>Number.isFinite(v)?v:linearImpute(values)[i]);
}
function seededRandom(seed){
  let s=seed>>>0;
  return ()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
}
function metric(actual,predicted){
  if(!actual.length)return {rmse:null,mape:null,n:0};
  const errors=actual.map((a,i)=>a-predicted[i]);
  const rmse=Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length);
  const pct=actual.map((a,i)=>Math.abs(a)>1e-9?Math.abs((a-predicted[i])/a)*100:null).filter(Number.isFinite);
  return {rmse,mape:pct.length?pct.reduce((s,v)=>s+v,0)/pct.length:null,n:actual.length,mapeN:pct.length};
}
export function evaluateMethod(rows,variable,method,seed=20261218){
  const original=rows.map(r=>r[variable]);
  const known=original.map((v,i)=>v===null?-1:i).filter(i=>i>=0);
  if(known.length<5)return metric([],[]);
  const rng=seededRandom(seed+variable.length+(method==="moving"?71:0));
  const shuffled=[...known].sort(()=>rng()-.5);
  const holdCount=Math.max(1,Math.round(known.length*.1));
  const hidden=shuffled.slice(0,holdCount);
  const masked=[...original]; hidden.forEach(i=>masked[i]=null);
  const predicted=(method==="linear"?linearImpute(masked):movingAverageImpute(masked));
  return metric(hidden.map(i=>original[i]),hidden.map(i=>predicted[i]));
}
export function evaluateAll(rows){
  const results={linear:{},moving:{}};
  VARIABLES.forEach(v=>{
    results.linear[v]=evaluateMethod(rows,v,"linear");
    results.moving[v]=evaluateMethod(rows,v,"moving");
  });
  return results;
}
export function forecastLinear(values,horizon=4,n=14){
  const valid=values.map((v,i)=>({x:i+1,y:v})).filter(p=>Number.isFinite(p.y)).slice(-n);
  if(valid.length<2)return [];
  const mx=valid.reduce((s,p)=>s+p.x,0)/valid.length;
  const my=valid.reduce((s,p)=>s+p.y,0)/valid.length;
  const slope=valid.reduce((s,p)=>s+(p.x-mx)*(p.y-my),0)/valid.reduce((s,p)=>s+(p.x-mx)**2,0);
  const intercept=my-slope*mx;
  const last=values.length;
  return Array.from({length:horizon},(_,i)=>({day:last+i+1,value:intercept+slope*(last+i+1)}));
}
export function classifyRisk(wt,soilMoisture,rain7){
  if(!Number.isFinite(wt))return {level:"Tidak tersedia",index:null,action:"Periksa kelengkapan data dan lakukan pengukuran lapangan."};
  let index=wt>=-.4?0:wt>=-.6?1:wt>=-.8?2:3;
  const dry=Number.isFinite(soilMoisture)&&soilMoisture<35&&Number.isFinite(rain7)&&rain7<1;
  if(dry)index=Math.min(3,index+1);
  const levels=[
    {level:"Rendah",action:"Jaga kanal dan tutupan vegetasi, serta lanjutkan pemantauan rutin."},
    {level:"Sedang",action:"Periksa kondisi sekat kanal dan tingkatkan pemantauan lapangan."},
    {level:"Tinggi",action:"Koordinasikan patroli dan hindari aktivitas yang dapat memicu api."},
    {level:"Ekstrem",action:"Segera koordinasikan pemeriksaan lapangan dengan petugas berwenang."}
  ];
  return {...levels[index],index,adjusted:dry,baseIndex:wt>=-.4?0:wt>=-.6?1:wt>=-.8?2:3};
}
export function buildAnalysis(rows){
  const missing={},imputed={linear:{},moving:{}};
  VARIABLES.forEach(v=>{
    const vals=rows.map(r=>r[v]);
    missing[v]=vals.filter(x=>x===null).length;
    imputed.linear[v]=linearImpute(vals);
    imputed.moving[v]=movingAverageImpute(vals);
  });
  const wt=imputed.linear["Water Table"];
  const soil=imputed.linear["Soil Moisture"];
  const rain=imputed.linear["Rainfall"];
  const recentRain=rain.slice(-7).reduce((a,b)=>a+b,0);
  const risk=classifyRisk(wt.at(-1),soil.at(-1),recentRain);
  return {missing,imputed,evaluation:evaluateAll(rows),forecast:forecastLinear(wt),risk,recentRain};
}