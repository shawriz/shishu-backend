import React,{useState,useEffect} from 'react';
import {api} from './api';

const PAY_NUMBER='01XXXXXXXXX'; // <-- এখানে daycare-এর bKash/Nagad নম্বর বসাও
const METHODS=[['bkash','bKash'],['nagad','Nagad'],['rocket','Rocket'],['bank','Bank']];

const T={
 due:['Total due','মোট বাকি'], clear:['All fees paid','সব ফি পরিশোধিত'],
 duedate:['Due','শেষ তারিখ'], pay:['Pay','পরিশোধ'], send:['I have paid','পরিশোধ করেছি'],
 payhint:['Send money to this number, then enter the transaction ID:','এই নম্বরে টাকা পাঠিয়ে Transaction ID দিন:'],
 trx:['Transaction ID','Transaction ID'], sent:['Sent for confirmation','যাচাইয়ের জন্য পাঠানো হয়েছে'],
 paid:['Paid','পরিশোধিত'], await:['Awaiting confirmation','যাচাইয়ের অপেক্ষায়'],
 overdue:['Overdue','মেয়াদ শেষ'], unpaid:['Unpaid','বাকি'],
 none:['No invoices yet','এখনো কোনো ফি নেই'], saved:['Saved','সংরক্ষিত'],
 collected:['Collected','আদায়'], pending:['Unpaid','বাকি'], waiting:['To confirm','যাচাই বাকি'],
 month:['Month','মাস'], gen:['Create invoices','ফি তৈরি করুন'], created:['invoices created','টি ফি তৈরি হয়েছে'],
 confirm:['Confirm','নিশ্চিত'], cash:['Cash received','নগদ পেয়েছি'], reject:['Reject','বাতিল'],
 setfee:['Monthly fee per child','প্রতি শিশুর মাসিক ফি'], save:['Save','সংরক্ষণ'],
 genhint:['Children with fee ৳0 are skipped.','ফি ৳০ হলে ওই শিশুর invoice হবে না।'],
};
const H=()=>{
 const bn=localStorage.lang==='bn';
 return{
  x:k=>T[k][bn?1:0],
  money:n=>'৳ '+Number(n||0).toLocaleString(bn?'bn-BD':'en-IN'),
  mlabel:m=>new Date(m+'-01').toLocaleDateString(bn?'bn-BD':'en-GB',{month:'long',year:'numeric'}),
 };
};
const box='bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50';
const inp='border border-indigo-100 rounded-full px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300';
const btn='px-4 py-2 rounded-full text-white font-medium shadow hover:opacity-90 transition bg-gradient-to-r from-indigo-500 to-cyan-500';
const sm='text-xs px-3 py-1 rounded-full text-white ';
const now=new Date();
const thisMonth=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
const today=thisMonth+'-'+String(now.getDate()).padStart(2,'0');

const Badge=({r,x})=>{
 const od=r.status==='unpaid'&&r.due_date<today;
 const[c,t]=r.status==='paid'?['bg-green-100 text-green-700','✅ '+x('paid')]
  :r.status==='submitted'?['bg-yellow-100 text-yellow-700','⏳ '+x('await')]
  :od?['bg-red-100 text-red-700','⚠ '+x('overdue')]:['bg-gray-100 text-gray-700',x('unpaid')];
 return <span className={'text-xs px-2 py-1 rounded-full '+c}>{t}</span>;
};

function ParentFees({kid}){
 const{x,money,mlabel}=H();
 const[rows,setRows]=useState([]),[open,setOpen]=useState(null),[msg,setMsg]=useState('');
 const[p,setP]=useState({method:'bkash',trx_id:''});
 const load=()=>api('/fees/child/'+kid.id).then(setRows).catch(()=>setRows([]));
 useEffect(()=>{load();},[kid.id]);
 const due=rows.filter(r=>r.status!=='paid').reduce((s,r)=>s+Number(r.amount),0);
 const submit=async id=>{
  try{await api('/fees/'+id+'/submit','PUT',p);setOpen(null);setP({method:'bkash',trx_id:''});setMsg('✔ '+x('sent'));load();}
  catch(e){setMsg('⚠ '+e.message);}
 };
 return <>
  <div className={'rounded-3xl p-5 mb-4 text-center border-2 '+(due?'bg-yellow-50 border-yellow-200':'bg-green-50 border-green-200')}>
   <div className="text-sm text-gray-600">{x('due')} · {kid.name}</div>
   <div className="text-3xl font-bold">{money(due)}</div>
   {!due&&rows.length>0&&<div className="text-green-700">✅ {x('clear')}</div>}
  </div>
  <div className={box}>
   {rows.map(r=><div key={r.id} className="border-t py-3">
    <div className="flex justify-between items-center gap-2 flex-wrap">
     <span><b>{mlabel(r.month)}</b> · {money(r.amount)}<small className="text-gray-500"> · {x('duedate')}: {r.due_date}</small></span>
     <span className="flex items-center gap-2">
      <Badge r={r} x={x}/>
      {r.status==='unpaid'&&<button className={sm+'bg-indigo-500'} onClick={()=>setOpen(open===r.id?null:r.id)}>{x('pay')}</button>}
     </span>
    </div>
    {r.status==='paid'&&<small className="text-gray-500">{r.method} · {r.paid_at}</small>}
    {open===r.id&&<div className="mt-3 bg-indigo-50 rounded-2xl p-3">
     <p className="text-sm mb-2">{x('payhint')} <b>{PAY_NUMBER}</b></p>
     <select className={inp} value={p.method} onChange={e=>setP({...p,method:e.target.value})}>
      {METHODS.map(([k,n])=><option key={k} value={k}>{n}</option>)}
     </select>
     <input className={inp} placeholder={x('trx')} value={p.trx_id} onChange={e=>setP({...p,trx_id:e.target.value})}/>
     <button className={btn} onClick={()=>submit(r.id)}>{x('send')}</button>
    </div>}
   </div>)}
   {!rows.length&&<p className="text-gray-500">{x('none')}</p>}
  </div>
  {msg&&<p className="text-center text-sm">{msg}</p>}
 </>;
}

function AdminFees(){
 const{x,money,mlabel}=H();
 const[month,setMonth]=useState(thisMonth),[rows,setRows]=useState([]),[kids,setKids]=useState([]);
 const[amt,setAmt]=useState({}),[msg,setMsg]=useState('');
 const loadRows=()=>api('/fees?month='+month).then(setRows).catch(()=>setRows([]));
 useEffect(()=>{loadRows();},[month]);
 useEffect(()=>{api('/children').then(k=>{setKids(k);setAmt(Object.fromEntries(k.map(c=>[c.id,c.monthly_fee||0])));}).catch(()=>{});},[]);
 const sum=f=>rows.filter(f).reduce((s,r)=>s+Number(r.amount),0);
 const gen=async()=>{try{const r=await api('/fees/generate','POST',{month});setMsg('✔ '+r.created+' '+x('created'));loadRows();}catch(e){setMsg('⚠ '+e.message);}};
 const act=async(id,what,body)=>{try{await api('/fees/'+id+'/'+what,'PUT',body||{});loadRows();}catch(e){setMsg('⚠ '+e.message);}};
 const saveFee=async id=>{try{await api('/children/'+id+'/fee','PUT',{monthly_fee:amt[id]});setMsg('✔ '+x('saved'));}catch(e){setMsg('⚠ '+e.message);}};
 return <>
  <div className="grid grid-cols-3 gap-3 mb-4 text-center">
   {[[x('collected'),money(sum(r=>r.status==='paid'))],[x('pending'),money(sum(r=>r.status==='unpaid'))],[x('waiting'),rows.filter(r=>r.status==='submitted').length]].map(([k,v])=>
    <div key={k} className="bg-white rounded-3xl shadow p-4"><div className="text-xl font-bold">{v}</div><small>{k}</small></div>)}
  </div>
  <div className={box}>
   <div className="text-xs text-gray-500 ml-2 mb-1">{x('month')}</div>
   <input type="month" className={inp} value={month} onChange={e=>e.target.value&&setMonth(e.target.value)}/>
   <button className={btn} onClick={gen}>➕ {x('gen')}</button>
   <p className="text-xs text-gray-500 mt-2">{x('genhint')}</p>
  </div>
  <div className={box}>
   {rows.map(r=><div key={r.id} className="border-t py-3 flex justify-between items-center gap-2 flex-wrap">
    <span><b>{r.child_name}</b> · {money(r.amount)}
     {r.trx_id&&<small className="text-gray-500"> · {r.method} · {r.trx_id}</small>}</span>
    <span className="flex items-center gap-2 flex-wrap">
     <Badge r={r} x={x}/>
     {r.status==='submitted'&&<button className={sm+'bg-green-500'} onClick={()=>act(r.id,'confirm')}>{x('confirm')}</button>}
     {r.status==='submitted'&&<button className={sm+'bg-red-500'} onClick={()=>act(r.id,'reject')}>{x('reject')}</button>}
     {r.status==='unpaid'&&<button className={sm+'bg-gray-500'} onClick={()=>act(r.id,'confirm',{method:'cash'})}>{x('cash')}</button>}
    </span>
   </div>)}
   {!rows.length&&<p className="text-gray-500">{x('none')} · {mlabel(month)}</p>}
  </div>
  <div className={box}>
   <h3 className="font-semibold text-lg mb-3">⚙️ {x('setfee')}</h3>
   {kids.filter(c=>c.active).map(c=><div key={c.id} className="flex items-center gap-2 border-t py-2">
    <b className="flex-1">{c.name}</b>
    <input type="number" min="0" className="border border-indigo-100 rounded-full px-3 py-1 w-28" value={amt[c.id]??0} onChange={e=>setAmt({...amt,[c.id]:e.target.value})}/>
    <button className={sm+'bg-indigo-500'} onClick={()=>saveFee(c.id)}>{x('save')}</button>
   </div>)}
  </div>
  {msg&&<p className="text-center text-sm">{msg}</p>}
 </>;
}

export default function Fees({kid,role}){
 return role==='admin'?<AdminFees/>:<ParentFees kid={kid}/>;
}