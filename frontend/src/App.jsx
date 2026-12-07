

import FloatingLetters from './FloatingLetters';

import FloatingBackground from './FloatingBackground';
import Complaints from './Complaints';
import Gallery from './Gallery';
import Events from './Events';
import Progress from './Progress';
import Fees from './Fees';
import Medical from './Medical';
import SafePickup from './SafePickup';
import React,{useState,useEffect,useRef,useContext,createContext} from 'react';
import {api,connect,mediaUrl,MOCK} from './api';
import {mkT,tone,CL} from './i18n';


const getUserEmail = (u) => {
  let x = u;
  if (!x) {
    try { x = JSON.parse(localStorage.user || '{}'); } catch { x = {}; }
  }
  if (x.email) return x.email;
  if (x.id != null) return (x.role || 'user') + '_' + x.id;
  return 'default';
};
const isDarkFor = (u) => localStorage.getItem('dark_' + getUserEmail(u)) === 'on';


const Ctx=createContext({});const useL=()=>useContext(Ctx);
let setDlg=()=>{},setToastS=()=>{};
const ask=msg=>new Promise(r=>setDlg({type:'ask',msg,r}));
const form=(title,fields)=>new Promise(r=>setDlg({type:'form',title,fields,r}));

// পুরো অ্যাপের জন্য গ্লোবাল নোটিফিকেশন সাউন্ড ফাংশন
const playNotificationSound = (forcePlay = false) => {
  if (!forcePlay && localStorage.getItem('sb_sound') === 'off') return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {}
};

const toast = m => { playNotificationSound(); setToastS(m); };


const IC={meal:'🍽️',nap:'😴',mood:'🙂',toilet:'🚽',activity:'🎨'};
const cIcon=l=>/fire|ফায়ার/i.test(l)?'🔥':/hosp|হাসপাতাল/i.test(l)?'🏥':/amb|অ্যাম্বু/i.test(l)?'🚑':/polic|পুলিশ/i.test(l)?'🚓':'🚨';
const Card=({children,c='',...p})=><div {...p} className={'bg-white rounded-3xl shadow-lg shadow-indigo-100 p-5 mb-4 border border-indigo-50 '+c}>{children}</div>;
const Btn=({className='bg-gradient-to-r from-indigo-500 to-cyan-500',...p})=><button {...p} className={'px-4 py-2 rounded-full text-white font-medium shadow hover:opacity-90 transition '+className}/>;
const In=p=><input {...p} className="border border-indigo-100 rounded-full px-4 py-2 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-300"/>;
const Sl=({className='',...p})=><select {...p} className={'border border-indigo-100 rounded-full px-3 py-2 bg-white '+className}/>;
const H=({children})=><h3 className="font-semibold mb-3 text-lg">{children}</h3>;
const L=({n,children})=><div className="flex-1 min-w-[140px]"><div className="text-xs text-gray-500 ml-2 mb-1">{n}</div>{children}</div>;
const Logo=({size=56})=><svg width={size} height={size} viewBox="0 0 64 64"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f59e0b"/><stop offset="1" stopColor="#ec4899"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="#eef2ff"/><circle cx="32" cy="22" r="8.5" fill="url(#lg)"/><path d="M20 38q12-9 24 0" fill="none" stroke="url(#lg)" strokeWidth="5" strokeLinecap="round"/><path d="M11 36q4 22 21 22t21-22" fill="none" stroke="#6366f1" strokeWidth="5" strokeLinecap="round"/><path d="M48 9c-2-3-6-1-5 2 1 2 5 5 5 5s4-3 5-5c1-3-3-5-5-2z" fill="#06b6d4"/></svg>;
const Brand=({size})=><div className="flex items-center gap-2"><Logo size={size}/><div className="leading-tight"><b className="text-lg block">শিশু বন্ধন</b><small className="uppercase tracking-widest text-[10px] opacity-80">Shishu Bondhon</small></div></div>;
const Pick=({kids,kid,set})=>kids.length>1?<Sl className="mb-4" value={kid?.id} onChange={e=>set(kids.find(k=>k.id==e.target.value))}>{kids.map(k=><option key={k.id} value={k.id}>{k.name}</option>)}</Sl>:null;
const Nav = ({ tabs, tab, set, badge = {} }) => {
  const { t, lang } = useL();
  const [open, setOpen] = useState(true);

  return (
    <aside className={`${open ? 'w-60' : 'w-16'} shrink-0 bg-white/95 backdrop-blur-md border-r border-amber-200 min-h-[calc(100vh-64px)] p-3 flex flex-col justify-between transition-all duration-300 shadow-sm rounded-r-2xl`}>
      <div>
        {/* সাইডবার ছোট-বড় করার বাটন */}
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded-lg text-slate-500 hover:bg-amber-100 hover:text-orange-600 transition"
            title="Toggle Sidebar"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>
        </div>

        {/* মেনু ট্যাব লিস্ট */}
        <div className="flex flex-col gap-1.5">
          {tabs.map(([k, e]) => (
            <button
              key={k}
              onClick={() => set(k)}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                tab === k
                  ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-md'
                  : 'text-slate-700 hover:bg-amber-50 hover:text-orange-600'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <span className="text-lg">{e}</span>
                {open && <span className="truncate">{t(k)}</span>}
              </span>
              {open && badge[k] > 0 && (
                <span className={`px-2 py-0.5 text-xs rounded-full ${tab === k ? 'bg-white text-orange-600' : 'bg-red-500 text-white'}`}>
                  {badge[k]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* একদম নিচে Settings বাটন */}
      <div className="pt-3 border-t border-amber-100">
        <button
          onClick={() => set('settings')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            tab === 'settings'
              ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-md'
              : 'text-slate-700 hover:bg-amber-50 hover:text-orange-600'
          }`}
        >
          <span className="text-lg">⚙️</span>
          {open && <span>{lang === 'bn' ? 'সেটিংস' : 'Settings'}</span>}
        </button>
      </div>
    </aside>
  );
};

const SettingsView = () => {
  const { lang, setLang, user } = useL();

 const email = getUserEmail(user);

  const [soundAlert, setSoundAlert] = useState(() => localStorage.getItem('sb_sound') !== 'off');
  const [largeText, setLargeText] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('dark_' + email) === 'on');
  const [brightness, setBrightness] = useState(100);

  useEffect(() => {
    const saved = localStorage.getItem('dark_' + email) === 'on';
    setDarkMode(saved);
    document.documentElement.classList.toggle('dark-mode', saved);
  }, [email]);

  const toggleFontSize = () => {
    const next = !largeText;
    setLargeText(next);
    document.documentElement.style.fontSize = next ? '18px' : '16px';
  };

  const handleToggleSound = () => {
    const next = !soundAlert;
    setSoundAlert(next);
    localStorage.setItem('sb_sound', next ? 'on' : 'off');
    if (next) playNotificationSound(true);
  };

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('dark_' + email, next ? 'on' : 'off');
    document.documentElement.classList.toggle('dark-mode', next);
  };

  const handleBrightness = (e) => {
    const val = e.target.value;
    setBrightness(val);
    document.documentElement.style.filter = `brightness(${val}%)`;
  };

  return (
    <Card>
      {/* তোমার আগের return এর ভেতরের JSX (লাইন 299 থেকে 426) এখানে থাকবে */}
       <H>⚙️ {lang === 'bn' ? 'অ্যাপ সেটিংস ও পছন্দসমূহ' : 'App Settings & Preferences'}</H>
      
      <div className="space-y-4 text-sm text-slate-700">
        
        {/* ১. লাইট ও ডার্ক মোড (Light / Dark Mode) */}
        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex flex-wrap justify-between items-center gap-3">
          <div>
            <p className="font-bold text-base text-slate-800">
              {darkMode ? '🌙' : '☀️'} {lang === 'bn' ? 'থিম মোড (Light / Dark)' : 'Theme Mode (Light / Dark)'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn' ? 'দিনের বা রাতের ব্যবহারের জন্য ডার্ক বা লাইট মোড বেছে নিন' : 'Switch between Light and Dark appearance'}
            </p>
          </div>
          <button
            onClick={toggleDarkMode}
            className={`px-4 py-2.5 rounded-xl font-semibold text-xs shadow-sm transition flex items-center gap-2 ${
              darkMode
                ? 'bg-slate-800 text-yellow-300 border border-slate-600'
                : 'bg-gradient-to-r from-orange-600 to-amber-500 text-white'
            }`}
          >
            {darkMode
              ? (lang === 'bn' ? '☀️ লাইট মোড চালু করুন' : '☀️ Switch to Light')
              : (lang === 'bn' ? '🌙 ডার্ক মোড চালু করুন' : '🌙 Switch to Dark')}
          </button>
        </div>

        {/* ২. স্ক্রিন ব্রাইটনেস স্লাইডার (Brightness Control) */}
        <div className="p-4 rounded-2xl bg-white border border-amber-100">
          <div className="flex justify-between items-center mb-2">
            <div>
              <p className="font-bold text-base text-slate-800">
                🔆 {lang === 'bn' ? 'স্ক্রিন ব্রাইটনেস (Brightness)' : 'Screen Brightness'}
              </p>
              <p className="text-xs text-slate-500">
                {lang === 'bn' ? 'চোখের আরামের জন্য স্ক্রিনের আলো কমান বা বাড়ান' : 'Adjust screen brightness for eye comfort'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-orange-100 text-orange-700 font-bold text-xs">
              {brightness}%
            </span>
          </div>
          <input
            type="range"
            min="50"
            max="110"
            value={brightness}
            onChange={handleBrightness}
            className="w-full accent-orange-500 cursor-pointer h-2 bg-amber-100 rounded-lg"
          />
        </div>

        {/* ৩. ভাষা পরিবর্তন */}
        <div className="p-4 rounded-2xl bg-white border border-amber-100 flex flex-wrap justify-between items-center gap-3">
          <div>
            <p className="font-bold text-base text-slate-800">
              🌐 {lang === 'bn' ? 'অ্যাপের ভাষা (Language)' : 'App Language'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn' ? 'আপনার সুবিধামতো বাংলা বা ইংরেজি বেছে নিন' : 'Choose your preferred language'}
            </p>
          </div>
          <button
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
            className="px-4 py-2 rounded-xl bg-orange-500 text-white font-semibold text-xs hover:bg-orange-600 transition"
          >
            {lang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
          </button>
        </div>

        {/* ৪. জরুরি নোটিফিকেশন ও সাউন্ড অ্যালার্ট */}
        <div className="p-4 rounded-2xl bg-white border border-amber-100 flex justify-between items-center gap-3">
          <div>
            <p className="font-bold text-base text-slate-800">
              🔔 {lang === 'bn' ? 'নোটিফিকেশন সাউন্ড ' : 'Notifications Sound'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn' ? 'নোটিফিকেশন সাউন্ড চালু বা বন্ধ রাখুন' : 'Turn notification sound on & off'}
            </p>
          </div>
          <button
  onClick={handleToggleSound}
  style={{ backgroundColor: soundAlert ? '#f97316' : '#64748b' }}
  className="w-12 h-6 rounded-full p-1 transition-colors duration-300 flex items-center"
  title={soundAlert ? 'Sound On' : 'Sound Off'}
>
  <div
    style={{ backgroundColor: '#ffffff' }}
    className={`w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
      soundAlert ? 'translate-x-6' : 'translate-x-0'
    }`}
  />
</button>

        </div>

        {/* ৫. চোখের আরামের জন্য লেখার সাইজ */}
        <div className="p-4 rounded-2xl bg-white border border-amber-100 flex justify-between items-center gap-3">
          <div>
            <p className="font-bold text-base text-slate-800">
              Aa {lang === 'bn' ? 'বড় ফন্ট সাইজ (Large Text)' : 'Large Text Mode'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn' ? 'সহজে পড়ার জন্য পুরো অ্যাপের লেখা বড় করুন' : 'Increase text size across the app for easier reading'}
            </p>
          </div>
         <button
  onClick={toggleFontSize}
  style={{
    backgroundColor: darkMode ? '#334155' : largeText ? '#ffedd5' : '#f1f5f9',
    color: darkMode ? '#ffffff' : largeText ? '#c2410c' : '#334155',
    borderColor: darkMode ? '#475569' : '#cbd5e1',
  }}
  className="px-4 py-2 rounded-xl font-semibold text-xs border transition"
>
  {largeText
    ? (lang === 'bn' ? 'চালু আছে (Normal করুন)' : 'On (Reset)')
    : (lang === 'bn' ? 'বড় করুন' : 'Enable')}
</button>

        </div>
   
    </div>  
    </Card>
  );
};




function DialogHost(){
 const{t}=useL();const[d,set]=useState(null),[msg,setMsg]=useState(''),[v,setV]=useState({});
 useEffect(()=>{setDlg=set;setToastS=m=>{setMsg(m);setTimeout(()=>setMsg(''),2800);};},[]);
 useEffect(()=>{if(d&&d.type==='form')setV(Object.fromEntries(d.fields.map(f=>[f.k,f.v??''])));},[d]);
 const close=x=>{d.r(x);set(null);};
 return <>{d&&<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"><div className="bg-white rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-auto">
  {d.type==='ask'?<><h3 className="font-semibold mb-2">⚠️ {t('confirm')}</h3><p className="mb-4">{d.msg}</p><div className="flex justify-end gap-2"><Btn className="bg-gray-400" onClick={()=>close(false)}>{t('cancel')}</Btn><Btn className="bg-red-600" onClick={()=>close(true)}>{t('yes')}</Btn></div></>
  :<><h3 className="font-semibold mb-3">✏️ {d.title}</h3>{d.fields.map(f=><div key={f.k}><div className="text-xs text-gray-500 ml-2 mb-1">{f.l}</div>
   {f.o?<Sl className="w-full mb-2" value={v[f.k]??''} onChange={e=>setV({...v,[f.k]:e.target.value})}><option value="">{t('none')}</option>{f.o.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Sl>
   :<In type={f.type||'text'} value={v[f.k]??''} onChange={e=>setV({...v,[f.k]:e.target.value})}/>}</div>)}
   <div className="flex justify-end gap-2 mt-2"><Btn className="bg-gray-400" onClick={()=>close(null)}>{t('cancel')}</Btn><Btn onClick={()=>close(v)}>{t('save')}</Btn></div></>}
 </div></div>}{msg&&<div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-2 rounded-full z-50 shadow-lg max-w-[90vw] text-center">{msg}</div>}</>;
}

function Login({onLogin,onBack}){
 const{t,lang,setLang}=useL();const[f,setF]=useState({email:'',password:''}),[err,setErr]=useState('');
 const go=async()=>{try{const d=await api('/login','POST',f);localStorage.token=d.token;localStorage.user=JSON.stringify(d.user);onLogin(d.user);}catch{setErr(t('invalid'));}};
 return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 p-4"><div className="w-full max-w-sm"><Card c="text-center"><div className="flex justify-center"><Logo size={72}/></div>
  <h1 className="text-3xl font-bold mt-2">শিশু বন্ধন</h1><p className="uppercase tracking-widest text-xs text-gray-500 mb-4">Shishu Bondhon</p>
  <In placeholder={t('email')} onChange={e=>setF({...f,email:e.target.value})}/><In type="password" placeholder={t('password')} onKeyDown={e=>e.key==='Enter'&&go()} onChange={e=>setF({...f,password:e.target.value})}/><div className="text-right mt-1 mb-2">
  <button
    type="button"
    onClick={() => setErr(lang === 'bn' ? 'পাসওয়ার্ড রিসেট করতে আপনার সেন্টার অ্যাডমিনের সাথে যোগাযোগ করুন।' : 'Contact your center admin to reset your password.')}
    className="text-xs font-semibold text-orange-600 hover:underline"
  >
    {lang === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
  </button>
</div>

  <p className="text-red-600 min-h-[1.5rem]">{err}</p><Btn className="w-full py-3 bg-gradient-to-r from-indigo-500 to-cyan-500" onClick={go}>{t('login')}</Btn>
  <div className="mt-3 flex justify-center gap-4 text-sm"><button className="text-gray-500" onClick={onBack}>{t('back')}</button><button className="text-indigo-600" onClick={()=>setLang(lang==='bn'?'en':'bn')}>{lang==='bn'?'English':'বাংলা'}</button></div></Card></div></div>;
}

const Profile=({kid})=>{const{t}=useL();return <Card c="!p-0 overflow-hidden"><div className="bg-gradient-to-r from-indigo-500 to-cyan-500 text-white p-5 flex gap-4 items-center"><div className="w-16 h-16 rounded-full bg-white/30 flex items-center justify-center text-3xl">🧒</div>

<div> <b className="text-xl">{kid.name}{kid.age != null && <span className="text-sm font-normal opacity-90"> · {kid.age} {localStorage.lang === 'bn' ? 'বছর' : 'yrs'}</span>}</b>
 <div className="flex flex-wrap gap-1 mt-1 text-xs">{[[t('batch'),kid.batch],[t('teacher'),kid.teacher_name],[t('parent'),kid.parent_name],[localStorage.lang==='bn'?'ঠিকানা':'Address',kid.parent_address]].map(([a,b])=><span key={a} className="bg-white/25 rounded-full px-2 py-0.5">{a}: {b||'—'}</span>)}<span className="bg-red-100 text-red-700 rounded-full px-2 py-0.5">{t('allergy')}: {kid.allergies||'—'}</span></div></div></div></Card>;};

function Feed({kid,limit,go}){
 const{t,f}=useL();const[list,setList]=useState([]),[date,setDate]=useState('');
 const load=()=>api(`/activities/${kid.id}${date?'?date='+date:''}`).then(setList).catch(()=>{});
 useEffect(()=>{load();const s=connect();s.on('activity',load);return()=>s.disconnect();},[kid.id,date]);
 const shown=limit?list.slice(0,limit):list;
 return <Card><H>📒 {t('feed')}: {kid.name}</H>{!limit&&<input type="date" value={date} onChange={e=>setDate(e.target.value)} className="border border-indigo-100 rounded-full px-3 py-1 mb-2"/>}
  {shown.map(a=><div key={a.id} className="flex gap-3 items-center border-t py-2"><div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-xl">{IC[a.type]}</div>
   <div className="flex-1"><b>{t(a.type)}</b>{a.type==='toilet'&&<> ({t(a.toilet_type)} {a.event_time}{a.irregular?<b className="text-red-600"> ⚠ {t('irregular')}</b>:''})</>} {a.detail&&<>· {a.detail}</>}</div><small className="text-gray-500">{f(a.created_at)}</small></div>)}
  {!shown.length&&<p className="text-gray-500">{t('noupdates')}</p>}{limit&&go&&<button className="text-indigo-600 text-sm mt-2" onClick={go}>{t('viewall')}</button>}</Card>;
}

function Chat({peerId}){
 const{t,f}=useL();const[msgs,setMsgs]=useState([]),[body,setBody]=useState(''),[rec,setRec]=useState(null),me=JSON.parse(localStorage.user),chunks=useRef([]),box=useRef();
 const load=()=>api('/messages/'+peerId).then(setMsgs).catch(()=>{});
 useEffect(()=>{if(!peerId)return;load();const s=connect();s.on('message',load);return()=>s.disconnect();},[peerId]);
 useEffect(()=>{if(box.current)box.current.scrollTop=box.current.scrollHeight;},[msgs]);
 if(!peerId)return <Card>{t('nopeer')}</Card>;
 const sendFile=async(file,kind)=>{const fd=new FormData();fd.append('receiver_id',peerId);fd.append('kind',kind);fd.append('file',file,file.name);try{await api('/messages','POST',fd);load();}catch(e){toast('⚠ '+e.message);}};
 const send=async()=>{if(!body.trim())return;try{await api('/messages','POST',{receiver_id:peerId,body});setBody('');load();}catch(e){toast('⚠ '+e.message);}};
 const toggleRec=async()=>{
  if(rec){rec.stop();setRec(null);return;}
  try{const st=await navigator.mediaDevices.getUserMedia({audio:true});
   const mime=['audio/webm','audio/mp4','audio/ogg'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||'';
   const mr=new MediaRecorder(st,mime?{mimeType:mime}:undefined);chunks.current=[];
   mr.ondataavailable=e=>e.data.size&&chunks.current.push(e.data);
   mr.onstop=()=>{st.getTracks().forEach(x=>x.stop());const ext=mime.includes('mp4')?'m4a':mime.includes('ogg')?'ogg':'webm';sendFile(new File(chunks.current,'voice.'+ext,{type:mime||'audio/webm'}),'voice');};
   mr.start();setRec(mr);
  }catch{if(MOCK){sendFile(new File([tone()],'voice.wav',{type:'audio/wav'}),'voice');toast(t('micblocked'));}else toast('⚠ '+t('nomic'));}};
 return <Card><H>💬 {t('messages')}</H><div ref={box} className="h-64 overflow-y-auto mb-3 space-y-1">{msgs.map(m=><div key={m.id} className={m.sender_id===me.id?'text-right':''}>
  <div className={'inline-block rounded-2xl px-3 py-2 text-left max-w-[85%] '+(m.sender_id===me.id?'bg-indigo-500 text-white':'bg-indigo-50')}>
   {m.kind==='voice'?<audio controls preload="metadata" src={mediaUrl(m.media)} className="max-w-full"/>:m.kind==='image'?<img className="w-44 rounded-xl" src={mediaUrl(m.media)}/>:m.body}</div><div className="text-[10px] text-gray-400 mx-1">{f(m.created_at)}</div></div>)}</div>
  <div className="flex gap-2 items-start"><In value={body} placeholder={t('typemsg')} onChange={e=>setBody(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()}/><Btn onClick={send}>{t('send')}</Btn>
   <label className="px-3 py-2 rounded-full bg-gray-500 text-white cursor-pointer">🖼<input type="file" accept="image/*" hidden onChange={e=>e.target.files[0]&&sendFile(e.target.files[0],'image')}/></label>
   <Btn className={rec?'bg-red-600 animate-pulse':'bg-gray-500'} onClick={toggleRec}>{rec?'⏹':'🎤'}</Btn></div></Card>;
}

function NoticeList({limit}){ // read-only (teachers & parents)
 const{t,f}=useL();const[l,setL]=useState([]);const load=()=>api('/notices').then(setL).catch(()=>{});
 useEffect(()=>{load();const s=connect();s.on('notice',load);return()=>s.disconnect();},[]);
 return <Card><H>📌 {t('noticeboard')}</H>{(limit?l.slice(0,limit):l).map(n=><div key={n.id} className="border-l-4 border-indigo-400 bg-indigo-50 rounded-xl p-3 mb-2"><b>{n.title}</b> <small className="text-indigo-600">· {n.batch||t('allb')}</small><p>{n.body}</p><small className="text-gray-500">{f(n.created_at)}</small></div>)}{!l.length&&<p className="text-gray-500">{t('nonotice')}</p>}</Card>;
}

function Parent(){
 const{t}=useL();const[tab,setTab]=useState('home'),[kids,setKids]=useState([]),[kid,setKid]=useState(null);
 useEffect(()=>{api('/children').then(k=>{setKids(k);setKid(k[0]||null);});},[]);
 return <div className="flex flex-col md:flex-row gap-5 items-start">
<Nav tabs={[['home','🏠'],['activity','📒'],['messages','💬'],['notices','📌'],['medical','🩺'],['fees','💰'],['progress','🌱'],['photos','📷'],['calendar','📅'],['complaints','🗣️']]} tab={tab} set={setTab}/>
<div className="flex-1 min-w-0 w-full">{tab === 'settings' && <SettingsView />}

  {tab==='notices'?<NoticeList/>:!kid?<Card>{t('nochild')}</Card>:<><Pick kids={kids} kid={kid} set={setKid}/>
  {tab==='home'&&<><Profile kid={kid}/><Feed kid={kid} limit={3} go={()=>setTab('activity')}/><NoticeList limit={1}/><SafePickup role="parent" /></>}
   {tab==='activity'&&<Feed kid={kid}/>}{tab==='messages'&&<Chat peerId={kid.teacher_id}/>}{tab==='medical'&&<Medical kid={kid} role="parent" onSaved={()=>{api('/children').then(k=>{setKids(k);setKid(k.find(c=>c.id===kid.id)||k[0]||null);});toast('✔ '+t('saved'));}} />}{tab==='fees'&&<Fees kid={kid} role="parent"/>}{tab==='progress'&&<Progress kid={kid} role="parent"/>}{tab==='photos'&&<Gallery kid={kid}/>}{tab==='calendar'&&<Events role="parent"/>}{tab==='complaints'&&<Complaints kid={kid} role="parent"/>}</>}</div></div>;

}

function Attendance(){
 const{t}=useL();const[l,setL]=useState([]);const load=()=>api('/attendance/today').then(setL);useEffect(()=>{load();},[]);
 const mark=(id,status)=>api('/attendance','POST',{child_id:id,status}).then(()=>{load();toast(t('saved'));}).catch(e=>toast('⚠ '+e.message));
 return <Card><H>✅ {t('attendance')}</H>{l.map(c=><div key={c.child_id} className="flex flex-wrap gap-2 items-center justify-between py-2 border-t"><b>{c.name}</b>
  <div className="flex gap-1 bg-indigo-50 rounded-full p-1">{['present','late','absent'].map(s=><button key={s} onClick={()=>mark(c.child_id,s)} className={'px-3 py-1 rounded-full text-sm '+(c.status===s?'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white':'text-gray-500')}>{t(s)}</button>)}</div></div>)}{!l.length&&<p>{t('nochildt')}</p>}</Card>;
}

function PostActivity({kid}){
 const{t}=useL();const[f,setF]=useState({type:'meal',detail:'',toilet_type:'pee',event_time:'',irregular:false}),[file,setFile]=useState(null);
 const go=async()=>{const fd=new FormData();fd.append('child_id',kid.id);Object.entries({...f,irregular:f.irregular?'1':'0'}).forEach(([k,v])=>fd.append(k,v));if(file)fd.append('photo',file);
  try{await api('/activities','POST',fd);setF({...f,detail:''});setFile(null);toast('✔ '+t('posted'));}catch(e){toast('⚠ '+e.message);}};
 return <Card><H>✏️ {t('postupdate')}: {kid.name}</H><Sl className="mb-2" value={f.type} onChange={e=>setF({...f,type:e.target.value})}>{Object.keys(IC).map(k=><option key={k} value={k}>{IC[k]} {t(k)}</option>)}</Sl>
  {f.type==='toilet'&&<div className="flex gap-2 items-center flex-wrap mb-2"><Sl value={f.toilet_type} onChange={e=>setF({...f,toilet_type:e.target.value})}><option value="pee">{t('pee')}</option><option value="poop">{t('poop')}</option></Sl>
   <input type="time" className="border border-indigo-100 rounded-full px-3 py-2" value={f.event_time} onChange={e=>setF({...f,event_time:e.target.value})}/><label><input type="checkbox" checked={f.irregular} onChange={e=>setF({...f,irregular:e.target.checked})}/> {t('irregular')}</label></div>}
  <In placeholder={t('h_'+f.type)} value={f.detail} onChange={e=>setF({...f,detail:e.target.value})}/>
  <label className="block mb-3 text-sm text-gray-500 cursor-pointer">📷 {t('attachphoto')} {file&&'✓'}<input type="file" accept="image/*" hidden onChange={e=>setFile(e.target.files[0])}/></label><Btn onClick={go}>{t('submit')}</Btn></Card>;
}

function SOS(){
 const{t,cl}=useL();const[cs,setCs]=useState([]);useEffect(()=>{api('/contacts').then(setCs);},[]);
 const fire=async c=>{if(!await ask(t('sendsos')+' '+cl(c.label)+'?'))return;
  const send=async location=>{try{await api('/sos','POST',{contact_id:c.id,location});toast('🚨 '+t('sossent'));}catch(e){toast('⚠ '+e.message);}};
  navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>send(`${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`),()=>send(t('center')),{timeout:2000}):send(t('center'));};
 return <Card c="border-2 border-red-300"><H>🚨 {t('sos')}</H><div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{cs.map(c=><button key={c.id} onClick={()=>fire(c)} className="rounded-2xl py-5 text-white bg-gradient-to-br from-red-500 to-orange-500 flex flex-col items-center shadow"><span className="text-3xl">{cIcon(c.label)}</span><b>{cl(c.label)}</b><small>{c.phone}</small></button>)}</div>{!cs.length&&<p>{t('nocontacts')}</p>}</Card>;
}

function Teacher(){
 const{t}=useL();const[tab,setTab]=useState('overview'),[kids,setKids]=useState([]),[kid,setKid]=useState(null),[att,setAtt]=useState([]);
 useEffect(()=>{api('/children').then(k=>{setKids(k);setKid(k[0]||null);});api('/attendance/today').then(setAtt);},[tab]);
 const c=s=>att.filter(x=>x.status===s).length;
 const tiles=[[t('children'),att.length],[t('present'),c('present')],[t('absent')+' / '+t('late'),c('absent')+c('late')],[t('unmarked'),att.filter(x=>!x.status).length]];
 return <div className="flex flex-col md:flex-row gap-5 items-start">

 <Nav tabs={[['overview','📊'],['attendance','✅'],['updates','✏️'],['messages','💬'],['notices','📌'],['sos','🚨'],['progress','🌱'],['calendar','📅']]} tab={tab} set={setTab}/>
   <div className="flex-1 min-w-0 w-full">{tab === 'settings' && <SettingsView />}
  {tab==='overview'&&<><div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-center">{tiles.map(([k,n])=><div key={k} onClick={()=>setTab('attendance')} className="cursor-pointer bg-white rounded-3xl shadow p-4"><div className="text-3xl font-bold">{n}</div><small>{k}</small></div>)}</div>
   <Card onClick={()=>setTab('sos')} c="cursor-pointer border-red-200"><H>🚨 {t('sos')}</H><p>{t('sostap')}</p></Card><Card onClick={()=>setTab('updates')} c="cursor-pointer"><H>✏️ {t('updates')}</H><p>{t('postdaily')}</p></Card>
   <NoticeList limit={1}/><SafePickup role="teacher" /><Card><H>🧒 {t('children')}</H>{kids.map(k=><div key={k.id} className="border-t py-2 text-sm"><b>{k.name}{k.age!=null&&' · '+k.age}</b><div className="text-xs text-gray-500">{k.parent_name} · {k.parent_phone||'—'} · 🏠 {k.parent_address||'—'}</div></div>)}</Card>
   

</>}
  {tab==='attendance'&&<Attendance/>}{tab==='notices'&&<NoticeList/>}{tab==='sos'&&<SOS/>}{tab==='calendar'&&<Events role="teacher"/>}
  {(tab==='updates'||tab==='messages')&&(kid?<><Pick kids={kids} kid={kid} set={setKid}/>{tab==='updates'?<><PostActivity kid={kid}/><Feed kid={kid}/></>:<Chat peerId={kid.parent_id}/>}</>:<Card>{t('nochildt')}</Card>)}{tab==='progress'&&(kid?<><Pick kids={kids} kid={kid} set={setKid}/><Progress kid={kid} role="teacher"/></>:<Card>{t('nochildt')}</Card>)}</div></div>;
;
}

function Admin(){
 const{t,f,cl}=useL();
 const[tab,setTab]=useState('overview'),[users,setUsers]=useState([]),[batches,setB]=useState([]),[kids,setK]=useState([]),[inc,setInc]=useState([]),[cs,setCs]=useState([]),[stats,setS]=useState({}),[att,setAtt]=useState([]),[log,setLog]=useState([]),[notes,setNotes]=useState([]),[q,setQ]=useState(''),[ef,setEf]=useState('all');
 const P0={name:'',phone:'',email:'',password:'',address:''};
 const[u,setU]=useState({...P0,role:'parent'}),[ch,setCh]=useState({name:'',age:'',batch_id:'',allergies:'',parent_id:''}),[pn,setPn]=useState(P0),[pm,setPm]=useState('new'),[b,setBn]=useState({name:'',teacher_id:''}),[c,setC]=useState({label:'',phone:''}),[nt,setNt]=useState({title:'',body:'',batch_id:''});
 const load=()=>{api('/users').then(setUsers);api('/batches').then(setB);api('/children').then(setK);api('/incidents').then(setInc);api('/stats').then(setS);api('/reports/attendance').then(setAtt);api('/audit').then(setLog);api('/contacts').then(setCs);api('/notices').then(setNotes);};
 useEffect(()=>{load();const s=connect();s.on('sos',load);return()=>s.disconnect();},[]);
 const act=async(p,ok)=>{try{await p;ok&&toast(ok);return true;}catch(e){toast('⚠ '+e.message);return false;}finally{load();}};
 const tc=users.filter(x=>x.role==='teacher'),pc=users.filter(x=>x.role==='parent'),open=inc.filter(i=>i.status==='open');
 const at=a=>{const[k,...p]=a.split('|'),m=t('a_'+k);return m==='a_'+k?a:m+(p.length?': '+p.join(' · '):'');};
  const upd=(k,p)=>api('/children/'+k.id,'PUT',{name:k.name,batch_id:k.batch_id,parent_id:k.parent_id,allergies:k.allergies,age:k.age,active:k.active,...p});
 const enroll=async()=>{if(!ch.name.trim()||!ch.batch_id)return toast(t('fillchild'));if(pm==='new'&&(!pn.name||!pn.email||!pn.password))return toast(t('fillparent'));if(pm==='old'&&!ch.parent_id)return toast(t('chooseparent'));
  if(await act(api('/children','POST',pm==='new'?{...ch,parent_id:'',parent:pn}:ch),t('enrolled'))){setCh({name:'',age:'',batch_id:'',allergies:'',parent_id:''});setPn(P0);}};
 const tabs=[['overview','📊'],['enrollment','🧒'],['users','👥'],['batches','🏫'],['emergency','🚨'],['notices','📌'],['reports','🧾'],['fees','💰'],['calendar','📅'],['complaints','🗣️']];
 const list=kids.filter(k=>(ef==='all'||(ef==='active')===!!k.active)&&k.name.toLowerCase().includes(q.toLowerCase()));
 const SelB=({v,on,l,ph})=><Sl value={v||''} onChange={e=>on(e.target.value)}><option value="">{ph}</option>{l.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Sl>;
 const sm='px-3 py-1 text-sm ';
 return <div className="flex flex-col md:flex-row gap-5 items-start">

  <Nav tabs={tabs} tab={tab} set={setTab} badge={{emergency:open.length}}/>
  <div className="flex-1 min-w-0 w-full">
{tab === 'settings' && <SettingsView />}

  {open.length>0&&tab!=='emergency'&&<Card c="bg-red-100 border-red-400 cursor-pointer" onClick={()=>setTab('emergency')}>🚨 {open.length} {t('openbanner')} — {t('viewall')}</Card>}
  {tab==='overview'&&<><div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-center">{[['teachers',stats.teachers,'users'],['parents',stats.parents,'users'],['children',stats.children,'enrollment'],['opensos',stats.open_incidents,'emergency']].map(([k,n,g])=><div key={k} onClick={()=>setTab(g)} className="cursor-pointer bg-white rounded-3xl shadow p-4 hover:shadow-xl transition"><div className="text-3xl font-bold">{n}</div><small>{t(k)}</small></div>)}</div>
   <Card c="cursor-pointer" onClick={()=>setTab('batches')}><H>🏫 {t('batches')}</H>{batches.map(x=><div key={x.id} className="border-t py-2 flex justify-between"><b>{x.name}</b><span className="text-gray-500">{(tc.find(y=>y.id===x.teacher_id)||{}).name||'—'} · {kids.filter(k=>k.batch_id===x.id&&k.active).length} {t('children')}</span></div>)}</Card>
   <Card c="cursor-pointer" onClick={()=>setTab('emergency')}><H>📞 {t('contacts')}</H><div className="flex flex-wrap gap-2">{cs.map(x=><span key={x.id} className="bg-red-50 rounded-full px-3 py-1">{cIcon(x.label)} {cl(x.label)}: {x.phone}</span>)}</div></Card>
   <Card c="cursor-pointer" onClick={()=>setTab('notices')}><H>📌 {t('noticeboard')}</H>{notes.slice(0,2).map(n=><div key={n.id} className="border-t py-1"><b>{n.title}</b> <small className="text-gray-500">{f(n.created_at)}</small></div>)}{!notes.length&&<p className="text-gray-500">{t('nonotice')}</p>}</Card>
   <Card c="cursor-pointer" onClick={()=>setTab('reports')}><H>🕒 {t('recent')}</H>{log.slice(0,4).map(l=><div key={l.id} className="text-sm border-t py-1">{f(l.created_at)} · {l.name} · {at(l.action)}</div>)}{!log.length&&<p className="text-gray-500">{t('noaudit')}</p>}</Card></>}
  {tab==='enrollment'&&<><Card><H>➕ {t('enrollnew')}</H><div className="flex gap-2 flex-wrap"><L n={t('childname')+' *'}><In value={ch.name} onChange={e=>setCh({...ch,name:e.target.value})}/></L><L n="বয়স (Age)"><In type="number" min="0" max="12" value={ch.age} onChange={e=>setCh({...ch,age:e.target.value})}/></L><L n={t('allergy')}><In value={ch.allergies} onChange={e=>setCh({...ch,allergies:e.target.value})}/></L>
    <L n={t('batch')+' *'}><SelB v={ch.batch_id} on={v=>setCh({...ch,batch_id:v})} l={batches} ph={t('selbatch')}/></L></div>{!batches.length&&<p className="text-sm text-gray-500">{t('needbatch')}</p>}
    <h3 className="font-semibold mt-4 mb-2">👪 {t('guardian')}</h3><Sl className="mb-2" value={pm} onChange={e=>setPm(e.target.value)}><option value="new">{t('newparent')}</option>{pc.length>0&&<option value="old">{t('oldparent')}</option>}</Sl>
    {pm==='new'?<div className="flex gap-2 flex-wrap">{[['name',t('pname')+' *'],['phone',t('phone')],['email',t('email')+' *'],['password',t('password')+' *'],['address','ঠিকানা (Address)']].map(([k,n])=><L key={k} n={n}><In value={pn[k]} onChange={e=>setPn({...pn,[k]:e.target.value})}/></L>)}</div>
     :<L n={t('chooseparent')}><SelB v={ch.parent_id} on={v=>setCh({...ch,parent_id:v})} l={pc} ph={t('chooseparent')}/></L>}<Btn className="mt-3 bg-gradient-to-r from-indigo-500 to-cyan-500" onClick={enroll}>{t('enrollbtn')}</Btn></Card>
   <Card><H>🧒 {t('enrolledlist')} ({kids.filter(k=>k.active).length} {t('active')} / {kids.length})</H><div className="flex gap-2 mb-3"><In placeholder={t('search')} value={q} onChange={e=>setQ(e.target.value)}/>
    <Sl className="mb-2" value={ef} onChange={e=>setEf(e.target.value)}><option value="all">{t('all')}</option><option value="active">{t('active')}</option><option value="inactive">{t('inactive')}</option></Sl></div>
    {list.map(k=><div key={k.id} className={'flex flex-wrap gap-2 items-center border-t py-2 '+(k.active?'':'opacity-50')}><div className="flex-1 min-w-[110px]"><b>{k.name}{k.age!=null&&<span className="text-xs text-gray-500 font-normal"> · {k.age} yr</span>}</b><br/><small className="text-gray-500">{k.allergy||k.allergies||'—'} · {k.active?t('active'):t('inactive')}</small></div>
     <SelB v={k.batch_id} on={v=>act(upd(k,{batch_id:v}),t('saved'))} l={batches} ph={t('batch')}/><SelB v={k.parent_id} on={v=>act(upd(k,{parent_id:v}),t('saved'))} l={pc} ph={t('parent')}/>
     <Btn className={sm+(k.active?'bg-gray-500':'bg-green-600')} onClick={()=>act(upd(k,{active:!k.active}),t('saved'))}>{k.active?t('deactivate'):t('activate')}</Btn>
     <Btn className={sm+'bg-gray-500'} onClick={async()=>{const r=await form(t('edit'),[{k:'name',l:t('childname'),v:k.name},{k:'allergies',l:t('allergy'),v:k.allergies},{k:'age',l:'বয়স (Age)',v:k.age},{k:'parent_address',l:'অভিভাবকের ঠিকানা (Address)',v:k.parent_address}]);if(r&&r.name)act(upd(k,r),t('saved'));}}>{t('edit')}</Btn>
     <Btn className={sm+'bg-red-500'} onClick={async()=>{if(await ask(t('removeq')+' '+k.name))act(api('/children/'+k.id,'DELETE'),t('removed'));}}>{t('remove')}</Btn></div>)}{!list.length&&<p className="text-gray-500">{t('nomatch')}</p>}</Card></>}
  {tab==='users'&&<><Card><H>➕ {t('adduser')}</H><div className="flex gap-2 flex-wrap">{[['name',t('name')],['email',t('email')],['phone',t('phone')],['password',t('password')]].map(([k,n])=><L key={k} n={n+(k==='phone'?'':' *')}><In value={u[k]} onChange={e=>setU({...u,[k]:e.target.value})}/></L>)}
    <L n={t('role')}><Sl className="w-full" value={u.role} onChange={e=>setU({...u,role:e.target.value})}><option value="parent">{t('parent')}</option><option value="teacher">{t('teacher')}</option></Sl></L></div>
    <Btn className="mt-2 bg-gradient-to-r from-indigo-500 to-cyan-500" onClick={async()=>{if(!u.name||!u.email||!u.password)return toast(t('fillall'));if(await act(api('/users','POST',u),t('added')))setU({...P0,role:'parent'});}}>{t('add')}</Btn></Card>
   <Card><H>👥 {t('userlist')}</H>{users.filter(x=>x.role!=='admin').map(x=><div key={x.id} className="flex flex-wrap justify-between items-center gap-2 border-t py-2"><span><b>{x.name}</b> <small className="text-gray-500">{t(x.role)} · {x.phone} · {x.email}</small></span>
    <span className="flex gap-2 items-center">{x.role==='teacher'&&<label className="text-sm"><input type="checkbox" defaultChecked={!!x.sos_enabled} onChange={e=>act(api(`/users/${x.id}/sos`,'PUT',{enabled:e.target.checked}),t('saved'))}/> {t('sosaccess')}</label>}
     <Btn className={sm+'bg-gray-500'} onClick={async()=>{const r=await form(t('edit'),[{k:'name',l:t('name'),v:x.name},{k:'phone',l:t('phone'),v:x.phone},{k:'email',l:t('email'),v:x.email},{k:'password',l:t('newpw'),v:'',type:'password'}]);if(r&&r.name&&r.email)act(api('/users/'+x.id,'PUT',r),t('saved'));}}>{t('edit')}</Btn>
     <Btn className={sm+'bg-red-500'} onClick={async()=>{if(await ask(t('removeq')+' '+x.name))act(api('/users/'+x.id,'DELETE'),t('removed'));}}>{t('remove')}</Btn></span></div>)}</Card></>}
  {tab==='batches'&&<><Card><H>➕ {t('addbatch')}</H><div className="flex gap-2 flex-wrap"><L n={t('batchname')+' *'}><In value={b.name} onChange={e=>setBn({...b,name:e.target.value})}/></L><L n={t('teacher')}><SelB v={b.teacher_id} on={v=>setBn({...b,teacher_id:v})} l={tc} ph={t('none')}/></L></div>
    <Btn className="mt-2 bg-gradient-to-r from-indigo-500 to-cyan-500" onClick={async()=>{if(!b.name.trim())return toast(t('fillall'));if(await act(api('/batches','POST',b),t('added')))setBn({name:'',teacher_id:''});}}>{t('add')}</Btn></Card>
   <Card><H>🏫 {t('batches')}</H>{batches.map(x=><div key={x.id} className="flex flex-wrap justify-between items-center gap-2 border-t py-2"><span><b>{x.name}</b> <small className="text-gray-500">{kids.filter(k=>k.batch_id===x.id&&k.active).length} {t('children')}</small></span>
    <span className="flex gap-2 items-center"><SelB v={x.teacher_id} on={v=>act(api('/batches/'+x.id,'PUT',{name:x.name,teacher_id:v}),t('saved'))} l={tc} ph={t('none')}/>
     <Btn className={sm+'bg-gray-500'} onClick={async()=>{const r=await form(t('edit'),[{k:'name',l:t('batchname'),v:x.name},{k:'teacher_id',l:t('teacher'),v:x.teacher_id,o:tc}]);if(r&&r.name)act(api('/batches/'+x.id,'PUT',r),t('saved'));}}>{t('edit')}</Btn>
     <Btn className={sm+'bg-red-500'} onClick={async()=>{if(await ask(t('removeq')+' '+x.name))act(api('/batches/'+x.id,'DELETE'),t('removed'));}}>{t('remove')}</Btn></span></div>)}</Card></>}
  {tab==='emergency'&&<><Card><H>➕ {t('addcontact')}</H><div className="flex gap-2 flex-wrap"><L n={t('contactlabel')+' *'}><In value={c.label} onChange={e=>setC({...c,label:e.target.value})}/></L><L n={t('phone')+' *'}><In value={c.phone} onChange={e=>setC({...c,phone:e.target.value})}/></L></div>
    <Btn className="mt-2 bg-gradient-to-r from-indigo-500 to-cyan-500" onClick={async()=>{if(!c.label.trim()||!c.phone.trim())return toast(t('fillall'));if(await act(api('/contacts','POST',c),t('added')))setC({label:'',phone:''});}}>{t('add')}</Btn></Card>
   <Card><H>📞 {t('contacts')}</H>{cs.map(x=><div key={x.id} className="flex justify-between items-center border-t py-2"><span>{cIcon(x.label)} <b>{cl(x.label)}</b> · {x.phone}</span><span className="flex gap-2">
     <Btn className={sm+'bg-gray-500'} onClick={async()=>{const r=await form(t('edit'),[{k:'label',l:t('contactlabel'),v:x.label},{k:'phone',l:t('phone'),v:x.phone}]);if(r&&r.label&&r.phone)act(api('/contacts/'+x.id,'PUT',r),t('saved'));}}>{t('edit')}</Btn>
     <Btn className={sm+'bg-red-500'} onClick={async()=>{if(await ask(t('removeq')+' '+cl(x.label)))act(api('/contacts/'+x.id,'DELETE'),t('removed'));}}>{t('remove')}</Btn></span></div>)}{!cs.length&&<p>{t('nocontacts')}</p>}</Card>
   <Card><H>🗂 {t('incidents')}</H>{inc.map(i=><div key={i.id} className="flex justify-between items-center border-t py-2"><span>🚨 <b>{cl(i.type)}</b> · {i.teacher||'—'} · {i.location} · {f(i.created_at)}</span>{i.status==='open'?<Btn className={sm+'bg-green-600'} onClick={()=>act(api(`/incidents/${i.id}/resolve`,'PUT'),t('saved'))}>{t('resolve')}</Btn>:<small>{t('resolved')}</small>}</div>)}</Card></>}
  {tab==='notices'&&<><Card><H>➕ {t('newnotice')}</H><div className="flex gap-2 flex-wrap"><L n={t('title')+' *'}><In value={nt.title} onChange={e=>setNt({...nt,title:e.target.value})}/></L><L n={t('body')+' *'}><In value={nt.body} onChange={e=>setNt({...nt,body:e.target.value})}/></L>
    <L n={t('batch')}><Sl className="w-full" value={nt.batch_id} onChange={e=>setNt({...nt,batch_id:e.target.value})}><option value="">{t('allb')}</option>{batches.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Sl></L></div>
    <Btn className="mt-2 bg-gradient-to-r from-indigo-500 to-cyan-500" onClick={async()=>{if(!nt.title.trim()||!nt.body.trim())return toast(t('fillall'));if(await act(api('/notices','POST',nt),t('added')))setNt({title:'',body:'',batch_id:''});}}>{t('publish')}</Btn></Card>
   <Card><H>📌 {t('noticeboard')}</H>{notes.map(n=><div key={n.id} className="border-l-4 border-indigo-400 bg-indigo-50 rounded-xl p-3 mb-2"><div className="flex justify-between gap-2"><span><b>{n.title}</b> <small className="text-indigo-600">· {n.batch||t('allb')}</small></span><span className="flex gap-2">
     <Btn className={sm+'bg-gray-500'} onClick={async()=>{const r=await form(t('edit'),[{k:'title',l:t('title'),v:n.title},{k:'body',l:t('body'),v:n.body}]);if(r&&r.title)act(api('/notices/'+n.id,'PUT',r),t('saved'));}}>{t('edit')}</Btn>
     <Btn className={sm+'bg-red-500'} onClick={async()=>{if(await ask(t('removeq')+' '+n.title))act(api('/notices/'+n.id,'DELETE'),t('removed'));}}>{t('remove')}</Btn></span></div><p>{n.body}</p><small className="text-gray-500">{f(n.created_at)}</small></div>)}{!notes.length&&<p className="text-gray-500">{t('nonotice')}</p>}</Card></>}
  {tab==='reports'&&<><Card><H>📊 {t('attreport')}</H><table className="w-full text-left"><thead><tr><th>{t('name')}</th><th>{t('present')}</th><th>{t('absent')}</th><th>{t('late')}</th></tr></thead><tbody>{att.map(a=><tr key={a.name} className="border-t"><td className="py-1">{a.name}</td><td>{a.present}</td><td>{a.absent}</td><td>{a.late}</td></tr>)}</tbody></table></Card>
   <Card><H>🧾 {t('auditlog')}</H>{log.map(l=><div key={l.id} className="text-sm border-t py-1">{f(l.created_at)} · {l.name||'—'} · {at(l.action)}</div>)}{!log.length&&<p className="text-gray-500">{t('noaudit')}</p>}</Card></>}
  {tab==='fees'&&<Fees role="admin"/>}
  {tab==='calendar'&&<Events role="admin"/>}
    {tab==='complaints'&&<Complaints role="admin"/>}
 </div></div>;

}

const FEATS=[['📒','f1'],['💬','f2'],['📌','f3'],['✅','f4'],['🚨','f5'],['🌐','f6']];
function Landing({go}){ // public homepage: visible to everyone, no login needed
 const{t,lang,setLang}=useL();
 const [showMore, setShowMore] = useState(false);
 const sec=id=>id==='top'?window.scrollTo({top:0,behavior:'smooth'}):document.getElementById(id)?.scrollIntoView({behavior:'smooth'});
 const links=[['top','home'],['features','nv_feat'],['how','nv_how'],['who','nv_for'],['safety','nv_safe']];
 const NavL=({c=''})=><>{links.map(([id,k])=><button key={id} onClick={()=>sec(id)} className={'whitespace-nowrap hover:text-indigo-600 '+c}>{t(k)}</button>)}</>;
   return <div className="min-h-screen bg-slate-50 font-sans">
    {/* মডার্ন নেভিগেশন বার */}
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-indigo-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center gap-3">
        {/* ব্র্যান্ড লোগো ও নাম */}
        <div onClick={() => sec('top')} className="flex items-center gap-2.5 cursor-pointer group">
         <Logo size={42} />

          <div>
            <span className="text-xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent block leading-none">
              {lang === 'bn' ? 'শিশু বন্ধন' : 'Shishu Bondhon'}
            </span>
            <span className="text-[11px] font-medium text-gray-400 tracking-wider uppercase">
              {lang === 'bn' ? 'শিশু যত্ন ও নিরাপত্তা' : 'Child Care & Safety'}
            </span>
          </div>
        </div>

        <nav className="hidden md:flex gap-7 text-sm font-semibold text-gray-600"><NavL /></nav>

        <div className="flex gap-3 items-center">
          <button
            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
          >
            {lang === 'bn' ? 'English' : 'বাংলা'}
          </button>
          <Btn
            className="!bg-gradient-to-r !from-indigo-600 !to-purple-600 !text-white !px-5 !py-2 !rounded-full shadow-md hover:shadow-lg hover:scale-105 transition"
            onClick={go}
          >
            {t('login')}
          </Btn>
        </div>
      </div>
      <nav className="md:hidden flex gap-5 overflow-x-auto px-4 pb-2 text-xs font-medium text-gray-600"><NavL /></nav>
    </header>

    {/* আকর্ষণীয় হিরো সেকশন (Hero Section) */}
    <section className="relative overflow-hidden bg-gradient-to-br from-[#FFFDF7] via-[#FEF3C7] to-[#FFEDD5] text-slate-900 px-4 pt-14 pb-20 text-center">
  <FloatingBackground />

   {/* ব্যাকগ্রাউন্ড ডেকোরেশন সার্কেল */}
      <div className="absolute top-10 left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-56 h-56 bg-pink-400/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* মাঝখানে হাইলাইটেড 'শিশু বন্ধন' ব্র্যান্ড ব্যাজ */}
        <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-md border border-amber-300 px-6 py-2.5 rounded-full shadow-lg mb-6">
          <span className="text-2xl">🌈</span>
          <span className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-wide text-purple-700 drop-shadow">
            {lang === 'bn' ? 'শিশু বন্ধন (Shishu Bondhon)' : 'Shishu Bondhon — শিশু বন্ধন'}
          </span>
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight drop-shadow-sm">
          {t('hp_title')}
        </h1>
        <p className="text-base md:text-xl text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
          {t('hp_sub')}
        </p>

        {/* বাটন গ্রুপ */}
        <div className="flex gap-4 justify-center flex-wrap mb-10">
          <Btn
            className="!bg-white !text-indigo-700 !font-bold !px-8 !py-3.5 !rounded-full text-base shadow-xl hover:scale-105 transition"
            onClick={go}
          >
            🚀 {t('login')}
          </Btn>
          <button
           onClick={() => setShowMore(true)}
            className="px-8 py-3.5 rounded-full text-base font-semibold bg-white/15 hover:bg-white/25 border border-white/40 backdrop-blur-sm transition"
          >
            ✨ {lang === 'bn' ? 'আরও জানুন' : 'Learn more'}
          </button>
        </div>

        {/* ইমোজি স্ট্রিপ */}
        <div className="inline-flex gap-4 bg-white/10 backdrop-blur-sm px-6 py-2 rounded-full text-2xl md:text-3xl mb-8 border border-white/20">
          <span>🍼</span><span>😴</span><span>😊</span><span>🎨</span><span>🚨</span>
        </div>

        {/* গ্লাস কার্ডের ভেতর ৩ডি বাচ্চাদের ছবি */}
        <div className="max-w-xl mx-auto bg-white/90 backdrop-blur-md border border-amber-200 rounded-3xl p-6 shadow-2xl">
          <div className="kids-row flex justify-center items-end gap-6">
            <img src="/kids/baby.png" className="kid w-24 h-24 md:w-28 md:h-28 object-contain hover:scale-110 transition duration-300" alt="Baby" />
            <img src="/kids/girl.png" className="kid w-28 h-28 md:w-32 md:h-32 object-contain hover:scale-110 transition duration-300" alt="Girl" />
            <img src="/kids/boy.png" className="kid w-24 h-24 md:w-28 md:h-28 object-contain hover:scale-110 transition duration-300" alt="Boy" />
          </div>
          <p className="text-xs md:text-sm text-slate-800 mt-3 font-bold">
            {lang === 'bn' ? 'নিরাপদ যত্ন, প্রতিদিনের আপডেট এবং অভিভাবকের নিশ্চিন্ততা' : 'Safe Care, Daily Updates & Peace of Mind for Parents'}
          </p>
        </div>
      </div>
    </section>

  <div className="max-w-5xl mx-auto px-4 py-12 relative z-10">
   <h2 id="features" className="scroll-mt-28 text-2xl font-bold text-center mb-6">{t('hp_feat')}</h2>
   <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">{FEATS.map(([e,k])=><Card key={k} c="!mb-0"><div className="text-3xl mb-2">{e}</div><b>{t(k+'t')}</b><p className="text-gray-600 mt-1">{t(k+'d')}</p></Card>)}</div>
   <h2 id="how" className="scroll-mt-28 text-2xl font-bold text-center mt-14 mb-6">{t('hp_how')}</h2>
   <div className="grid md:grid-cols-3 gap-4">{[['1','👩‍🏫','s1'],['2','📲','s2'],['3','🛡️','s3']].map(([n,e,k])=><Card key={k} c="!mb-0 text-center"><div className="w-9 h-9 mx-auto rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 text-white flex items-center justify-center font-bold mb-2">{n}</div><div className="text-3xl">{e}</div><b>{t(k+'t')}</b><p className="text-gray-600 mt-1">{t(k+'d')}</p></Card>)}</div>
   <h2 id="who" className="scroll-mt-28 text-2xl font-bold text-center mt-14 mb-6">{t('hp_for')}</h2>
   <div className="grid md:grid-cols-3 gap-4">{[['👪','parent','rpd'],['👩‍🏫','teacher','rtd'],['🛡️','admin','rad']].map(([e,r,d])=><Card key={r} c="!mb-0 text-center"><div className="text-4xl">{e}</div><b className="text-lg">{t(r)}</b><p className="text-gray-600 mt-1">{t(d)}</p></Card>)}</div>
   <Card id="safety" c="scroll-mt-28 mt-14 bg-amber-50 border border-amber-200"><H>🔒 {t('hp_safe')}</H><ul className="space-y-1">{['sa1','sa2','sa3'].map(k=><li key={k}>✔ {t(k)}</li>)}</ul></Card></div>
  <section className="bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 text-white text-center px-4 py-14
"><h2 className="text-2xl font-bold mb-2">{t('hp_ready')}</h2><p className="opacity-90 mb-5">{t('hp_ready_d')}</p><Btn className="bg-white !text-indigo-600 !px-8 !py-3 text-lg" onClick={go}>{t('login')}</Btn></section>
  <footer className="text-center text-sm text-gray-500 py-6">{t('hp_foot')}{MOCK&&<div className="text-xs mt-1">{t('pvnote')}</div>}</footer>

{/* Learn More পপ-আপ মোডাল */}
{showMore && (
  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowMore(false)}>
    <div className="bg-white text-gray-800 max-w-lg w-full rounded-3xl p-6 md:p-8 shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setShowMore(false)} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-red-100 hover:text-red-600 font-bold">✕</button>
      
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">🧸</span>
        <h3 className="text-2xl font-extrabold text-indigo-700">
          {lang === 'bn' ? 'শিশু বন্ধন সম্পর্কে জানুন' : 'About Shishu Bondhon'}
        </h3>
      </div>

      <p className="text-sm text-gray-600 mb-4 leading-relaxed">
        {lang === 'bn'
          ? 'শিশু বন্ধন একটি আধুনিক ডে-কেয়ার ও প্রি-স্কুল ম্যানেজমেন্ট প্ল্যাটফর্ম, যা অভিভাবক এবং শিক্ষকদের মধ্যে সেতুবন্ধন তৈরি করে।'
          : 'Shishu Bondhon is a smart daycare & pre-school management platform connecting parents and teachers in real time.'}
      </p>

      <div className="space-y-2.5 text-sm mb-5">
        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100">
          <strong>🔐 Safe Pickup (OTP):</strong> {lang === 'bn' ? '৪ ডিজিটের গোপন কোড যাচাই ছাড়া শিশু হস্তান্তর নয়।' : '4-digit OTP verification before handing over any child.'}
        </div>
        <div className="p-3 rounded-xl bg-purple-50 border border-purple-100">
          <strong>📊 Daily Care Log:</strong> {lang === 'bn' ? 'খাবার, ঘুম, মেজাজ ও উপস্থিতির তাৎক্ষণিক আপডেট।' : 'Live updates on meals, naps, mood, and daily attendance.'}
        </div>
        <div className="p-3 rounded-xl bg-red-50 border border-red-100">
          <strong>🚨 One-Tap SOS Alert:</strong> {lang === 'bn' ? 'যেকোনো জরুরি অবস্থায় তাৎক্ষণিক সতর্কবার্তা।' : 'Instant emergency alerts for teachers, admins, and parents.'}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={() => setShowMore(false)} className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200">
          {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
        </button>
        <button onClick={() => { setShowMore(false); go(); }} className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow">
          {lang === 'bn' ? 'এখনই লগইন করুন →' : 'Login Now →'}
        </button>
      </div>
    </div>
  </div>
)}

</div>

}

export default function App() {
  const [user, setUser] = useState(() => localStorage.user ? JSON.parse(localStorage.user) : null);
  const [lang, setLangS] = useState(() => {
    const u = JSON.parse(localStorage.user || 'null');
    return (u?.email && localStorage.getItem('lang_' + u.email)) || localStorage.lang || u?.lang || 'bn';
  });
  localStorage.lang = lang;
  const [alertMsg, setAlert] = useState(null), [page, setPage] = useState('home');
  const t = mkT(lang), loc = lang === 'bn' ? 'bn-BD' : 'en-GB';
  const f = d => d ? new Date(d).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const cl = l => lang === 'bn' ? (CL[l] || l) : l;

  const setLang = l => {
    setLangS(l);
    if (user?.email) localStorage.setItem('lang_' + user.email, l);
    else localStorage.lang = l;
    document.documentElement.lang = l;
    if (user) api('/me/lang', 'PUT', { lang: l }).catch(() => {});
  };
  
   



  const note = (a, b) => { try { if (Notification.permission === 'granted') new Notification(a, { body: b }); } catch {} };
   useEffect(() => {
   
  const isDark = user ? isDarkFor(user) : false;
  document.documentElement.classList.toggle('dark-mode', isDark);

  }, [user]);


  return (
    <Ctx.Provider value={{ t, f, cl, lang, setLang, user }}>
      <DialogHost />
      {!user ? (
        page === 'login' ? (
          <Login
            onBack={() => setPage('home')}
            onLogin={u => {
              setUser(u);
              const ul = localStorage.getItem('lang_' + u.email) || u.lang || 'en';
              setLangS(ul);
              document.documentElement.lang = ul;
            
            }}
          />
        ) : (
          <Landing go={() => setPage('login')} />
        )
      ) : (
        <>
          <header className="sticky top-0 z-40 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white shadow-lg px-4 py-2 flex justify-between items-center flex-wrap gap-2">
            <Brand size={40} />
            <div className="flex items-center gap-2">
              <span className="bg-white/25 rounded-full px-3 py-1 text-sm">{user.name} · {t(user.role)}</span>
              <Btn
                className="bg-white/25 !px-3 !py-1"
                onClick={() => {
                  const keep = {};
                  for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k === 'lang' || k === 'sb_sound' || k.startsWith('lang_') || k.startsWith('dark_')) keep[k] = localStorage.getItem(k);
                  }
                  localStorage.clear();
                  Object.entries(keep).forEach(([k, v]) => localStorage.setItem(k, v));
                 
                  setUser(null);
                }}
              >
                {t('logout')}
              </Btn>
            </div>
          </header>

          <div className="max-w-3xl mx-auto p-4">
            {alertMsg && user.role !== 'teacher' && (
              <Card c="bg-red-100 border-red-400">
                🚨 <b>{t('emerg')} ({cl(alertMsg.type)})</b> — {alertMsg.location}. {t('callnow')}{' '}
                <Btn className="bg-red-600 ml-2 !py-1" onClick={() => setAlert(null)}>{t('ok')}</Btn>
              </Card>
            )}
            <FloatingLetters />
            {user.role === 'admin' ? <Admin /> : user.role === 'teacher' ? <Teacher /> : <Parent />}
            {MOCK && <p className="text-center text-xs text-gray-400 mt-6">{t('pvnote')}</p>}
          </div>
        </>
      )}
    </Ctx.Provider>
  );
}
