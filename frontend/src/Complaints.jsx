import React,{useState,useEffect} from 'react';
import {api} from './api';

// জরুরি নম্বর: ব্যবহারের আগে সরকারি সূত্রে মিলিয়ে নাও
const HELP=[['999','জাতীয় জরুরি সেবা','National emergency'],['1098','শিশু সহায়তা লাইন','Child helpline'],['109','নারী ও শিশু নির্যাতন প্রতিরোধ','Women & child violence helpline']];
const CATS={
 behaviour:['Behaviour','আচরণ'], safety:['Child safety','শিশুর নিরাপত্তা'], communication:['Communication','যোগাযোগ'],
 care:['Care & hygiene','যত্ন ও পরিচ্ছন্নতা'], other:['Other','অন্যান্য'],
};
const T={
 title:['Complaint about teacher','শিক্ষকের বিরুদ্ধে অভিযোগ'],
 info:['Only the admin sees this. The teacher cannot see it.','শুধু অ্যাডমিন এটা দেখতে পারবেন। শিক্ষক দেখতে পাবেন না।'],
 teacher:['Teacher','শিক্ষক'], type:['Type','ধরন'], details:['Describe what happened (when, what, who was involved)','কী ঘটেছে লিখুন (কবে, কী, কারা জড়িত)'],
 anon:['Keep my name hidden from the admin screen','অ্যাডমিনের স্ক্রিনে আমার নাম গোপন রাখুন'],
 anonnote:['Your name stays hidden on the admin screen, but the system still links the complaint to you so you can see the reply.','অ্যাডমিনের স্ক্রিনে নাম লুকানো থাকবে, তবে উত্তর দেখাতে সিস্টেম অভিযোগটি আপনার সাথে যুক্ত রাখে।'],
 submit:['Submit complaint','অভিযোগ জমা দিন'], sent:['Complaint submitted','অভিযোগ জমা হয়েছে'],
 short:['Please describe the problem (at least 10 characters)','সমস্যাটি লিখুন (কমপক্ষে ১০ অক্ষর)'],
 mine:['My complaints','আমার অভিযোগ'], none:['No complaints','কোনো অভিযোগ নেই'],
 reply:['Admin reply','অ্যাডমিনের উত্তর'], noreply:['No reply yet','এখনো উত্তর আসেনি'],
 danger:['If a child is in danger right now, do not wait. Call:','শিশু এখনই বিপদে থাকলে অপেক্ষা করবেন না। ফোন করুন:'],
 s_submitted:['Submitted','জমা'], s_reviewing:['Under review','যাচাই চলছে'], s_resolved:['Resolved','সমাধান'],
 about:['About','বিষয়'], by:['From','প্রেরক'], anonlabel:['Anonymous parent','নাম গোপন'],
 f_open:['Open','চলমান'], f_done:['Resolved','সমাধান'], f_all:['All','সব'],
 yourreply:['Your reply to the parent','অভিভাবকের জন্য উত্তর'], status:['Status','অবস্থা'], save:['Save','সংরক্ষণ'],
};
const H=()=>{const bn=localStorage.lang==='bn';return{bn,x:k=>T[k][bn?1:0],cat:k=>CATS[k]?CATS[k][bn?1:0]:k};};
const box='bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50';
const inp='border border-indigo-100 rounded-full px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300 bg-white';
const area='border border-indigo-100 rounded-2xl px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300';
const btn='px-4 py-2 rounded-full text-white font-medium shadow hover:opacity-90 transition bg-gradient-to-r from-indigo-500 to-cyan-500';
const SC={submitted:'bg-gray-100 text-gray-700',reviewing:'bg-yellow-100 text-yellow-700',resolved:'bg-green-100 text-green-700'};
const Badge=({s,x})=><span className={'text-xs px-2 py-1 rounded-full '+SC[s]}>{x('s_'+s)}</span>;

function ParentView({kid}){
 const{bn,x,cat}=H();
 const[list,setList]=useState([]),[msg,setMsg]=useState('');
 const[f,setF]=useState({category:'behaviour',details:'',anonymous:false});
 const load=()=>api('/complaints/mine').then(setList).catch(()=>setList([]));
 useEffect(()=>{load();},[]);
 const send=async()=>{
  if(f.details.trim().length<10)return setMsg('⚠ '+x('short'));
  try{await api('/complaints','POST',{...f,child_id:kid.id});setF({...f,details:''});setMsg('✔ '+x('sent'));load();}
  catch(e){setMsg('⚠ '+e.message);}
 };
 return <>
  <div className={box}>
   <h3 className="font-semibold text-lg mb-1">🗣️ {x('title')}</h3>
   <p className="text-sm text-gray-500 mb-3">🔒 {x('info')}</p>
   <p className="mb-2"><b>{x('teacher')}:</b> {kid.teacher_name||'—'}</p>
   <div className="text-xs text-gray-500 ml-2 mb-1">{x('type')}</div>
   <select className={inp} value={f.category} onChange={e=>setF({...f,category:e.target.value})}>
    {Object.keys(CATS).map(k=><option key={k} value={k}>{cat(k)}</option>)}
   </select>
   {f.category==='safety'&&<div className="rounded-2xl p-3 mb-3 bg-red-50 border-2 border-red-200 text-sm">
    <p className="mb-1">⚠️ <b>{x('danger')}</b></p>
    {HELP.map(([n,b,e])=><p key={n}><a className="text-red-700 underline font-bold" href={'tel:'+n}>📞 {n}</a> · {bn?b:e}</p>)}
   </div>}
   <textarea className={area} rows="5" maxLength="2000" placeholder={x('details')} value={f.details} onChange={e=>setF({...f,details:e.target.value})}/>
   <label className="block text-sm mb-1"><input type="checkbox" checked={f.anonymous} onChange={e=>setF({...f,anonymous:e.target.checked})}/> {x('anon')}</label>
   {f.anonymous&&<p className="text-xs text-gray-500 mb-2">{x('anonnote')}</p>}
   <button className={btn+' mt-2'} onClick={send}>{x('submit')}</button>
   {msg&&<p className="text-sm mt-2">{msg}</p>}
  </div>

  <div className={box}>
   <h3 className="font-semibold mb-2">📋 {x('mine')}</h3>
   {list.map(c=><div key={c.id} className="border-t py-3">
    <div className="flex justify-between items-center flex-wrap gap-2">
     <span><b>{cat(c.category)}</b> <small className="text-gray-500">· {c.teacher_name||'—'} · {c.day}</small></span>
     <Badge s={c.status} x={x}/>
    </div>
    <p className="text-sm mt-1 whitespace-pre-wrap">{c.details}</p>
    <div className="mt-2 rounded-2xl bg-indigo-50 p-3 text-sm">
     <b>{x('reply')}:</b> {c.admin_reply||<span className="text-gray-500">{x('noreply')}</span>}
    </div>
   </div>)}
   {!list.length&&<p className="text-gray-500">{x('none')}</p>}
  </div>
 </>;
}

function Row({c,x,cat,reload}){
 const[st,setSt]=useState(c.status),[rp,setRp]=useState(c.admin_reply||''),[msg,setMsg]=useState('');
 const save=async()=>{
  try{await api('/complaints/'+c.id,'PUT',{status:st,admin_reply:rp});setMsg('✔');reload();}
  catch(e){setMsg('⚠ '+e.message);}
 };
 return <div className={box+(c.category==='safety'?' !border-red-300':'')}>
  <div className="flex justify-between flex-wrap gap-2 text-sm">
   <span><b>{c.category==='safety'?'🔴 ':''}{cat(c.category)}</b> · {x('about')}: <b>{c.teacher_name||'—'}</b></span>
   <span className="text-gray-500">{c.day}</span>
  </div>
  <div className="text-xs text-gray-500 mb-2">
   {c.anonymous?'🕶️ '+x('anonlabel'):x('by')+': '+(c.parent_name||'—')+(c.child_name?' ('+c.child_name+')':'')}
  </div>
  <p className="mb-3 whitespace-pre-wrap">{c.details}</p>
  <div className="text-xs text-gray-500 ml-2 mb-1">{x('status')}</div>
  <select className={inp} value={st} onChange={e=>setSt(e.target.value)}>
   {['submitted','reviewing','resolved'].map(s=><option key={s} value={s}>{x('s_'+s)}</option>)}
  </select>
  <textarea className={area} rows="3" maxLength="1000" placeholder={x('yourreply')} value={rp} onChange={e=>setRp(e.target.value)}/>
  <button className={btn} onClick={save}>{x('save')}</button> <span className="text-sm">{msg}</span>
 </div>;
}

function AdminView(){
 const{x,cat}=H();
 const[list,setList]=useState([]),[flt,setFlt]=useState('open');
 const load=()=>api('/complaints').then(setList).catch(()=>setList([]));
 useEffect(()=>{load();},[]);
 const shown=flt==='all'?list:flt==='open'?list.filter(c=>c.status!=='resolved'):list.filter(c=>c.status==='resolved');
 return <>
  <div className="flex gap-2 mb-4">
   {[['open','f_open'],['done','f_done'],['all','f_all']].map(([k,l])=>
    <button key={k} onClick={()=>setFlt(k)} className={'px-4 py-2 rounded-full '+(flt===k?'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white':'bg-white text-gray-600')}>{x(l)}</button>)}
  </div>
  {shown.map(c=><Row key={c.id} c={c} x={x} cat={cat} reload={load}/>)}
  {!shown.length&&<div className={box+' text-gray-500'}>{x('none')}</div>}
 </>;
}

export default function Complaints({kid,role}){
 return role==='admin'?<AdminView/>:<ParentView kid={kid}/>;
}