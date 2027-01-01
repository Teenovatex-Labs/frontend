export const columns = "Entry ID,Version,Originality,Execution,Clarity,Total";
export type Version = {id:string; updated_at:string};
type Sheet = Record<string,number[]>;
export const versionKey = (s:Version) => s.id + ":" + s.updated_at;

export function parseSheet(csv:string, entries:Version[]):Sheet {
  const [header,...lines] = csv.trim().split(/\r?\n/);
  if(header !== columns || !lines.length) throw Error("Choose a completed review.csv export.");
  const known = new Set(entries.map(versionKey));
  const scores:Sheet = {};
  for(const line of lines) {
    const cells = line.split(",");
    const [id,version,...values] = cells;
    const key = versionKey({id,updated_at:version});
    if(!known.has(key)) throw Error("An entry changed or belongs to another challenge. Review the current version.");
    if(scores[key]) throw Error("Duplicate entry in this sheet.");
    const ratings = values.slice(0,3);
    if(cells.length!==6 || !ratings.every(x=>/^[1-5]$/.test(x)) ||
      String(ratings.reduce((a,x)=>a+Number(x),0))!==values[3]) throw Error("Invalid score or total. Check the original export.");
    scores[key] = ratings.map(Number);
  }
  return scores;
}

export function rankPanel(entries:Version[], sheets:Sheet[], weights:number[], minimum:number) {
  if(weights.length!==3 || weights.some(w=>!Number.isInteger(w)||w<0) || weights.reduce((a,b)=>a+b,0)!==100 ||
    !Number.isInteger(minimum) || minimum<1) return null;
  const rows = entries.map((entry,index)=>{
    const votes = sheets.map(sheet=>sheet[versionKey(entry)]).filter(Boolean);
    const totals = votes.map(v=>v.reduce((sum,n,i)=>sum+n*weights[i],0));
    const points = totals.length>=minimum ? totals.reduce((a,b)=>a+b,0)/totals.length : null;
    return {number:index+1,count:votes.length,points,spread:totals.length>1 ? Math.max(...totals)-Math.min(...totals) : 0};
  }).sort((a,b)=>(b.points??-1)-(a.points??-1));
  let rank=0;
  return rows.map((r,i)=>{
    if(!i || rows[i-1].points!==r.points) rank=i+1;
    return {...r,rank:r.points===null ? null : rank};
  });
}
