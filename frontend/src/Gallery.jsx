import React,{useState,useEffect} from 'react';
import {api,mediaUrl} from './api';

const T={
 title:['Photo gallery','ছবির গ্যালারি'],
 none:['No photos yet. Photos shared by teachers will appear here.','এখনো কোনো ছবি নেই। শিক্ষক যে ছবি দেবেন তা এখানে দেখা যাবে।'],
 all:['All','সব'], count:['photos','টি ছবি'],
};
const TY={ // type: [emoji, English, Bangla]
 meal:['🍽️','Meals','খাবার'], nap:['😴','Nap','ঘুম'], mood:['😊','Mood','মেজাজ'],
 toilet:['🚽','Toilet','টয়লেট'], activity:['🎨','Activity','কার্যক্রম'],
};
const box='bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50';

export default function Gallery({kid}){
 const bn=localStorage.lang==='bn';
 const x=k=>T[k][bn?1:0];
 const[list,setList]=useState([]),[f,setF]=useState('all'),[open,setOpen]=useState(null),[loaded,setLoaded]=useState(false);
 useEffect(()=>{
  setLoaded(false);setOpen(null);setF('all');
  api('/gallery/'+kid.id).then(r=>{setList(r);setLoaded(true);}).catch(()=>{setList([]);setLoaded(true);});
 },[kid.id]);

 const types=[...new Set(list.map(p=>p.type))];
 const shown=f==='all'?list:list.filter(p=>p.type===f);
 const months=[];
 shown.forEach(p=>{
  const m=p.day.slice(0,7);
  let g=months.find(z=>z.m===m);
  if(!g){g={m,items:[]};months.push(g);}
  g.items.push(p);
 });
 const mlabel=m=>new Date(m+'-01').toLocaleDateString(bn?'bn-BD':'en-GB',{month:'long',year:'numeric'});
 const cur=open!=null?shown[open]:null;
 const step=d=>setOpen(i=>(i+d+shown.length)%shown.length);
 const tl=k=>TY[k]?TY[k][0]+' '+TY[k][bn?2:1]:k;

 return <>
  <div className={box}>
   <div className="flex justify-between items-center mb-3">
    <h3 className="font-semibold text-lg">📷 {x('title')} · {kid.name}</h3>
    <small className="text-gray-500">{list.length} {x('count')}</small>
   </div>
   {types.length>1&&<div className="flex gap-2 flex-wrap">
    {['all',...types].map(k=><button key={k} onClick={()=>{setF(k);setOpen(null);}}
     className={'px-3 py-1 rounded-full text-sm '+(f===k?'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white':'bg-indigo-50')}>
     {k==='all'?x('all'):tl(k)}
    </button>)}
   </div>}
  </div>

  {months.map(g=><div key={g.m} className={box}>
   <h4 className="font-semibold mb-2">{mlabel(g.m)}</h4>
   <div className="grid grid-cols-3 gap-2">
    {g.items.map(p=><img key={p.id} src={mediaUrl(p.photo)} loading="lazy" alt=""
     style={{aspectRatio:'1/1'}} className="w-full object-cover rounded-xl cursor-pointer hover:opacity-90"
     onClick={()=>setOpen(shown.indexOf(p))}/>)}
   </div>
  </div>)}

  {loaded&&!list.length&&<div className={box+' text-center text-gray-500'}>🖼️ {x('none')}</div>}

  {cur&&<div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={()=>setOpen(null)}>
   <div className="max-w-lg w-full text-center" onClick={e=>e.stopPropagation()}>
    <img src={mediaUrl(cur.photo)} alt="" className="mx-auto rounded-2xl" style={{maxHeight:'70vh',maxWidth:'100%'}}/>
    <p className="text-white mt-3">{TY[cur.type]?TY[cur.type][0]+' ':''}{cur.detail||''}</p>
    <p className="text-gray-300 text-sm">{cur.day}</p>
    <div className="flex justify-center gap-3 mt-3">
     <button className="px-4 py-2 rounded-full bg-white/20 text-white" onClick={()=>step(-1)}>‹</button>
     <a className="px-4 py-2 rounded-full bg-white/20 text-white" href={mediaUrl(cur.photo)} target="_blank" rel="noreferrer">⬇</a>
     <button className="px-4 py-2 rounded-full bg-white/20 text-white" onClick={()=>setOpen(null)}>✕</button>
     <button className="px-4 py-2 rounded-full bg-white/20 text-white" onClick={()=>step(1)}>›</button>
    </div>
   </div>
  </div>}
 </>;
}