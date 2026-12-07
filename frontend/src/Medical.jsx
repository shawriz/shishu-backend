import React,{useState,useEffect} from 'react';
import {api} from './api';

const T={
 title:['Medical Alert','মেডিকেল সতর্কতা'],
 blood_group:['Blood group','রক্তের গ্রুপ'],
 food_allergy:['Food allergy','খাবারে অ্যালার্জি'],
 drug_allergy:['Drug allergy','ওষুধে অ্যালার্জি'],
 allergy_reaction:['Reaction & what to do','লক্ষণ ও করণীয়'],
 conditions:['Health conditions','স্বাস্থ্য সমস্যা'],
 medications:['Regular medicine','নিয়মিত ওষুধ'],
 hospital_name:['Preferred hospital','পছন্দের হাসপাতাল'],
 hospital_phone:['Hospital phone','হাসপাতালের ফোন'],
 doctor_name:['Doctor','ডাক্তারের নাম'],
 doctor_phone:['Doctor phone','ডাক্তারের ফোন'],
 vacc:['Vaccination','টিকা'], none:['None','কিছু নেই'],
 edit:['Edit','সম্পাদনা'], save:['Save','সংরক্ষণ'], cancel:['Cancel','বাতিল'],
 vname:['Vaccine name','টিকার নাম'], dose:['Dose (1st, 2nd…)','ডোজ (১ম, ২য়…)'],
 given:['Date given','দেওয়ার তারিখ'], due:['Next due (optional)','পরের তারিখ (ঐচ্ছিক)'],
 add:['Add vaccine','টিকা যোগ করুন'], verify:['Verify','যাচাই করুন'],
 verified:['Verified','যাচাইকৃত'], pending:['Pending','অপেক্ষমাণ'],
 updated:['Last updated','শেষ আপডেট'],
 stale:['Information is old, please update','তথ্য পুরোনো, হালনাগাদ করুন'],
 novacc:['No vaccines recorded yet','এখনো কোনো টিকা যোগ করা হয়নি'],
 note:['This is a record only, not medical advice.','এটি শুধু তথ্য সংরক্ষণ, চিকিৎসা পরামর্শ নয়।'],
};
const FIELDS=['blood_group','food_allergy','drug_allergy','allergy_reaction','conditions','medications','hospital_name','hospital_phone','doctor_name','doctor_phone'];
const V0={vaccine_name:'',dose:'',date_given:'',next_due:''};
const box='bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50';
const inp='border border-indigo-100 rounded-full px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300';
const btn='px-4 py-2 rounded-full text-white font-medium shadow hover:opacity-90 transition bg-gradient-to-r from-indigo-500 to-cyan-500';
const day=s=>(s||'').toString().slice(0,10);

export default function Medical({kid,role,onSaved}){
  const bn=localStorage.lang==='bn';
  const x=k=>T[k][bn?1:0];
  const [info,setInfo]=useState(null),[vs,setVs]=useState([]),[edit,setEdit]=useState(false);
  const [f,setF]=useState({}),[v,setV]=useState(V0),[msg,setMsg]=useState('');

  const load=()=>api('/medical/'+kid.id)
    .then(d=>{setInfo(d.info||{});setF(d.info||{});setVs(d.vaccines||[]);})
    .catch(()=>setInfo({}));
  useEffect(()=>{load();},[kid.id]);

  const save=async()=>{
    try{await api('/medical/'+kid.id,'PUT',f);setEdit(false);setMsg('✔');load();onSaved&&onSaved();}
    catch(e){setMsg('⚠ '+e.message);}
  };
  const addV=async()=>{
    if(!v.vaccine_name.trim()||!v.date_given)return setMsg('⚠ '+x('vname')+' + '+x('given'));
    try{await api('/vaccinations','POST',{...v,child_id:kid.id});setV(V0);setMsg('✔');load();}
    catch(e){setMsg('⚠ '+e.message);}
  };
  const verify=async id=>{
    try{await api('/vaccinations/'+id+'/verify','PUT');load();}
    catch(e){setMsg('⚠ '+e.message);}
  };

  if(!info)return <div className={box}>…</div>;
  const canEdit=role==='parent';
  const old=info.updated_at&&Date.now()-new Date(info.updated_at)>180*864e5;
  const tel=p=>p?<a href={'tel:'+p} className="text-indigo-600 underline ml-1">📞 {p}</a>:null;

  return <>
    <div className="rounded-3xl p-5 mb-4 bg-red-50 border-2 border-red-200">
      <h3 className="font-semibold text-lg mb-2 text-red-700">🔴 {x('title')} · {kid.name}</h3>
      <p>🩸 <b>{x('blood_group')}:</b> {info.blood_group||'—'}</p>
      <p>🥜 <b>{x('food_allergy')}:</b> {info.food_allergy||kid.allergies||x('none')}</p>
      <p>💊 <b>{x('drug_allergy')}:</b> {info.drug_allergy||x('none')}</p>
      {info.allergy_reaction&&<p>⚠️ <b>{x('allergy_reaction')}:</b> {info.allergy_reaction}</p>}
    </div>

    {edit?<div className={box}>
      {FIELDS.map(k=><div key={k}>
        <div className="text-xs text-gray-500 ml-2 mb-1">{x(k)}</div>
        <input className={inp} value={f[k]||''} onChange={e=>setF({...f,[k]:e.target.value})}/>
      </div>)}
      <div className="flex gap-2 mt-2">
        <button className={btn} onClick={save}>{x('save')}</button>
        <button className="px-4 py-2 rounded-full bg-gray-200" onClick={()=>{setEdit(false);setF(info);}}>{x('cancel')}</button>
      </div>
    </div>:<div className={box}>
      <p>🩺 <b>{x('conditions')}:</b> {info.conditions||x('none')}</p>
      <p>💊 <b>{x('medications')}:</b> {info.medications||x('none')}</p>
      <p>🏥 <b>{x('hospital_name')}:</b> {info.hospital_name||'—'}{tel(info.hospital_phone)}</p>
      <p>👨‍⚕️ <b>{x('doctor_name')}:</b> {info.doctor_name||'—'}{tel(info.doctor_phone)}</p>
      {canEdit&&<button className={btn+' mt-3'} onClick={()=>{setF({...info,food_allergy:info.food_allergy||kid.allergies||''});setEdit(true);}}>✏️ {x('edit')}</button>}
    </div>}

    <div className={box}>
      <h3 className="font-semibold text-lg mb-3">💉 {x('vacc')}</h3>
      {vs.map(r=><div key={r.id} className="flex justify-between items-center border-t py-2 gap-2 flex-wrap">
        <span><b>{r.vaccine_name}</b> · {r.dose||'—'} · {day(r.date_given)}{r.next_due&&<small className="text-gray-500"> → {day(r.next_due)}</small>}</span>
        <span className="flex gap-2 items-center">
          <span className={'text-xs px-2 py-1 rounded-full '+(r.status==='verified'?'bg-green-100 text-green-700':'bg-yellow-100 text-yellow-700')}>
            {r.status==='verified'?'✅ '+x('verified'):'⏳ '+x('pending')}
          </span>
          {role==='admin'&&r.status!=='verified'&&<button className="text-xs px-3 py-1 rounded-full bg-indigo-500 text-white" onClick={()=>verify(r.id)}>{x('verify')}</button>}
        </span>
      </div>)}
      {!vs.length&&<p className="text-gray-500">{x('novacc')}</p>}
      {canEdit&&<div className="mt-4 border-t pt-4">
        <input className={inp} placeholder={x('vname')} value={v.vaccine_name} onChange={e=>setV({...v,vaccine_name:e.target.value})}/>
        <input className={inp} placeholder={x('dose')} value={v.dose} onChange={e=>setV({...v,dose:e.target.value})}/>
        <div className="text-xs text-gray-500 ml-2 mb-1">{x('given')}</div>
        <input className={inp} type="date" value={v.date_given} onChange={e=>setV({...v,date_given:e.target.value})}/>
        <div className="text-xs text-gray-500 ml-2 mb-1">{x('due')}</div>
        <input className={inp} type="date" value={v.next_due} onChange={e=>setV({...v,next_due:e.target.value})}/>
        <button className={btn} onClick={addV}>➕ {x('add')}</button>
      </div>}
    </div>

    <p className="text-xs text-gray-500 text-center mb-2">
      🕒 {x('updated')}: {info.updated_at?day(info.updated_at):'—'} {msg}
    </p>
    {old&&<p className="text-xs text-center text-yellow-700 bg-yellow-50 rounded-full py-1 mb-2">⚠ {x('stale')}</p>}
    <p className="text-xs text-gray-400 text-center">{x('note')}</p>
  </>;
}