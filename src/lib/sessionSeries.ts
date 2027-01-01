export function repeatDates(start:string,count:number,interval:number,exclude:string){
  if(!Number.isInteger(count)||count<1||count>52||![1,7,14].includes(interval))return [];
  const initial=Date.parse(start+":00Z");
  if(!Number.isFinite(initial))return [];
  const skip=new Set(exclude.split(/[\s,]+/));
  return Array.from({length:count},(_,i)=>new Date(initial+86400000*i*interval).toISOString().slice(0,16))
    .filter(d=>!skip.has(d.slice(0,10)));
}
