require('dotenv').config();
const express=require('express'),cors=require('cors'),jwt=require('jsonwebtoken'),bcrypt=require('bcryptjs'),multer=require('multer'),http=require('http'),path=require('path');
const db=require('./db');
const app=express(),server=http.createServer(app);
const io=require('socket.io')(server,{cors:{origin:'*'}});
const upload=multer({storage:multer.diskStorage({destination:path.join(__dirname,'uploads'),filename:(r,f,cb)=>cb(null,Date.now()+'-'+Math.round(Math.random()*1e5)+(path.extname(f.originalname)||'.webm'))}),limits:{fileSize:10*1024*1024}});
app.use(cors());app.use(express.json());app.use('/uploads',express.static(path.join(__dirname,'uploads')));
const S=process.env.JWT_SECRET;
const q=async(sql,p=[])=>(await db.query(sql,p))[0];
const nm=async(sql,id)=>{const[r]=await q(sql,[id]);return r?Object.values(r)[0]:'#'+id;};
const sms=(phone,text)=>console.log(`[SMS -> ${phone}] ${text}`); // plug in a real SMS gateway here
const audit=(a,u)=>q('INSERT INTO audit_log(action,user_id) VALUES(?,?)',[a,u]); // action = code|detail, translated in the UI
const online=id=>io.sockets.adapter.rooms.has('u'+id);
const notify=(u,ev,data,text)=>{if(online(u.id))io.to('u'+u.id).emit(ev,data);else sms(u.phone,text);}; // push when online, SMS fallback when offline
const wrap=f=>(req,res,next)=>f(req,res,next).catch(e=>res.status(e.code==='ER_DUP_ENTRY'?400:500).json({error:e.code==='ER_DUP_ENTRY'?'Already exists':e.message}));
const auth=roles=>(req,res,next)=>{try{req.user=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),S);
 if(roles&&!roles.includes(req.user.role))return res.status(403).json({error:'Forbidden'});next();}catch{res.status(401).json({error:'Unauthorized'});}};
const get=(p,r,f)=>app.get(p,auth(r),wrap(f)),put=(p,r,f)=>app.put(p,auth(r),wrap(f)),del=(p,r,f)=>app.delete(p,auth(r),wrap(f)),post=(p,r,f,...m)=>app.post(p,auth(r),...m,wrap(f));
// a parent may only see their own child; a teacher only children of their batch
const canSee=async(u,cid)=>{if(u.role==='admin')return true;const[c]=await q('SELECT c.parent_id,b.teacher_id FROM children c LEFT JOIN batches b ON b.id=c.batch_id WHERE c.id=?',[cid]);return !!c&&(u.role==='parent'?c.parent_id===u.id:c.teacher_id===u.id);};

io.use((s,next)=>{try{s.user=jwt.verify(s.handshake.auth.token,S);next();}catch{next(new Error('auth'));}});
io.on('connection',s=>{s.join('u'+s.user.id);if(s.user.role==='admin')s.join('admins');});

app.post('/api/login',wrap(async(req,res)=>{
 const[u]=await q('SELECT * FROM users WHERE email=?',[req.body.email]);
 if(!u||!(await bcrypt.compare(req.body.password,u.password)))return res.status(400).json({error:'Invalid credentials'});
 res.json({token:jwt.sign({id:u.id,role:u.role,name:u.name},S,{expiresIn:'1d'}),user:{id:u.id,name:u.name,role:u.role,lang:u.lang}});
}));
put('/api/me/lang',null,async(req,res)=>{await q('UPDATE users SET lang=? WHERE id=?',[req.body.lang==='en'?'en':'bn',req.user.id]);res.json({ok:1});});

// ---- children
get('/api/children',null,async(req,res)=>{
 const{id,role}=req.user;
 const sql='SELECT c.*,b.name batch,b.teacher_id,p.name parent_name,p.phone parent_phone,p.address parent_address,t.name teacher_name FROM children c LEFT JOIN batches b ON b.id=c.batch_id LEFT JOIN users p ON p.id=c.parent_id LEFT JOIN users t ON t.id=b.teacher_id';
 res.json(role==='parent'?await q(sql+' WHERE c.active=1 AND c.parent_id=?',[id]):role==='teacher'?await q(sql+' WHERE c.active=1 AND b.teacher_id=?',[id]):await q(sql));
});
const parseAge=v=>{if(v===undefined||v===null||v==='')return{ok:true,v:null};const n=Number(v);return(Number.isInteger(n)&&n>=0&&n<=12)?{ok:true,v:n}:{ok:false};};post('/api/children',['admin'],async(req,res)=>{
const{name,batch_id,allergies,parent}=req.body;let parent_id=req.body.parent_id;const ag=parseAge(req.body.age);if(!ag.ok)return res.status(400).json({error:'Age must be a whole number from 0 to 12'});
 if(!name||!batch_id)return res.status(400).json({error:'Child name and batch are required'});
 if(!parent_id&&parent){ // create the parent account together with the child
  if(!parent.name||!parent.email||!parent.password)return res.status(400).json({error:'Parent name, email and password are required'});
  if((await q('SELECT id FROM users WHERE email=?',[parent.email])).length)return res.status(400).json({error:'This email is already used'});
  const r=await q('INSERT INTO users(name,email,phone,password,role,address) VALUES(?,?,?,?,"parent",?)',[parent.name,parent.email,parent.phone||'',await bcrypt.hash(parent.password,10),String(parent.address||'').trim().slice(0,255)||null]);
  parent_id=r.insertId;audit('parent_created|'+parent.name,req.user.id);}
 if(!parent_id)return res.status(400).json({error:'Parent is required'});
 await q('INSERT INTO children(name,age,batch_id,parent_id,allergies) VALUES(?,?,?,?,?)',[name,ag.v,batch_id,parent_id,allergies||'']);audit('child_enrolled|'+name,req.user.id);res.json({ok:1});
});
put('/api/children/:id',['admin'],async(req,res)=>{
 const{batch_id,parent_id,allergies,active,name}=req.body;const ag=parseAge(req.body.age);if(!ag.ok)return res.status(400).json({error:'Age must be a whole number from 0 to 12'});
 await q('UPDATE children SET name=COALESCE(?,name),age=IF(?,?,age),batch_id=?,parent_id=?,allergies=?,active=? WHERE id=?',[name||null,'age' in req.body?1:0,ag.v,batch_id,parent_id,allergies,active?1:0,req.params.id]);
  if('parent_address' in req.body)await q('UPDATE users SET address=? WHERE id=?',[String(req.body.parent_address||'').trim().slice(0,255)||null,parent_id]);
 audit('child_updated|'+await nm('SELECT name FROM children WHERE id=?',req.params.id),req.user.id);res.json({ok:1});
});
del('/api/children/:id',['admin'],async(req,res)=>{ // activities + attendance go with it (ON DELETE CASCADE)
 const n=await nm('SELECT name FROM children WHERE id=?',req.params.id);await q('DELETE FROM children WHERE id=?',[req.params.id]);audit('child_removed|'+n,req.user.id);res.json({ok:1});
});

// ---- activities
post('/api/activities',['teacher'],async(req,res)=>{
 const{child_id,type,detail,toilet_type,irregular,event_time}=req.body;
 if(!(await canSee(req.user,child_id)))return res.status(403).json({error:'Forbidden'});
 const r=await q('INSERT INTO activities(child_id,teacher_id,type,detail,photo,toilet_type,irregular,event_time) VALUES(?,?,?,?,?,?,?,?)',[child_id,req.user.id,type,detail,req.file?req.file.filename:null,type==='toilet'?toilet_type:null,irregular==='1'?1:0,event_time||null]);
 const[p]=await q('SELECT u.id,u.phone,c.name FROM children c JOIN users u ON u.id=c.parent_id WHERE c.id=?',[child_id]);
 if(p)notify(p,'activity',{child_id,type,detail,name:p.name},`${p.name}: ${type} - ${detail}`);
 res.json({id:r.insertId});
},upload.single('photo'));
get('/api/activities/:childId',null,async(req,res)=>{
 if(!(await canSee(req.user,req.params.childId)))return res.status(403).json({error:'Forbidden'});
 const d=req.query.date;
 res.json(await q('SELECT * FROM activities WHERE child_id=?'+(d?' AND DATE(created_at)=?':'')+' ORDER BY created_at DESC',d?[req.params.childId,d]:[req.params.childId]));
});

// ---- attendance
get('/api/attendance/today',['teacher'],async(req,res)=>res.json(await q('SELECT c.id child_id,c.name,a.status FROM children c JOIN batches b ON b.id=c.batch_id LEFT JOIN attendance a ON a.child_id=c.id AND a.day=CURDATE() WHERE c.active=1 AND b.teacher_id=?',[req.user.id])));
post('/api/attendance',['teacher'],async(req,res)=>{
 if(!(await canSee(req.user,req.body.child_id)))return res.status(403).json({error:'Forbidden'});
 await q('INSERT INTO attendance(child_id,day,status) VALUES(?,CURDATE(),?) ON DUPLICATE KEY UPDATE status=?',[req.body.child_id,req.body.status,req.body.status]);res.json({ok:1});
});
get('/api/reports/attendance',['admin'],async(_,res)=>res.json(await q("SELECT c.name,COALESCE(SUM(a.status='present'),0) present,COALESCE(SUM(a.status='absent'),0) absent,COALESCE(SUM(a.status='late'),0) late FROM children c LEFT JOIN attendance a ON a.child_id=c.id GROUP BY c.id")));

// ---- messages (text / voice note / image)
get('/api/messages/:uid',null,async(req,res)=>res.json(await q('SELECT * FROM messages WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?) ORDER BY created_at',[req.user.id,req.params.uid,req.params.uid,req.user.id])));
post('/api/messages',null,async(req,res)=>{
 const{receiver_id,body,kind}=req.body;
 await q('INSERT INTO messages(sender_id,receiver_id,kind,body,media) VALUES(?,?,?,?,?)',[req.user.id,receiver_id,req.file?kind:'text',body||'',req.file?req.file.filename:null]);
 const[r]=await q('SELECT id,phone FROM users WHERE id=?',[receiver_id]);
 if(r)notify(r,'message',{sender_id:req.user.id,from:req.user.name},`New message from ${req.user.name}`);res.json({ok:1});
},upload.single('file'));

// ---- notices: admin writes, everyone reads
get('/api/notices',null,async(req,res)=>{
 const sql='SELECT n.*,b.name batch FROM notices n LEFT JOIN batches b ON b.id=n.batch_id';
 res.json(req.user.role==='admin'?await q(sql+' ORDER BY n.created_at DESC'):await q(sql+' WHERE n.batch_id IS NULL OR n.batch_id IN (SELECT batch_id FROM children WHERE parent_id=?) OR n.batch_id IN (SELECT id FROM batches WHERE teacher_id=?) ORDER BY n.created_at DESC',[req.user.id,req.user.id]));
});
post('/api/notices',['admin'],async(req,res)=>{
 const{title,body,batch_id}=req.body;if(!title)return res.status(400).json({error:'Title required'});
 await q('INSERT INTO notices(title,body,batch_id,created_by) VALUES(?,?,?,?)',[title,body,batch_id||null,req.user.id]);
 const ps=batch_id?await q('SELECT id,phone FROM users WHERE id IN (SELECT parent_id FROM children WHERE batch_id=?) OR id IN (SELECT teacher_id FROM batches WHERE id=?)',[batch_id,batch_id]):await q("SELECT id,phone FROM users WHERE role IN ('parent','teacher')");
 ps.forEach(p=>notify(p,'notice',{title},'New notice: '+title));audit('notice_added|'+title,req.user.id);res.json({ok:1});
});
put('/api/notices/:id',['admin'],async(req,res)=>{await q('UPDATE notices SET title=?,body=? WHERE id=?',[req.body.title,req.body.body,req.params.id]);audit('notice_edited|'+req.body.title,req.user.id);res.json({ok:1});});
del('/api/notices/:id',['admin'],async(req,res)=>{const n=await nm('SELECT title FROM notices WHERE id=?',req.params.id);await q('DELETE FROM notices WHERE id=?',[req.params.id]);audit('notice_removed|'+n,req.user.id);res.json({ok:1});});

// ---- emergency contacts: admin add / edit / remove, everyone reads
get('/api/contacts',null,async(_,res)=>res.json(await q('SELECT * FROM emergency_contacts ORDER BY id')));
post('/api/contacts',['admin'],async(req,res)=>{
 if(!req.body.label||!req.body.phone)return res.status(400).json({error:'Name and phone required'});
 await q('INSERT INTO emergency_contacts(label,phone) VALUES(?,?)',[req.body.label,req.body.phone]);audit('contact_added|'+req.body.label,req.user.id);res.json({ok:1});
});
put('/api/contacts/:id',['admin'],async(req,res)=>{await q('UPDATE emergency_contacts SET label=?,phone=? WHERE id=?',[req.body.label,req.body.phone,req.params.id]);audit('contact_edited|'+req.body.label,req.user.id);res.json({ok:1});});
del('/api/contacts/:id',['admin'],async(req,res)=>{const n=await nm('SELECT label FROM emergency_contacts WHERE id=?',req.params.id);await q('DELETE FROM emergency_contacts WHERE id=?',[req.params.id]);audit('contact_removed|'+n,req.user.id);res.json({ok:1});});

// ---- SOS
post('/api/sos',['teacher'],async(req,res)=>{
 const[t]=await q('SELECT sos_enabled FROM users WHERE id=?',[req.user.id]);
 if(!t||!t.sos_enabled)return res.status(403).json({error:'SOS access is disabled for your account'});
 const[c]=await q('SELECT label,phone FROM emergency_contacts WHERE id=?',[req.body.contact_id]);
 if(!c)return res.status(400).json({error:'Unknown emergency contact'});
 const loc=req.body.location||'Center';
 const r=await q('INSERT INTO sos_incidents(teacher_id,type,phone,location) VALUES(?,?,?,?)',[req.user.id,c.label,c.phone,loc]);
 const a={id:r.insertId,type:c.label,teacher:req.user.name,phone:c.phone,location:loc,time:new Date()};
 io.to('admins').emit('sos',a);
 (await q('SELECT DISTINCT u.id,u.phone FROM children c JOIN batches b ON b.id=c.batch_id JOIN users u ON u.id=c.parent_id WHERE b.teacher_id=?',[req.user.id]))
  .forEach(p=>{io.to('u'+p.id).emit('sos',a);sms(p.phone,`EMERGENCY (${a.type}) at the center. Contact the center now.`);});
 sms(c.phone,`SOS ${a.type}: daycare, teacher ${req.user.name}, location ${loc}`);
 audit('sos|'+c.label,req.user.id);res.json(a);
});
get('/api/incidents',['admin'],async(_,res)=>res.json(await q('SELECT i.*,u.name teacher FROM sos_incidents i LEFT JOIN users u ON u.id=i.teacher_id ORDER BY i.created_at DESC')));
put('/api/incidents/:id/resolve',['admin'],async(req,res)=>{
 const t=await nm('SELECT type FROM sos_incidents WHERE id=?',req.params.id);await q("UPDATE sos_incidents SET status='resolved',resolved_at=NOW() WHERE id=?",[req.params.id]);audit('incident_resolved|'+t,req.user.id);res.json({ok:1});
});
get('/api/audit',['admin'],async(_,res)=>res.json(await q('SELECT a.*,u.name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 50')));

// ---- admin: users, batches, dashboard
get('/api/stats',['admin'],async(_,res)=>{
 const[s]=await q("SELECT (SELECT COUNT(*) FROM users WHERE role='teacher') teachers,(SELECT COUNT(*) FROM users WHERE role='parent') parents,(SELECT COUNT(*) FROM children WHERE active=1) children,(SELECT COUNT(*) FROM sos_incidents WHERE status='open') open_incidents");res.json(s);
});
get('/api/me/address',['parent'],async(req,res)=>{const[u]=await q('SELECT address FROM users WHERE id=?',[req.user.id]);res.json({address:(u&&u.address)||''});});put('/api/me/address',['parent'],async(req,res)=>{const a=String(req.body.address||'').trim().slice(0,255);await q('UPDATE users SET address=? WHERE id=?',[a||null,req.user.id]);res.json({ok:1});});get('/api/users',['admin'],
  async(_,res)=>res.json(await q('SELECT id,name,email,phone,role,sos_enabled FROM users')));
post('/api/users',['admin'],async(req,res)=>{
 const{name,email,phone,password,role}=req.body;if(!name||!email||!password)return res.status(400).json({error:'Name, email and password required'});
 await q('INSERT INTO users(name,email,phone,password,role) VALUES(?,?,?,?,?)',[name,email,phone||'',await bcrypt.hash(password,10),role==='teacher'?'teacher':'parent']);audit('user_added|'+name,req.user.id);res.json({ok:1});
});
put('/api/users/:id',['admin'],async(req,res)=>{
 const{name,phone,email,password}=req.body;
 if(email&&(await q('SELECT id FROM users WHERE email=? AND id<>?',[email,req.params.id])).length)return res.status(400).json({error:'Email already used'});
 await q('UPDATE users SET name=COALESCE(?,name),phone=COALESCE(?,phone),email=COALESCE(?,email) WHERE id=?',[name||null,phone??null,email||null,req.params.id]);
 if(password)await q('UPDATE users SET password=? WHERE id=?',[await bcrypt.hash(password,10),req.params.id]);
 audit('user_edited|'+(name||'#'+req.params.id),req.user.id);res.json({ok:1});
});
del('/api/users/:id',['admin'],async(req,res)=>{
 const[u]=await q('SELECT role,name FROM users WHERE id=?',[req.params.id]);
 if(!u||u.role==='admin')return res.status(400).json({error:'Cannot remove this user'});
 if(u.role==='parent'&&(await q('SELECT id FROM children WHERE parent_id=?',[req.params.id])).length)return res.status(400).json({error:'This parent still has children. Move or remove the children first.'});
 await q('DELETE FROM users WHERE id=?',[req.params.id]); // batches.teacher_id -> NULL, messages removed (FK rules)
 audit('user_removed|'+u.name,req.user.id);res.json({ok:1});
});
put('/api/users/:id/sos',['admin'],async(req,res)=>{await q('UPDATE users SET sos_enabled=? WHERE id=?',[req.body.enabled?1:0,req.params.id]);audit('sos_access|'+await nm('SELECT name FROM users WHERE id=?',req.params.id),req.user.id);res.json({ok:1});});
get('/api/batches',['admin'],async(_,res)=>res.json(await q('SELECT * FROM batches')));
post('/api/batches',['admin'],async(req,res)=>{if(!req.body.name)return res.status(400).json({error:'Batch name required'});await q('INSERT INTO batches(name,teacher_id) VALUES(?,?)',[req.body.name,req.body.teacher_id||null]);audit('batch_added|'+req.body.name,req.user.id);res.json({ok:1});});
put('/api/batches/:id',['admin'],async(req,res)=>{await q('UPDATE batches SET name=?,teacher_id=? WHERE id=?',[req.body.name,req.body.teacher_id||null,req.params.id]);audit('batch_updated|'+req.body.name,req.user.id);res.json({ok:1});});
del('/api/batches/:id',['admin'],async(req,res)=>{
 if((await q('SELECT id FROM children WHERE batch_id=?',[req.params.id])).length)return res.status(400).json({error:'This batch still has children. Move or remove them first.'});
 const n=await nm('SELECT name FROM batches WHERE id=?',req.params.id);await q('DELETE FROM batches WHERE id=?',[req.params.id]);audit('batch_removed|'+n,req.user.id);res.json({ok:1});
});
// Safe Pickup APIs
// Safe Pickup APIs (secured: parent creates, teacher/admin verifies)
post('/api/pickup',['parent'],async(req,res)=>{
 const{child_id,child_name,guardian_name,relation}=req.body;
 const gname=String(guardian_name||'').trim();
 if(!gname)return res.status(400).json({error:'Pickup person name is required'});
 const mine=await q('SELECT id,name FROM children WHERE parent_id=? AND active=1',[req.user.id]);
 const c=child_id?mine.find(k=>String(k.id)===String(child_id)):mine.find(k=>k.name.trim().toLowerCase()===String(child_name||'').trim().toLowerCase());
 if(!c)return res.status(400).json({error:'Choose one of your own children'});
 const otp_code=String(require('crypto').randomInt(1000,10000));
 await q('INSERT INTO safe_pickups (child_id,parent_id,child_name,guardian_name,relation,otp_code) VALUES (?,?,?,?,?,?)',[c.id,req.user.id,c.name,gname.slice(0,100),relation||null,otp_code]);
 res.json({message:'OTP Generated!',otp_code});
});

get('/api/pickup',null,async(req,res)=>{
 const{id,role}=req.user;
 const cols='id,child_id,child_name,guardian_name,relation,status,created_at'; // no otp_code
 res.json(role==='parent'?await q('SELECT * FROM safe_pickups WHERE parent_id=? ORDER BY created_at DESC',[id])
  :role==='teacher'?await q(`SELECT ${cols} FROM safe_pickups WHERE child_id IN (SELECT c.id FROM children c JOIN batches b ON b.id=c.batch_id WHERE b.teacher_id=?) ORDER BY created_at DESC`,[id])
  :await q(`SELECT ${cols} FROM safe_pickups ORDER BY created_at DESC`));
});

post('/api/pickup/verify',['teacher','admin'],async(req,res)=>{
 const{id,entered_otp}=req.body;
 const fail=(code,msg)=>res.status(code).json({success:false,error:msg,message:msg});
 const[p]=await q('SELECT * FROM safe_pickups WHERE id=?',[id]);
 if(!p)return fail(404,'Not found');
 if(req.user.role==='teacher'&&!(await q('SELECT c.id FROM children c JOIN batches b ON b.id=c.batch_id WHERE c.id=? AND b.teacher_id=?',[p.child_id,req.user.id])).length)
  return fail(403,'This child is not in your batch');
 if(p.status==='Verified')return fail(400,'Already handed over. Ask the parent to create a new OTP.');
 if(Date.now()-new Date(p.created_at)>24*3600*1000)return fail(400,'This OTP has expired. Ask the parent to create a new one.');
 if(p.otp_code!==String(entered_otp||'').trim())return fail(400,'Wrong OTP! Do not handover.');
 await q("UPDATE safe_pickups SET status='Verified' WHERE id=?",[id]);
 res.json({success:true,message:'Verified! Safe to handover child.'});
});

post('/api/pickup/verify', null, async (req, res) => {
  const { id, entered_otp } = req.body;
  const rows = await q('SELECT * FROM safe_pickups WHERE id=?', [id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  if (rows[0].otp_code === entered_otp) {
    await q("UPDATE safe_pickups SET status='Verified' WHERE id=?", [id]);
    res.json({ success: true, message: 'Verified! Safe to handover child.' });
  } else {
    res.status(400).json({ success: false, message: 'Wrong OTP! Do not handover.' });
  }
});

// ---- Medical info & vaccinations
const MED=['blood_group','food_allergy','drug_allergy','allergy_reaction','conditions','medications','hospital_name','hospital_phone','doctor_name','doctor_phone'];

get('/api/medical/:cid',null,async(req,res)=>{
 if(!await canSee(req.user,req.params.cid))return res.status(403).json({error:'Forbidden'});
 const[info]=await q('SELECT * FROM medical_info WHERE child_id=?',[req.params.cid]);
 const vaccines=await q("SELECT id,child_id,vaccine_name,dose,DATE_FORMAT(date_given,'%Y-%m-%d') date_given,DATE_FORMAT(next_due,'%Y-%m-%d') next_due,status FROM vaccinations WHERE child_id=? ORDER BY date_given DESC,id DESC",[req.params.cid]);
 res.json({info:info||null,vaccines});
});

put('/api/medical/:cid',['parent','admin'],async(req,res)=>{
 if(!await canSee(req.user,req.params.cid))return res.status(403).json({error:'Forbidden'});
 const vals=MED.map(k=>String(req.body[k]??'').trim()||null);
 if(vals[0]){vals[0]=vals[0].toUpperCase();if(!/^(A|B|AB|O)[+-]$/.test(vals[0]))return res.status(400).json({error:'Blood group must look like A+, B-, AB+, O+'});}
 await q(`INSERT INTO medical_info(child_id,${MED.join(',')},updated_by) VALUES(?${',?'.repeat(MED.length)},?)
  ON DUPLICATE KEY UPDATE ${MED.map(k=>k+'=VALUES('+k+')').join(',')},updated_by=VALUES(updated_by),updated_at=NOW()`,[req.params.cid,...vals,req.user.id]);
  await q('UPDATE children SET allergies=? WHERE id=?',[[vals[1],vals[2]].filter(Boolean).join(', '),req.params.cid]);
  audit('medical_updated|'+await nm('SELECT name FROM children WHERE id=?',req.params.cid),req.user.id);
 res.json({ok:1});
});

post('/api/vaccinations',['parent','admin'],async(req,res)=>{
 const{child_id,vaccine_name,dose,date_given,next_due}=req.body;
 if(!child_id||!String(vaccine_name||'').trim()||!date_given)return res.status(400).json({error:'Vaccine name and date given are required'});
 if(!await canSee(req.user,child_id))return res.status(403).json({error:'Forbidden'});
 await q('INSERT INTO vaccinations(child_id,vaccine_name,dose,date_given,next_due,status) VALUES(?,?,?,?,?,?)',
  [child_id,vaccine_name.trim(),dose||null,date_given,next_due||null,req.user.role==='admin'?'verified':'pending']);
 audit('vaccine_added|'+vaccine_name.trim(),req.user.id);
 res.json({ok:1});
});

put('/api/vaccinations/:id/verify',['admin'],async(req,res)=>{
 const n=await nm('SELECT vaccine_name FROM vaccinations WHERE id=?',req.params.id);
 await q("UPDATE vaccinations SET status='verified' WHERE id=?",[req.params.id]);
 audit('vaccine_verified|'+n,req.user.id);
 res.json({ok:1});
});

// ---- Fees
const MONTH=/^\d{4}-(0[1-9]|1[0-2])$/;
const PAYM=['bkash','nagad','rocket','bank'];
const FEE_SQL=`SELECT f.id,f.child_id,f.month,f.amount,DATE_FORMAT(f.due_date,'%Y-%m-%d') due_date,f.status,f.method,f.trx_id,DATE_FORMAT(f.paid_at,'%Y-%m-%d') paid_at`;
const feeChild=id=>nm('SELECT c.name FROM fee_invoices f JOIN children c ON c.id=f.child_id WHERE f.id=?',id);

get('/api/fees/child/:cid',['parent','admin'],async(req,res)=>{
 if(!await canSee(req.user,req.params.cid))return res.status(403).json({error:'Forbidden'});
 res.json(await q(FEE_SQL+' FROM fee_invoices f WHERE f.child_id=? ORDER BY f.month DESC',[req.params.cid]));
});

get('/api/fees',['admin'],async(req,res)=>{
 const m=req.query.month||'';
 res.json(await q(FEE_SQL+`,c.name child_name FROM fee_invoices f JOIN children c ON c.id=f.child_id WHERE (?='' OR f.month=?) ORDER BY f.month DESC,c.name`,[m,m]));
});

put('/api/children/:id/fee',['admin'],async(req,res)=>{
 const a=Number(req.body.monthly_fee);
 if(!Number.isFinite(a)||a<0||a>1000000)return res.status(400).json({error:'Enter a valid amount'});
 await q('UPDATE children SET monthly_fee=? WHERE id=?',[a,req.params.id]);
 audit('fee_set|'+await nm('SELECT name FROM children WHERE id=?',req.params.id)+' '+a,req.user.id);
 res.json({ok:1});
});

post('/api/fees/generate',['admin'],async(req,res)=>{
 const{month}=req.body;
 if(!MONTH.test(month||''))return res.status(400).json({error:'Month must look like 2026-12'});
 const r=await q('INSERT IGNORE INTO fee_invoices(child_id,month,amount,due_date) SELECT id,?,monthly_fee,? FROM children WHERE active=1 AND monthly_fee>0',[month,month+'-10']);
 audit('fees_generated|'+month+' ('+r.affectedRows+')',req.user.id);
 res.json({created:r.affectedRows});
});

put('/api/fees/:id/submit',['parent'],async(req,res)=>{
 const[inv]=await q('SELECT child_id,status FROM fee_invoices WHERE id=?',[req.params.id]);
 if(!inv||!await canSee(req.user,inv.child_id))return res.status(403).json({error:'Forbidden'});
 if(inv.status==='paid')return res.status(400).json({error:'Already paid'});
 const trx=String(req.body.trx_id||'').trim();
 if(!PAYM.includes(req.body.method)||trx.length<4||trx.length>50)return res.status(400).json({error:'Choose a method and enter the transaction ID'});
 await q("UPDATE fee_invoices SET status='submitted',method=?,trx_id=? WHERE id=?",[req.body.method,trx,req.params.id]);
 audit('fee_submitted|'+await feeChild(req.params.id),req.user.id);
 res.json({ok:1});
});

put('/api/fees/:id/confirm',['admin'],async(req,res)=>{
 const m=PAYM.concat('cash').includes(req.body.method)?req.body.method:null;
 await q("UPDATE fee_invoices SET status='paid',paid_at=NOW(),method=COALESCE(?,method,'cash') WHERE id=?",[m,req.params.id]);
 audit('fee_confirmed|'+await feeChild(req.params.id),req.user.id);
 res.json({ok:1});
});

put('/api/fees/:id/reject',['admin'],async(req,res)=>{
 await q("UPDATE fee_invoices SET status='unpaid',method=NULL,trx_id=NULL WHERE id=? AND status='submitted'",[req.params.id]);
 audit('fee_rejected|'+await feeChild(req.params.id),req.user.id);
 res.json({ok:1});
});

// ---- Child progress: growth, weekly notes, milestones
const WEEK_SQL='DATE_SUB(CURDATE(),INTERVAL (DAYOFWEEK(CURDATE())-1) DAY)'; // সপ্তাহ শুরু রবিবার

get('/api/progress/:cid',null,async(req,res)=>{
 const cid=req.params.cid;
 if(!await canSee(req.user,cid))return res.status(403).json({error:'Forbidden'});
 const[w]=await q(`SELECT DATE_FORMAT(${WEEK_SQL},'%Y-%m-%d') w`);
 const growth=await q("SELECT id,DATE_FORMAT(measured_on,'%Y-%m-%d') measured_on,height_cm,weight_kg FROM growth_records WHERE child_id=? ORDER BY measured_on,id",[cid]);
 const comments=await q("SELECT w.id,DATE_FORMAT(w.week_start,'%Y-%m-%d') week_start,w.comment,u.name teacher FROM weekly_comments w LEFT JOIN users u ON u.id=w.teacher_id WHERE w.child_id=? ORDER BY w.week_start DESC LIMIT 12",[cid]);
 const milestones=await q("SELECT m.id,m.area,m.name_bn,m.name_en,cm.status,DATE_FORMAT(cm.achieved_on,'%Y-%m-%d') achieved_on FROM milestones m LEFT JOIN child_milestones cm ON cm.milestone_id=m.id AND cm.child_id=? ORDER BY m.id",[cid]);
 res.json({week:w.w,growth,comments,milestones});
});

post('/api/progress/:cid/growth',['teacher','admin'],async(req,res)=>{
 if(!await canSee(req.user,req.params.cid))return res.status(403).json({error:'Forbidden'});
 const num=v=>v===''||v==null?null:Number(v);
 const h=num(req.body.height_cm),w=num(req.body.weight_kg);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(req.body.measured_on||''))return res.status(400).json({error:'Date is required'});
 if(h===null&&w===null)return res.status(400).json({error:'Enter height or weight'});
 if((h!==null&&!(h>=30&&h<=200))||(w!==null&&!(w>=2&&w<=100)))return res.status(400).json({error:'Check the values: height 30-200 cm, weight 2-100 kg'});
 await q('INSERT INTO growth_records(child_id,measured_on,height_cm,weight_kg,recorded_by) VALUES(?,?,?,?,?)',[req.params.cid,req.body.measured_on,h,w,req.user.id]);
 res.json({ok:1});
});

del('/api/progress/growth/:id',['teacher','admin'],async(req,res)=>{
 const[g]=await q('SELECT child_id FROM growth_records WHERE id=?',[req.params.id]);
 if(!g||!await canSee(req.user,g.child_id))return res.status(403).json({error:'Forbidden'});
 await q('DELETE FROM growth_records WHERE id=?',[req.params.id]);
 res.json({ok:1});
});

put('/api/progress/:cid/comment',['teacher','admin'],async(req,res)=>{
 if(!await canSee(req.user,req.params.cid))return res.status(403).json({error:'Forbidden'});
 const c=String(req.body.comment||'').trim();
 if(!c||c.length>1000)return res.status(400).json({error:'Write a note (up to 1000 characters)'});
 await q(`INSERT INTO weekly_comments(child_id,week_start,comment,teacher_id) VALUES(?,${WEEK_SQL},?,?) ON DUPLICATE KEY UPDATE comment=VALUES(comment),teacher_id=VALUES(teacher_id)`,[req.params.cid,c,req.user.id]);
 res.json({ok:1});
});

put('/api/progress/:cid/milestone',['teacher','admin'],async(req,res)=>{
 const cid=req.params.cid,{milestone_id,status}=req.body;
 if(!await canSee(req.user,cid))return res.status(403).json({error:'Forbidden'});
 if(!(await q('SELECT id FROM milestones WHERE id=?',[milestone_id])).length)return res.status(400).json({error:'Unknown milestone'});
 if(status==='none')await q('DELETE FROM child_milestones WHERE child_id=? AND milestone_id=?',[cid,milestone_id]);
 else if(status==='learning'||status==='achieved')
  await q("INSERT INTO child_milestones(child_id,milestone_id,status,achieved_on,teacher_id) VALUES(?,?,?,IF(?='achieved',CURDATE(),NULL),?) ON DUPLICATE KEY UPDATE status=VALUES(status),achieved_on=VALUES(achieved_on),teacher_id=VALUES(teacher_id)",[cid,milestone_id,status,status,req.user.id]);
 else return res.status(400).json({error:'Invalid status'});
 res.json({ok:1});
});

// ---- Photo gallery (built from activity photos)
get('/api/gallery/:cid',null,async(req,res)=>{
 if(!await canSee(req.user,req.params.cid))return res.status(403).json({error:'Forbidden'});
 res.json(await q("SELECT id,photo,type,detail,DATE_FORMAT(created_at,'%Y-%m-%d') day FROM activities WHERE child_id=? AND photo IS NOT NULL AND photo<>'' ORDER BY created_at DESC,id DESC LIMIT 200",[req.params.cid]));
});

// ---- Events calendar
const EV_SQL="SELECT e.id,e.title,e.title_en,e.description,e.description_en,e.location,e.location_en,DATE_FORMAT(e.event_date,'%Y-%m-%d') event_date,TIME_FORMAT(e.start_time,'%H:%i') start_time,e.batch_id,b.name batch_name FROM calendar_events e LEFT JOIN batches b ON b.id=e.batch_id WHERE e.event_date>=DATE_SUB(CURDATE(),INTERVAL 120 DAY)";
const EV_ORD=' ORDER BY e.event_date,e.start_time LIMIT 300';

get('/api/events',null,async(req,res)=>{
 const{id,role}=req.user;
 res.json(role==='admin'?await q(EV_SQL+EV_ORD)
  :role==='parent'?await q(EV_SQL+' AND (e.batch_id IS NULL OR e.batch_id IN (SELECT batch_id FROM children WHERE parent_id=? AND active=1))'+EV_ORD,[id])
  :await q(EV_SQL+' AND (e.batch_id IS NULL OR e.batch_id IN (SELECT id FROM batches WHERE teacher_id=?))'+EV_ORD,[id]));
});

post('/api/events',['admin'],async(req,res)=>{
 const{title,title_en,description,description_en,event_date,start_time,location,location_en,batch_id,also}=req.body;
 const t=String(title||'').trim();
 if(!t||!/^\d{4}-\d{2}-\d{2}$/.test(event_date||''))return res.status(400).json({error:'Title and date are required'});
 if(start_time&&!/^\d{2}:\d{2}$/.test(start_time))return res.status(400).json({error:'Invalid time'});
 await q('INSERT INTO calendar_events(title,title_en,description,description_en,event_date,start_time,location,location_en,batch_id,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)',
  [t.slice(0,150),String(title_en||'').trim().slice(0,255)||null,description||null,description_en||null,event_date,start_time||null,location||null,location_en||null,batch_id||null,req.user.id]);
 if(also)await q('INSERT INTO notices(title,body,batch_id,created_by) VALUES(?,?,?,?)',
  [t.slice(0,100),'📅 '+event_date+(start_time?' · '+start_time:'')+(location?' · 📍 '+location:'')+(description?'\n'+description:''),batch_id||null,req.user.id]);
 audit('event_added|'+t,req.user.id);
 res.json({ok:1});
});

del('/api/events/:id',['admin'],async(req,res)=>{
 const n=await nm('SELECT title FROM calendar_events WHERE id=?',req.params.id);
 await q('DELETE FROM calendar_events WHERE id=?',[req.params.id]);
 audit('event_removed|'+n,req.user.id);
 res.json({ok:1});
});

// ---- Complaints about teachers (parent -> admin only; teachers never see these)
const CCAT=['behaviour','safety','communication','care','other'],CST=['submitted','reviewing','resolved'];

post('/api/complaints',['parent'],async(req,res)=>{
 const{child_id,category,anonymous}=req.body,d=String(req.body.details||'').trim();
 if(!CCAT.includes(category)||d.length<10||d.length>2000)return res.status(400).json({error:'Choose a type and describe the problem (10-2000 characters)'});
 if(!await canSee(req.user,child_id))return res.status(403).json({error:'Forbidden'});
 const[b]=await q('SELECT b.teacher_id FROM children c JOIN batches b ON b.id=c.batch_id WHERE c.id=?',[child_id]);
 if(!b||!b.teacher_id)return res.status(400).json({error:'This child has no teacher assigned'});
 await q('INSERT INTO complaints(parent_id,child_id,teacher_id,category,details,anonymous) VALUES(?,?,?,?,?,?)',[req.user.id,child_id,b.teacher_id,category,d,anonymous?1:0]);
 res.json({ok:1});
});

get('/api/complaints/mine',['parent'],async(req,res)=>res.json(await q(
 "SELECT c.id,c.category,c.details,c.status,c.admin_reply,DATE_FORMAT(c.created_at,'%Y-%m-%d') day,t.name teacher_name FROM complaints c LEFT JOIN users t ON t.id=c.teacher_id WHERE c.parent_id=? ORDER BY c.id DESC",[req.user.id])));

get('/api/complaints',['admin'],async(req,res)=>res.json(await q(
 "SELECT c.id,c.category,c.details,c.status,c.admin_reply,c.anonymous,DATE_FORMAT(c.created_at,'%Y-%m-%d') day,t.name teacher_name,IF(c.anonymous,NULL,p.name) parent_name,IF(c.anonymous,NULL,ch.name) child_name FROM complaints c LEFT JOIN users t ON t.id=c.teacher_id LEFT JOIN users p ON p.id=c.parent_id LEFT JOIN children ch ON ch.id=c.child_id ORDER BY (c.status='resolved'),c.id DESC")));

put('/api/complaints/:id',['admin'],async(req,res)=>{
 const r=String(req.body.admin_reply||'').trim();
 if(!CST.includes(req.body.status)||r.length>1000)return res.status(400).json({error:'Invalid status or reply too long'});
 await q('UPDATE complaints SET status=?,admin_reply=? WHERE id=?',[req.body.status,r||null,req.params.id]);
 audit('complaint_updated|#'+req.params.id+' '+req.body.status,req.user.id);
 res.json({ok:1});
});
server.listen(process.env.PORT||5000,()=>console.log('API on port '+(process.env.PORT||5000)));