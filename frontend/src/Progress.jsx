import React,{useState,useEffect} from 'react';
import {api} from './api';

const T={
 growth:['Growth','শারীরিক বৃদ্ধি'], height:['Height (cm)','উচ্চতা (সেমি)'], weight:['Weight (kg)','ওজন (কেজি)'],
 date:['Date','তারিখ'], add:['Add record','রেকর্ড যোগ করুন'],
 none:['No records yet','এখনো কোনো রেকর্ড নেই'],
 weekly:['Weekly note from teacher','সপ্তাহের শিক্ষকের মন্তব্য'],
 thisweek:['This week','এই সপ্তাহ'], save:['Save','সংরক্ষণ'],
 ph:['What did the child enjoy or learn this week? Anything to practise at home?','এই সপ্তাহে শিশু কী ভালো করেছে বা শিখেছে? বাড়িতে কিছু অনুশীলন দরকার?'],
 nocomment:['No weekly notes yet','এখনো কোনো মন্তব্য নেই'],
 miles:['Learning milestones','শেখার ধাপ'], done:['achieved','অর্জিত'],
 s_none:['Not started','শুরু হয়নি'], s_learning:['Learning','শিখছে'], s_achieved:['Achieved','অর্জিত'],
 note:["A record of your child's progress, not a medical or developmental assessment.",'এটি শিশুর অগ্রগতির রেকর্ড, চিকিৎসা বা বিকাশের মূল্যায়ন নয়।'],
};
const AREAS={
 creative:['🎨','Creative','সৃজনশীলতা'], language:['🗣️','Language','ভাষা'], numbers:['🔢','Numbers & shapes','সংখ্যা ও আকার'],
 social:['🤝','Social & self-care','সামাজিক ও স্বনির্ভরতা'], motor:['🏃','Movement','শারীরিক দক্ষতা'],
};
const box='bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50';
const inp='border border-indigo-100 rounded-full px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300';
const btn='px-4 py-2 rounded-full text-white font-medium shadow hover:opacity-90 transition bg-gradient-to-r from-indigo-500 to-cyan-500';
const now=new Date();
const today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');

const Spark=({vals,color})=>{
 const v=vals.filter(n=>n!=null);
 if(v.length<2)return null;
 const W=280,Hh=60,mn=Math.min(...v),mx=Math.max(...v),rng=(mx-mn)||1;
 const pts=v.map((n,i)=>[10+i*(W-20)/(v.length-1),Hh-10-((n-mn)/rng)*(Hh-20)]);
 return <svg viewBox={`0 0 ${W} ${Hh}`} className="w-full h-16">
  <polyline fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={pts.map(p=>p.join(',')).join(' ')}/>
  {pts.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="4" fill={color}/>)}
 </svg>;
};

export default function Progress({kid,role}){
 const bn=localStorage.lang==='bn';
 const x=k=>T[k][bn?1:0];
 const canEdit=role==='teacher';
 const[d,setD]=useState({week:'',growth:[],comments:[],milestones:[]});
 const[g,setG]=useState({measured_on:today,height_cm:'',weight_kg:''});
 const[note,setNote]=useState(''),[msg,setMsg]=useState('');

 const load=()=>api('/progress/'+kid.id).then(r=>{
  setD(r);
  const cur=r.comments.find(c=>c.week_start===r.week);
  setNote(cur?cur.comment:'');
 }).catch(()=>{});
 useEffect(()=>{setMsg('');setG({measured_on:today,height_cm:'',weight_kg:''});load();},[kid.id]);

 const addG=async()=>{
  try{await api('/progress/'+kid.id+'/growth','POST',g);setG({...g,height_cm:'',weight_kg:''});setMsg('✔');load();}
  catch(e){setMsg('⚠ '+e.message);}
 };
 const delG=async id=>{try{await api('/progress/growth/'+id,'DELETE');load();}catch(e){setMsg('⚠ '+e.message);}};
 const saveNote=async()=>{
  try{await api('/progress/'+kid.id+'/comment','PUT',{comment:note});setMsg('✔');load();}
  catch(e){setMsg('⚠ '+e.message);}
 };
 const setMs=async(id,status)=>{
  try{await api('/progress/'+kid.id+'/milestone','PUT',{milestone_id:id,status});load();}
  catch(e){setMsg('⚠ '+e.message);}
 };

 const gr=d.growth,last=gr[gr.length-1],prev=gr[gr.length-2];
 const n=v=>v==null?null:Number(v);
 const diff=(a,b,u)=>a!=null&&b!=null?((a-b>=0?'+':'')+(a-b).toFixed(1)+' '+u):'';
 const lastH=last?n(last.height_cm):null,lastW=last?n(last.weight_kg):null;
 const prevH=prev?n(prev.height_cm):null,prevW=prev?n(prev.weight_kg):null;
 const total=d.milestones.length;
 const got=d.milestones.filter(m=>m.status==='achieved').length;

 return <>
  <div className={box}>
   <div className="flex justify-between items-center mb-2">
    <h3 className="font-semibold text-lg">🌱 {x('miles')} · {kid.name}</h3>
    <b>{got}/{total} {x('done')}</b>
   </div>
   <div className="w-full bg-indigo-50 rounded-full h-3">
    <div className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500" style={{width:(total?got*100/total:0)+'%'}}/>
   </div>
  </div>

  <div className={box}>
   <h3 className="font-semibold text-lg mb-3">📝 {x('weekly')}</h3>
   {canEdit&&<div className="mb-3">
    <div className="text-xs text-gray-500 ml-2 mb-1">{x('thisweek')} ({d.week})</div>
    <textarea className="border border-indigo-100 rounded-2xl px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300" rows="3" maxLength="1000" placeholder={x('ph')} value={note} onChange={e=>setNote(e.target.value)}/>
    <button className={btn} onClick={saveNote}>{x('save')}</button>
   </div>}
   {d.comments.map(c=><div key={c.id} className="border-t py-3">
    <small className="text-gray-500">{c.week_start}{c.teacher&&' · '+c.teacher}</small>
    <p>{c.comment}</p>
   </div>)}
   {!d.comments.length&&<p className="text-gray-500">{x('nocomment')}</p>}
  </div>

  <div className={box}>
   <h3 className="font-semibold text-lg mb-3">📏 {x('growth')}</h3>
   {last?<>
    <div className="grid grid-cols-2 gap-3 mb-3 text-center">
     <div className="bg-indigo-50 rounded-2xl p-3">
      <div className="text-xs text-gray-500">{x('height')}</div>
      <div className="text-2xl font-bold">{lastH??'—'}</div>
      <small className="text-green-700">{diff(lastH,prevH,'cm')}</small>
      <Spark vals={gr.map(r=>n(r.height_cm))} color="#6366f1"/>
     </div>
     <div className="bg-cyan-50 rounded-2xl p-3">
      <div className="text-xs text-gray-500">{x('weight')}</div>
      <div className="text-2xl font-bold">{lastW??'—'}</div>
      <small className="text-green-700">{diff(lastW,prevW,'kg')}</small>
      <Spark vals={gr.map(r=>n(r.weight_kg))} color="#06b6d4"/>
     </div>
    </div>
    {[...gr].reverse().map(r=><div key={r.id} className="flex justify-between items-center border-t py-2 text-sm">
     <span>{r.measured_on}</span>
     <span>{r.height_cm??'—'} cm · {r.weight_kg??'—'} kg</span>
     {canEdit&&<button className="text-xs text-red-500" onClick={()=>delG(r.id)}>✕</button>}
    </div>)}
   </>:<p className="text-gray-500">{x('none')}</p>}
   {canEdit&&<div className="mt-4 border-t pt-4">
    <div className="text-xs text-gray-500 ml-2 mb-1">{x('date')}</div>
    <input type="date" className={inp} value={g.measured_on} onChange={e=>setG({...g,measured_on:e.target.value})}/>
    <input type="number" step="0.1" className={inp} placeholder={x('height')} value={g.height_cm} onChange={e=>setG({...g,height_cm:e.target.value})}/>
    <input type="number" step="0.1" className={inp} placeholder={x('weight')} value={g.weight_kg} onChange={e=>setG({...g,weight_kg:e.target.value})}/>
    <button className={btn} onClick={addG}>➕ {x('add')}</button>
   </div>}
  </div>

  {Object.keys(AREAS).map(a=>{
   const list=d.milestones.filter(m=>m.area===a);
   if(!list.length)return null;
   return <div key={a} className={box}>
    <h3 className="font-semibold mb-2">{AREAS[a][0]} {AREAS[a][bn?2:1]}</h3>
    {list.map(m=><div key={m.id} className="flex justify-between items-center border-t py-2 gap-2">
     <span>{m.status==='achieved'?'⭐':m.status==='learning'?'🌱':'⚪'} {bn?m.name_bn:m.name_en}
      {m.achieved_on&&<small className="text-gray-500"> · {m.achieved_on}</small>}</span>
     {canEdit
      ?<select className="border border-indigo-100 rounded-full px-2 py-1 text-sm bg-white" value={m.status||'none'} onChange={e=>setMs(m.id,e.target.value)}>
        {['none','learning','achieved'].map(s=><option key={s} value={s}>{x('s_'+s)}</option>)}
       </select>
      :<small className="text-gray-500">{x('s_'+(m.status||'none'))}</small>}
    </div>)}
   </div>;
  })}

  {msg&&<p className="text-center text-sm">{msg}</p>}
  <p className="text-xs text-gray-400 text-center">{x('note')}</p>
 </>;
}