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
 const sql='SELECT c.*,b.name batch,b.teacher_id,p.name parent_name,p.phone parent_phone,t.name teacher_name FROM children c LEFT JOIN batches b ON b.id=c.batch_id LEFT JOIN users p ON p.id=c.parent_id LEFT JOIN users t ON t.id=b.teacher_id';
 res.json(role==='parent'?await q(sql+' WHERE c.active=1 AND c.parent_id=?',[id]):role==='teacher'?await q(sql+' WHERE c.active=1 AND b.teacher_id=?',[id]):await q(sql));
});
post('/api/children',['admin'],async(req,res)=>{
 const{name,batch_id,allergies,parent}=req.body;let parent_id=req.body.parent_id;
 if(!name||!batch_id)return res.status(400).json({error:'Child name and batch are required'});
 if(!parent_id&&parent){ // create the parent account together with the child
  if(!parent.name||!parent.email||!parent.password)return res.status(400).json({error:'Parent name, email and password are required'});
  if((await q('SELECT id FROM users WHERE email=?',[parent.email])).length)return res.status(400).json({error:'This email is already used'});
  const r=await q('INSERT INTO users(name,email,phone,password,role) VALUES(?,?,?,?,"parent")',[parent.name,parent.email,parent.phone||'',await bcrypt.hash(parent.password,10)]);
  parent_id=r.insertId;audit('parent_created|'+parent.name,req.user.id);}
 if(!parent_id)return res.status(400).json({error:'Parent is required'});
 await q('INSERT INTO children(name,batch_id,parent_id,allergies) VALUES(?,?,?,?)',[name,batch_id,parent_id,allergies||'']);audit('child_enrolled|'+name,req.user.id);res.json({ok:1});
});
put('/api/children/:id',['admin'],async(req,res)=>{
 const{batch_id,parent_id,allergies,active,name}=req.body;
 await q('UPDATE children SET name=COALESCE(?,name),batch_id=?,parent_id=?,allergies=?,active=? WHERE id=?',[name||null,batch_id,parent_id,allergies,active?1:0,req.params.id]);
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
get('/api/users',['admin'],async(_,res)=>res.json(await q('SELECT id,name,email,phone,role,sos_enabled FROM users')));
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

server.listen(process.env.PORT||5000,()=>console.log('API on port '+(process.env.PORT||5000)));
