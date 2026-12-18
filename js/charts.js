import {VARIABLES,LABELS} from "./data.js";
let mainChart=null,forecastChart=null;
const colors={"Temperature":"#d58b50","Water Table":"#376c54","Soil Moisture":"#7a9f76","Rainfall":"#719aab"};
export function drawMainChart(rows,variable,linearValues){
  const ctx=document.getElementById("mainChart");
  if(mainChart)mainChart.destroy();
  const labels=rows.map(r=>r.day);
  const original=rows.map(r=>r[variable]);
  const missingPoints=rows.map((r,i)=>r[variable]===null?linearValues[i]:null);
  mainChart=new Chart(ctx,{type:"line",data:{labels,datasets:[
    {label:"Data asli",data:original,borderColor:colors[variable],backgroundColor:colors[variable],pointRadius:2,pointHoverRadius:5,borderWidth:2,tension:.2,spanGaps:false},
    {label:"Hasil imputasi linear",data:linearValues,borderColor:"#d58b50",borderDash:[5,5],pointRadius:0,borderWidth:1.8,tension:.2},
    {label:"Posisi data hilang",data:missingPoints,showLine:false,pointRadius:6,pointStyle:"triangle",backgroundColor:"#d58b50",borderColor:"#fff",borderWidth:1}
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:"index",intersect:false},plugins:{legend:{labels:{usePointStyle:true,boxWidth:7,font:{family:"DM Sans",size:10}}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${c.raw?.y??c.raw??"Data hilang"}`}}},scales:{x:{title:{display:true,text:"Hari"},ticks:{maxTicksLimit:12},grid:{display:false}},y:{title:{display:true,text:LABELS[variable]},grid:{color:"#edf0eb"}}}}});
}
export function drawForecast(rows,forecast){
  const ctx=document.getElementById("forecastChart");
  if(forecastChart)forecastChart.destroy();
  const recent=rows.slice(-14);
  const labels=[...recent.map(r=>`Hari ${r.day}`),...forecast.map(r=>`Hari ${r.day}`)];
  const values=recent.map(r=>r["Water Table"]);
  const lastKnown=values.map((v,i)=>v===null?null:v);
  const forecastValues=Array(Math.max(0,recent.length-1)).fill(null).concat([values.at(-1),...forecast.map(x=>x.value)]);
  forecastChart=new Chart(ctx,{type:"line",data:{labels,datasets:[
    {label:"Pengamatan terakhir",data:lastKnown,borderColor:"#376c54",backgroundColor:"#376c54",pointRadius:3,spanGaps:true,tension:.25},
    {label:"Proyeksi",data:forecastValues,borderColor:"#d58b50",backgroundColor:"#d58b50",borderDash:[5,4],pointRadius:3,spanGaps:true,tension:.25}
  ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{usePointStyle:true,boxWidth:7,font:{size:10}}}},scales:{x:{ticks:{maxTicksLimit:8},grid:{display:false}},y:{title:{display:true,text:"Water Table"},grid:{color:"#edf0eb"}}}}});
}