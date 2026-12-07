const db=require('./db'),bcrypt=require('bcryptjs');
(async()=>{
 const h=await bcrypt.hash('123456',10);
 await db.query("INSERT IGNORE INTO users(id,name,email,phone,password,role) VALUES (1,'Admin','admin@sb.com','01700000001',?,'admin'),(2,'Teacher Rina','teacher@sb.com','01700000002',?,'teacher'),(3,'Parent Karim','parent@sb.com','01700000003',?,'parent')",[h,h,h]);
 await db.query("INSERT IGNORE INTO batches(id,name,teacher_id) VALUES (1,'Sunflower',2)");
 await db.query("INSERT IGNORE INTO children(id,name,batch_id,parent_id,allergies) VALUES (1,'Tamim',1,3,'Peanuts')");
 console.log('Seeded. Logins: admin@sb.com / teacher@sb.com / parent@sb.com  password 123456');process.exit();
})();