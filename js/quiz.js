import {classifyRisk,linearImpute} from "./analysis.js";
let questions=[],index=0,score=0,answered=false;
const $=id=>document.getElementById(id);
function shuffleOptions(items,correct){
  const arr=items.map((text,i)=>({text,correct:i===correct}));
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];} return arr;
}
export function initQuiz(rows,analysis){
  const count=rows.length,missing=Object.values(analysis.missing).reduce((a,b)=>a+b,0);
  const wt=analysis.imputed.linear["Water Table"].at(-1);
  const soil=analysis.imputed.linear["Soil Moisture"].at(-1);
  const risk=analysis.risk;
  const forecast=analysis.forecast.at(-1)?.value;
  questions=[
    {q:`Berapa jumlah pengamatan harian dalam dataset Sabangau yang digunakan aplikasi?`,opts:[`${count} pengamatan`,"100 pengamatan","250 pengamatan","365 pengamatan"],correct:0,ex:`Dataset yang digunakan berisi ${count} baris pengamatan harian.`},
    {q:`Berapa total nilai kosong alami yang ditemukan pada empat variabel lingkungan?`,opts:[`${missing} nilai`,"4 nilai","7 nilai","12 nilai"],correct:0,ex:`Terdapat ${missing} nilai kosong: suhu ${analysis.missing.Temperature}, muka air ${analysis.missing["Water Table"]}, kelembapan ${analysis.missing["Soil Moisture"]}, dan hujan ${analysis.missing.Rainfall}.`},
    {q:`Apa arti ambang muka air tanah kritis -0,4 meter yang dirujuk dalam materi?`,opts:["Batas kritis muka air tanah gambut","Batas suhu udara","Jumlah curah hujan harian","Kedalaman akar pohon"],correct:0,ex:"Ambang -0,4 m digunakan sebagai acuan kritis muka air tanah dalam regulasi perlindungan ekosistem gambut."},
    {q:`Menurut data yang sudah diimputasi, berapa perkiraan Water Table pada hari terakhir dataset?`,opts:[`${wt.toFixed(3)} m`,`${(wt+0.5).toFixed(3)} m`,`${(wt-0.5).toFixed(3)} m`,"Tidak dapat dihitung"],correct:0,ex:`Nilai hari terakhir setelah interpolasi linear adalah ${wt.toFixed(4)} m. Nilai ini hasil pengolahan, bukan pengukuran baru.`},
    {q:`Apa hasil klasifikasi edukasi untuk kondisi hari terakhir pada data?`,opts:[risk.level,"Selalu Rendah","Tidak ada risiko kebakaran","Peringatan resmi BPBD"],correct:0,ex:`Klasifikasi aturan edukasi aplikasi adalah ${risk.level}. Water Table terakhir ${wt.toFixed(3)} m${risk.adjusted?", dengan penyesuaian kondisi kelembapan dan hujan":""}. Ini bukan peringatan resmi.`}
  ];
  index=0;score=0;render();
  $("nextQuestion").onclick=next;
}
function render(){
  const q=questions[index];answered=false;
  $("quizProgress").textContent=`PERTANYAAN ${index+1} / ${questions.length}`;
  $("quizScore").textContent=`Skor: ${score}`;
  $("progressBar").style.width=`${(index/questions.length)*100}%`;
  $("questionText").textContent=q.q;
  $("feedback").textContent="";
  $("nextQuestion").disabled=true;
  $("nextQuestion").textContent=index===questions.length-1?"Lihat hasil →":"Jawaban berikutnya →";
  const box=$("answerOptions");box.innerHTML="";
  const opts=shuffleOptions(q.opts,q.correct);
  opts.forEach((o,i)=>{
    const b=document.createElement("button");b.className="answer-option";b.textContent=String.fromCharCode(65+i)+". "+o.text;
    b.onclick=()=>choose(b,o.correct,q.ex,box);box.appendChild(b);
  });
}
function choose(button,correct,ex,box){
  if(answered)return;answered=true;
  if(correct)score++;
  [...box.children].forEach(b=>{b.disabled=true;if(b===button)b.classList.add(correct?"correct":"wrong");});
  $("feedback").textContent=(correct?"Tepat! ":"Belum tepat. ")+ex;
  $("quizScore").textContent=`Skor: ${score}`;
  $("nextQuestion").disabled=false;
}
function next(){
  if(!answered)return;
  if(index<questions.length-1){index++;render();return;}
  $("progressBar").style.width="100%";
  $("quizProgress").textContent="KUIS SELESAI";
  $("questionText").textContent=`Skor kamu ${score} dari ${questions.length}`;
  $("answerOptions").innerHTML=`<p class="quiz-result">${score===questions.length?"Hebat! Kamu memahami materi dan data gambut.":score>=3?"Bagus, pemahamanmu sudah berkembang. Pelajari lagi bagian yang belum tepat.":"Terus belajar. Baca materi edukasi dan coba kuis sekali lagi."}</p>`;
  $("feedback").textContent="Ingat, aplikasi ini untuk edukasi dan bukan alat peringatan resmi.";
  $("nextQuestion").textContent="Ulangi kuis";
  $("nextQuestion").disabled=false;
  $("nextQuestion").onclick=()=>{index=0;score=0;render();$("nextQuestion").onclick=next;};
}