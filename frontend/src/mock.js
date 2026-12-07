// In-browser stand-in for the Node/MySQL backend. Used ONLY by the preview build (VITE_MOCK=1).
const iso=n=>new Date(Date.now()-n*864e5).toISOString(),today=()=>new Date().toISOString().slice(0,10);
let nid=100;const id=()=>++nid;
const DB={users:[
 {id:1,name:'Admin',email:'admin@sb.com',password:'123456',phone:'01700000001',role:'admin',sos_enabled:1,lang:'bn'},
 {id:2,name:'Teacher Rina',email:'teacher@sb.com',password:'123456',phone:'01700000002',role:'teacher',sos_enabled:1,lang:'bn'},
 {id:3,name:'Parent Karim',email:'parent@sb.com',password:'123456',phone:'01700000003',role:'parent',sos_enabled:1,lang:'bn'},
 {id:4,name:'Parent Salma',email:'parent2@sb.com',password:'123456',phone:'01700000004',role:'parent',sos_enabled:1,lang:'bn'}],
 batches:[{id:1,name:'Sunflower',teacher_id:2}],
 children:[{id:1,name:'Tamim',batch_id:1,parent_id:3,allergies:'Peanuts',active:1},{id:2,name:'Nusrat',batch_id:1,parent_id:4,allergies:'',active:1}],
 activities:[{id:1,child_id:1,type:'activity',detail:'Drawing & colouring',created_at:iso(0)},{id:2,child_id:1,type:'toilet',detail:'',toilet_type:'pee',event_time:'10:40',irregular:0,created_at:iso(0)},{id:3,child_id:1,type:'mood',detail:'Happy',created_at:iso(0)},{id:4,child_id:1,type:'meal',detail:'Full',created_at:iso(1)},{id:5,child_id:2,type:'meal',detail:'Half',created_at:iso(0)}],
 attendance:[],messages:[{id:1,sender_id:2,receiver_id:3,kind:'text',body:'Tamim ate well today 🙂',created_at:iso(0)}],notices:[{id:1,title:'Eid holiday',body:'Center closed 3 days from Thursday.',batch_id:null,created_at:iso(1)}],
 contacts:[{id:1,label:'Fire',phone:'999'},{id:2,label:'Hospital',phone:'999'},{id:3,label:'Ambulance',phone:'999'},{id:4,label:'Police',phone:'999'}],incidents:[],audit:[]};
for(let i=1;i<=20;i++)[1,2].forEach(c=>DB.attendance.push({child_id:c,day:new Date(Date.now()-(i+30)*864e5).toISOString().slice(0,10),status:(i+c)%9===0?'absent':(i+c)%7===0?'late':'present'}));
const subs=[],emit=(p,ev,d)=>subs.filter(p).forEach(s=>setTimeout(()=>s.h[ev]&&s.h[ev](d),30));
const me=()=>DB.users.find(u=>'m'+u.id===localStorage.token);
const err=m=>{throw new Error(m)},need=(...r)=>{if(!r.includes(me().role))err('Forbidden')};
const aud=a=>DB.audit.unshift({id:id(),action:a,name:me().name,created_at:new Date().toISOString()});
const U=x=>(DB.users.find(u=>u.id==x)||{}),B=x=>(DB.batches.find(b=>b.id==x)||{});
const kidJ=c=>({...c,batch:B(c.batch_id).name,teacher_id:B(c.batch_id).teacher_id,parent_name:U(c.parent_id).name,parent_phone:U(c.parent_id).phone,teacher_name:U(B(c.batch_id).teacher_id).name});
const canSee=cid=>{const u=me(),c=DB.children.find(x=>x.id==cid);return u.role==='admin'||(c&&(u.role==='parent'?c.parent_id===u.id:B(c.batch_id).teacher_id===u.id));};
const push=(uid,ev,d)=>emit(s=>s.uid===uid,ev,d);
const rd=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f);});
export const mockSocket=()=>{const u=me(),s={uid:u&&u.id,role:u&&u.role,h:{}};subs.push(s);return{on:(e,f)=>{s.h[e]=f},disconnect:()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}}};
export async function mockFetch(path,method,body){
 const[p,qs]=path.split('?'),Q=new URLSearchParams(qs||'');let b=body||{};
 if(body instanceof FormData){b={};for(const[k,v]of body.entries())b[k]=v instanceof File?await rd(v):v;}
 let a;const is=(m,pat)=>{if(m!==method)return false;const names=[],r=new RegExp('^'+pat.replace(/:(\w+)/g,(_,n)=>{names.push(n);return'([^/]+)';})+'$').exec(p);if(!r)return false;a=Object.fromEntries(names.map((n,i)=>[n,r[i+1]]));return true;};
 if(is('POST','/login')){const u=DB.users.find(x=>x.email===(b.email||'').trim());if(!u||u.password!==b.password)err('Invalid credentials');return{token:'m'+u.id,user:{id:u.id,name:u.name,role:u.role,lang:u.lang}};}
 const u=me();if(!u)err('Unauthorized');
 if(is('PUT','/me/lang')){u.lang=b.lang;return{ok:1};}
 if(is('GET','/children')){const l=DB.children.filter(c=>u.role==='admin'||(c.active&&(u.role==='parent'?c.parent_id===u.id:B(c.batch_id).teacher_id===u.id)));return l.map(kidJ);}
 if(is('POST','/children')){need('admin');let pid=b.parent_id&&+b.parent_id;if(!b.name||!b.batch_id)err('Child name and batch are required');
  if(!pid&&b.parent){const P=b.parent;if(!P.name||!P.email||!P.password)err('Parent name, email and password are required');if(DB.users.some(x=>x.email===P.email))err('This email is already used');pid=id();DB.users.push({id:pid,name:P.name,email:P.email,phone:P.phone||'',password:P.password,role:'parent',sos_enabled:1,lang:'bn'});aud('parent_created|'+P.name);}
  if(!pid)err('Parent is required');DB.children.push({id:id(),name:b.name,batch_id:+b.batch_id,parent_id:pid,allergies:b.allergies||'',active:1});aud('child_enrolled|'+b.name);return{ok:1};}
 if(is('PUT','/children/:id')){need('admin');const c=DB.children.find(x=>x.id==a.id);Object.assign(c,{name:b.name||c.name,batch_id:+b.batch_id,parent_id:+b.parent_id,allergies:b.allergies,active:b.active?1:0});aud('child_updated|'+c.name);return{ok:1};}
 if(is('DELETE','/children/:id')){need('admin');const c=DB.children.find(x=>x.id==a.id);DB.children=DB.children.filter(x=>x!==c);DB.activities=DB.activities.filter(x=>x.child_id!=a.id);DB.attendance=DB.attendance.filter(x=>x.child_id!=a.id);aud('child_removed|'+c.name);return{ok:1};}
 if(is('POST','/activities')){need('teacher');if(!canSee(b.child_id))err('Forbidden');DB.activities.push({id:id(),child_id:+b.child_id,type:b.type,detail:b.detail,photo:b.photo||null,toilet_type:b.type==='toilet'?b.toilet_type:null,irregular:b.irregular==='1'?1:0,event_time:b.event_time||null,created_at:new Date().toISOString()});
  const c=DB.children.find(x=>x.id==b.child_id);push(c.parent_id,'activity',{child_id:c.id,type:b.type,detail:b.detail,name:c.name});return{ok:1};}
 if(is('GET','/activities/:cid')){if(!canSee(a.cid))err('Forbidden');return DB.activities.filter(x=>x.child_id==a.cid&&(!Q.get('date')||x.created_at.slice(0,10)===Q.get('date'))).sort((x,y)=>y.created_at.localeCompare(x.created_at));}
 if(is('GET','/attendance/today')){need('teacher');return DB.children.filter(c=>c.active&&B(c.batch_id).teacher_id===u.id).map(c=>({child_id:c.id,name:c.name,status:(DB.attendance.find(x=>x.child_id===c.id&&x.day===today())||{}).status||null}));}
 if(is('POST','/attendance')){need('teacher');if(!canSee(b.child_id))err('Forbidden');const e=DB.attendance.find(x=>x.child_id==b.child_id&&x.day===today());e?e.status=b.status:DB.attendance.push({child_id:+b.child_id,day:today(),status:b.status});return{ok:1};}
 if(is('GET','/reports/attendance')){need('admin');return DB.children.map(c=>{const l=DB.attendance.filter(x=>x.child_id===c.id),n=s=>l.filter(x=>x.status===s).length;return{name:c.name,present:n('present'),absent:n('absent'),late:n('late')};});}
 if(is('GET','/messages/:uid'))return DB.messages.filter(m=>(m.sender_id===u.id&&m.receiver_id==a.uid)||(m.sender_id==a.uid&&m.receiver_id===u.id));
 if(is('POST','/messages')){DB.messages.push({id:id(),sender_id:u.id,receiver_id:+b.receiver_id,kind:b.file?b.kind:'text',body:b.body||'',media:b.file||null,created_at:new Date().toISOString()});push(+b.receiver_id,'message',{from:u.name});return{ok:1};}
 if(is('GET','/notices')){const myB=u.role==='parent'?DB.children.filter(c=>c.parent_id===u.id).map(c=>c.batch_id):DB.batches.filter(x=>x.teacher_id===u.id).map(x=>x.id);
  return DB.notices.filter(n=>u.role==='admin'||!n.batch_id||myB.includes(n.batch_id)).map(n=>({...n,batch:n.batch_id?B(n.batch_id).name:null})).sort((x,y)=>y.created_at.localeCompare(x.created_at));}
 if(is('POST','/notices')){need('admin');if(!b.title)err('Title required');DB.notices.push({id:id(),title:b.title,body:b.body,batch_id:b.batch_id?+b.batch_id:null,created_at:new Date().toISOString()});emit(s=>s.role!=='admin','notice',{title:b.title});aud('notice_added|'+b.title);return{ok:1};}
 if(is('PUT','/notices/:id')){need('admin');Object.assign(DB.notices.find(x=>x.id==a.id),{title:b.title,body:b.body});aud('notice_edited|'+b.title);return{ok:1};}
 if(is('DELETE','/notices/:id')){need('admin');const n=DB.notices.find(x=>x.id==a.id);DB.notices=DB.notices.filter(x=>x!==n);aud('notice_removed|'+n.title);return{ok:1};}
 if(is('GET','/contacts'))return DB.contacts;
 if(is('POST','/contacts')){need('admin');if(!b.label||!b.phone)err('Name and phone required');DB.contacts.push({id:id(),label:b.label,phone:b.phone});aud('contact_added|'+b.label);return{ok:1};}
 if(is('PUT','/contacts/:id')){need('admin');Object.assign(DB.contacts.find(x=>x.id==a.id),{label:b.label,phone:b.phone});aud('contact_edited|'+b.label);return{ok:1};}
 if(is('DELETE','/contacts/:id')){need('admin');const c=DB.contacts.find(x=>x.id==a.id);DB.contacts=DB.contacts.filter(x=>x!==c);aud('contact_removed|'+c.label);return{ok:1};}
 if(is('POST','/sos')){need('teacher');if(!u.sos_enabled)err('SOS access is disabled for your account');const c=DB.contacts.find(x=>x.id==b.contact_id);if(!c)err('Unknown emergency contact');
  const i={id:id(),type:c.label,teacher:u.name,teacher_id:u.id,phone:c.phone,location:b.location||'Center',status:'open',created_at:new Date().toISOString(),time:new Date()};DB.incidents.unshift(i);
  emit(s=>s.role==='admin','sos',i);DB.children.filter(k=>B(k.batch_id).teacher_id===u.id).forEach(k=>push(k.parent_id,'sos',i));aud('sos|'+c.label);return i;}
 if(is('GET','/incidents')){need('admin');return DB.incidents;}
 if(is('PUT','/incidents/:id/resolve')){need('admin');const i=DB.incidents.find(x=>x.id==a.id);i.status='resolved';aud('incident_resolved|'+i.type);return{ok:1};}
 if(is('GET','/audit')){need('admin');return DB.audit;}
 if(is('GET','/stats')){need('admin');return{teachers:DB.users.filter(x=>x.role==='teacher').length,parents:DB.users.filter(x=>x.role==='parent').length,children:DB.children.filter(c=>c.active).length,open_incidents:DB.incidents.filter(i=>i.status==='open').length};}
 if(is('GET','/users')){need('admin');return DB.users.map(({password,...r})=>r);}
 if(is('POST','/users')){need('admin');if(!b.name||!b.email||!b.password)err('Name, email and password required');if(DB.users.some(x=>x.email===b.email))err('Already exists');DB.users.push({id:id(),name:b.name,email:b.email,phone:b.phone||'',password:b.password,role:b.role==='teacher'?'teacher':'parent',sos_enabled:1,lang:'bn'});aud('user_added|'+b.name);return{ok:1};}
 if(is('PUT','/users/:id/sos')){need('admin');const x=U(a.id);x.sos_enabled=b.enabled?1:0;aud('sos_access|'+x.name);return{ok:1};}
 if(is('PUT','/users/:id')){need('admin');const x=U(a.id);if(b.email&&DB.users.some(y=>y.email===b.email&&y.id!==x.id))err('Email already used');Object.assign(x,{name:b.name||x.name,phone:b.phone??x.phone,email:b.email||x.email});if(b.password)x.password=b.password;aud('user_edited|'+x.name);return{ok:1};}
 if(is('DELETE','/users/:id')){need('admin');const x=U(a.id);if(!x.id||x.role==='admin')err('Cannot remove this user');if(x.role==='parent'&&DB.children.some(c=>c.parent_id===x.id))err('This parent still has children. Move or remove the children first.');
  DB.users=DB.users.filter(y=>y!==x);DB.batches.forEach(bt=>{if(bt.teacher_id===x.id)bt.teacher_id=null});DB.messages=DB.messages.filter(m=>m.sender_id!==x.id&&m.receiver_id!==x.id);aud('user_removed|'+x.name);return{ok:1};}
 if(is('GET','/batches')){need('admin');return DB.batches;}
 if(is('POST','/batches')){need('admin');if(!b.name)err('Batch name required');DB.batches.push({id:id(),name:b.name,teacher_id:b.teacher_id?+b.teacher_id:null});aud('batch_added|'+b.name);return{ok:1};}
 if(is('PUT','/batches/:id')){need('admin');Object.assign(B(a.id),{name:b.name,teacher_id:b.teacher_id?+b.teacher_id:null});aud('batch_updated|'+b.name);return{ok:1};}
 if(is('DELETE','/batches/:id')){need('admin');if(DB.children.some(c=>c.batch_id==a.id))err('This batch still has children. Move or remove them first.');const x=B(a.id);DB.batches=DB.batches.filter(y=>y!==x);aud('batch_removed|'+x.name);return{ok:1};}
 err('Not found: '+path);
}

