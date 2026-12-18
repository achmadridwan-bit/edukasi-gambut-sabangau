export const VARIABLES = ["Temperature","Water Table","Soil Moisture","Rainfall"];
export const LABELS = {"Temperature":"Suhu","Water Table":"Muka air tanah","Soil Moisture":"Kelembapan tanah","Rainfall":"Curah hujan"};
export function parseNumber(value){
  if(value===null||value===undefined||String(value).trim()==="") return null;
  const normalized=String(value).trim().replace(/\s/g,"").replace(",",".");
  const n=Number(normalized);
  return Number.isFinite(n)?n:null;
}
export async function loadDataset(){
  const response=await fetch("./data/sabangau_sample.csv");
  if(!response.ok) throw new Error("File data/sabangau_sample.csv tidak ditemukan.");
  const csv=await response.text();
  const parsed=Papa.parse(csv,{header:true,skipEmptyLines:true,dynamicTyping:false});
  if(parsed.errors.length) console.warn("Peringatan parser CSV:",parsed.errors);
  const rows=parsed.data.map(row=>{
    const item={day:Number(row["day-"])};
    VARIABLES.forEach(v=>item[v]=parseNumber(row[v]));
    return item;
  }).filter(r=>Number.isFinite(r.day));
  if(rows.length!==192) console.warn(`Dataset berisi ${rows.length} baris, bukan 192 baris seperti ketentuan tugas.`);
  return rows;
}
export function countMissing(rows){
  return Object.fromEntries(VARIABLES.map(v=>[v,rows.filter(r=>r[v]===null).length]));
}