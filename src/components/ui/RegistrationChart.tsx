export type RegistrationMonth = {key:string;month:string;registrations:number};
export const safePercent=(part:unknown,total:unknown)=>typeof part==='number'&&typeof total==='number'&&Number.isFinite(part)&&Number.isFinite(total)&&total>0?Math.max(0,Math.min(100,Math.round(part/total*100))):0;
export default function RegistrationChart({months}:{months?:RegistrationMonth[]}) {
  const rows=Array.isArray(months)?months.filter(m=>m&&typeof m.key==='string'&&typeof m.month==='string'&&Number.isFinite(m.registrations)&&m.registrations>=0):[];
  if(!rows.length||rows.every(m=>m.registrations===0))return <div className="min-h-48 flex items-center justify-center text-sm text-gray-500 text-center">No monthly registration data available</div>;
  const max=Math.max(1,...rows.map(m=>m.registrations));
  return <div className="overflow-x-auto"><div className="min-w-[420px] grid gap-2" style={{gridTemplateColumns:`repeat(${rows.length}, minmax(0, 1fr))`}} role="list" aria-label="Monthly registrations (UTC)">
    {rows.map(m=><div key={m.key} role="listitem" className="min-w-0 text-center" title={`${m.month}: ${m.registrations} registrations`}><div className="text-[10px] text-gray-600 tabular-nums">{m.registrations}</div><div className="h-40 flex flex-col justify-end border-b border-gray-200"><div className="w-full bg-black rounded-t-sm transition-all" style={{height:`${safePercent(m.registrations,max)}%`,minHeight:m.registrations>0?'2px':undefined}}/></div><div className="text-[10px] text-gray-500 mt-2 whitespace-nowrap">{m.month}</div></div>)}
  </div></div>;
}
