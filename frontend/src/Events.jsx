import React,{useState,useEffect} from 'react';
import {api} from './api';

const T={
 upcoming:['Upcoming','আসছে'], none:['No upcoming events','কোনো আসন্ন ইভেন্ট নেই'],
 noneday:['No events on this day','এই দিনে কোনো ইভেন্ট নেই'], all:['All batches','সব ব্যাচ'],
 add:['Add event','ইভেন্ট যোগ করুন'], etitle:['Title','শিরোনাম'], edesc:['Details (optional)','বিস্তারিত (ঐচ্ছিক)'],
 eloc:['Location (optional)','স্থান (ঐচ্ছিক)'], date:['Date','তারিখ'], time:['Time (optional)','সময় (ঐচ্ছিক)'],
 batch:['For','কাদের জন্য'], sure:['Delete this event?','ইভেন্টটি মুছবেন?'],
};
const WD=[['Su','Mo','Tu','We','Th','Fr','Sa'],['র','সো','ম','বু','বৃ','শু','শ']];
const box='bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50';
const inp='border border-indigo-100 rounded-full px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300';
const btn='px-4 py-2 rounded-full text-white font-medium shadow hover:opacity-90 transition bg-gradient-to-r from-indigo-500 to-cyan-500';
const pad=n=>String(n).padStart(2,'0');
const now=new Date();
const today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());

export default function Events({role}){
 const bn=localStorage.lang==='bn';
 const x=k=>T[k][bn?1:0];
 const[ev,setEv]=useState([]),[batches,setBatches]=useState([]),[msg,setMsg]=useState('');
 const[ym,setYm]=useState({y:now.getFullYear(),m:now.getMonth()}),[sel,setSel]=useState(today);
 
 const blank={title:'',title_en:'',description:'',description_en:'',event_date:today,start_time:'',location:'',location_en:'',batch_id:'',also:true};
 const[f,setF]=useState(blank);

 const load=()=>api('/events').then(setEv).catch(()=>setEv([]));
 useEffect(()=>{load();if(role==='admin')api('/batches').then(setBatches).catch(()=>{});},[]);

 const byDay={};
 ev.forEach(e=>{(byDay[e.event_date]=byDay[e.event_date]||[]).push(e);});
 const first=new Date(ym.y,ym.m,1).getDay(),days=new Date(ym.y,ym.m+1,0).getDate();
 const cells=[...Array(first).fill(null),...Array.from({length:days},(_,i)=>i+1)];
 const ds=d=>ym.y+'-'+pad(ym.m+1)+'-'+pad(d);
 const go=d=>{const n=new Date(ym.y,ym.m+d,1);setYm({y:n.getFullYear(),m:n.getMonth()});};
 const mlabel=new Date(ym.y,ym.m,1).toLocaleDateString(bn?'bn-BD':'en-GB',{month:'long',year:'numeric'});
 const upcoming=ev.filter(e=>e.event_date>=today).slice(0,5);

 const add=async()=>{
  try{await api('/events','POST',f);setF({...blank,event_date:f.event_date});setMsg('✔');load();}
  catch(e){setMsg('⚠ '+e.message);}
 };
 const remove=async id=>{
  if(!window.confirm(x('sure')))return;
  try{await api('/events/'+id,'DELETE');load();}catch(e){setMsg('⚠ '+e.message);}
 };
 const pick=(e,k)=>(!bn&&e[k+'_en'])?e[k+'_en']:e[k];
 const item=e=><div key={e.id} className="border-t py-3 flex justify-between gap-2">
  <div>
   <b>📌 {pick(e,'title')}</b>
   <div className="text-xs text-gray-500">
    {e.event_date}{e.start_time&&' · '+e.start_time}{e.location&&' · 📍 '+pick(e,'location')} · {e.batch_name||x('all')}
   </div>
   {e.description&&<p className="text-sm mt-1">{pick(e,'description')}</p>}
  </div>
  {role==='admin'&&<button className="text-xs text-red-500" onClick={()=>remove(e.id)}>✕</button>}
 </div>;

 const dayEv=byDay[sel]||[];
 return <>
  <div className={box}>
   <div className="flex justify-between items-center mb-3">
    <button className="px-3 py-1 rounded-full bg-indigo-50" onClick={()=>go(-1)}>‹</button>
    <b>📅 {mlabel}</b>
    <button className="px-3 py-1 rounded-full bg-indigo-50" onClick={()=>go(1)}>›</button>
   </div>
   <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1">
    {WD[bn?1:0].map(w=><div key={w}>{w}</div>)}
   </div>
   <div className="grid grid-cols-7 gap-1 text-center">
    {cells.map((d,i)=>d===null?<div key={'b'+i}/>:
     <button key={d} onClick={()=>setSel(ds(d))}
      className={'relative py-2 rounded-xl text-sm '+(ds(d)===sel?'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white':ds(d)===today?'bg-indigo-50 font-bold':'hover:bg-indigo-50')}>
      {bn?d.toLocaleString('bn-BD'):d}
      {byDay[ds(d)]&&<span className={'absolute bottom-1 left-1/2 w-1.5 h-1.5 rounded-full '+(ds(d)===sel?'bg-white':'bg-pink-500')} style={{transform:'translateX(-50%)'}}/>}
     </button>)}
   </div>
  </div>

  <div className={box}>
   <h3 className="font-semibold mb-2">🗓️ {sel}</h3>
   {dayEv.map(item)}
   {!dayEv.length&&<p className="text-gray-500">{x('noneday')}</p>}
  </div>

  <div className={box}>
   <h3 className="font-semibold mb-2">⏭️ {x('upcoming')}</h3>
   {upcoming.map(item)}
   {!upcoming.length&&<p className="text-gray-500">{x('none')}</p>}
  </div>

 {role==='admin'&&<div className={box}>
 <h3 className="font-semibold mb-3">➕ {x('add')}</h3>

 <input className={inp} placeholder={x('etitle')} value={f.title} onChange={e=>setF({...f,title:e.target.value})}/>
 <input className={inp} placeholder="Title (English, optional)" value={f.title_en} onChange={e=>setF({...f,title_en:e.target.value})}/>

 <div className="text-xs text-gray-500 ml-2 mb-1">{x('date')}</div>
 <input type="date" className={inp} value={f.event_date} onChange={e=>setF({...f,event_date:e.target.value})}/>

 <div className="text-xs text-gray-500 ml-2 mb-1">{x('time')}</div>
 <input type="time" className={inp} value={f.start_time} onChange={e=>setF({...f,start_time:e.target.value})}/>

 <input className={inp} placeholder={x('eloc')} value={f.location} onChange={e=>setF({...f,location:e.target.value})}/>
 <input className={inp} placeholder="Location (English, optional)" value={f.location_en} onChange={e=>setF({...f,location_en:e.target.value})}/>

 <input className={inp} placeholder={x('edesc')} value={f.description} onChange={e=>setF({...f,description:e.target.value})}/>
 <input className={inp} placeholder="Details (English, optional)" value={f.description_en} onChange={e=>setF({...f,description_en:e.target.value})}/>

 <div className="text-xs text-gray-500 ml-2 mb-1">{x('batch')}</div>
 <select className={inp+' bg-white'} value={f.batch_id} onChange={e=>setF({...f,batch_id:e.target.value})}>
  <option value="">{x('all')}</option>
  {batches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
 </select>

 <label className="block text-sm mb-3"><input type="checkbox" checked={f.also} onChange={e=>setF({...f,also:e.target.checked})}/> {bn?'নোটিশ বোর্ডেও দিন':'Also post on notice board'}</label>
 <button className={btn} onClick={add}>{x('add')}</button>
</div>}

  {msg&&<p className="text-center text-sm">{msg}</p>}
 </>;
}