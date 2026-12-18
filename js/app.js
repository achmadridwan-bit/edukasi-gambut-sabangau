import {loadDataset,VARIABLES,LABELS,countMissing} from "./data.js";
import {buildAnalysis} from "./analysis.js";
import {drawMainChart,drawForecast} from "./charts.js";
import {initQuiz} from "./quiz.js";
const $=id=>document.getElementById(id);
let rows=[],analysis,page=0;
const PAGE_SIZE=12;
const fmt=(v,d=3)=>Number.isFinite(v)?v.toFixed(d):"—";
function renderTable(){
  const start=page*PAGE_SIZE,subset=rows.slice(start,start+PAGE_SIZE);
  $("dataTable").innerHTML=subset.map(r=>`<tr><td>${r.day}</td>${VARIABLES.map(v=>`<td class="${r[v]===null?"missing-cell":""}">${r[v]===null?"Data hilang":fmt(r[v],v==="Temperature"?1:4)}</td>`).join("")}</tr>`).join("");
  $("pageInfo").textContent=`Halaman ${page+1} dari ${Math.ceil(rows.length/PAGE_SIZE)}`;
  $("prevPage").disabled=page===0;$("nextPage").disabled=(page+1)*PAGE_SIZE>=rows.length;
}
function renderMetrics(){
  const variables=VARIABLES;
  $("metricsTable").innerHTML=`<div class="table-scroll"><table><thead><tr><th>Variabel</th><th>RMSE Linear</th><th>RMSE Rata-rata</th><th>MAPE Linear</th><th>MAPE Rata-rata</th></tr></thead><tbody>${variables.map(v=>{
    const l=analysis.evaluation.linear[v],m=analysis.evaluation.moving[v];
    return `<tr><td>${LABELS[v]}</td><td>${fmt(l.rmse,4)}</td><td>${fmt(m.rmse,4)}</td><td>${l.mape===null?"—":fmt(l.mape,2)+"%"}</td><td>${m.mape===null?"—":fmt(m.mape,2)+"%"}</td></tr>`;
  }).join("")}</tbody></table></div><p class="metric-detail">Nilai dihitung dari sekitar 10% data valid yang disembunyikan secara acak dengan seed tetap. MAPE diabaikan untuk nilai aktual nol.</p>`;
}
function renderAnalysis(){
  const total=Object.values(analysis.missing).reduce((a,b)=>a+b,0);
  $("statDays").textContent=rows.length;$("statMissing").textContent=total;$("tableCount").textContent=`${rows.length} baris`;
  $("linearCount").textContent=total;$("movingCount").textContent=total;
  renderMetrics();
  $("forecastList").innerHTML=analysis.forecast.map(f=>`<div class="forecast-day"><small>Hari ${f.day}</small><strong>${fmt(f.value,4)} m</strong></div>`).join("");
  const wt=analysis.imputed.linear["Water Table"].at(-1);
  $("currentRisk").innerHTML=`<b>Kategori edukasi: ${analysis.risk.level}</b><br>Water Table terakhir: ${fmt(wt,4)} m · Hujan 7 hari terakhir: ${fmt(analysis.recentRain,3)}<br>${analysis.risk.action}${analysis.risk.adjusted?" Kategori dinaikkan satu tingkat karena kelembapan tanah dan hujan 7 hari memenuhi aturan kondisi kering.":""}`;
  drawForecast(rows,analysis.forecast);
}
function setupNavigation(){
  $("menuToggle").onclick=()=>$("mainNav").classList.toggle("open");
  document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("mainNav").classList.remove("open")));
  $("variableSelect").onchange=e=>drawMainChart(rows,e.target.value,analysis.imputed.linear[e.target.value]);
  $("prevPage").onclick=()=>{page=Math.max(0,page-1);renderTable()};
  $("nextPage").onclick=()=>{page=Math.min(Math.ceil(rows.length/PAGE_SIZE)-1,page+1);renderTable()};
}
async function start(){
  try{
    if(!window.Papa||!window.Chart)throw new Error("Pustaka grafik atau pembaca CSV gagal dimuat. Periksa koneksi internet lalu muat ulang.");
    rows=await loadDataset();
    if(!rows.length)throw new Error("Dataset tidak berisi baris pengamatan.");
    analysis=buildAnalysis(rows);
    renderAnalysis();renderTable();
    drawMainChart(rows,"Water Table",analysis.imputed.linear["Water Table"]);
    initQuiz(rows,analysis);setupNavigation();
  }catch(error){
    console.error(error);
    document.querySelector("main").innerHTML=`<section class="section"><div class="panel"><h2>Data belum dapat dimuat</h2><p>${error.message}</p><p>Pastikan folder data berisi <b>sabangau_sample.csv</b> dan jalankan aplikasi melalui server lokal, bukan membuka index.html langsung.</p></div></section>`;
  }
}
start();