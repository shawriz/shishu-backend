-- Shishu Bondhon database. Import in phpMyAdmin (drops nothing; run on a fresh DB or DROP DATABASE shishu_bondhon first)
CREATE DATABASE IF NOT EXISTS shishu_bondhon CHARACTER SET utf8mb4;
USE shishu_bondhon;
CREATE TABLE users(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(100) NOT NULL,email VARCHAR(100) NOT NULL UNIQUE,phone VARCHAR(20),password VARCHAR(100) NOT NULL,role ENUM('admin','teacher','parent') NOT NULL,sos_enabled TINYINT DEFAULT 1,lang ENUM('bn','en') DEFAULT 'bn',address VARCHAR(255) NULL);
CREATE TABLE batches(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(50) NOT NULL,teacher_id INT NULL,FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE children(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(100) NOT NULL,age TINYINT UNSIGNED NULL,batch_id INT NOT NULL,parent_id INT NOT NULL,allergies VARCHAR(200),photo VARCHAR(200),active TINYINT DEFAULT 1,monthly_fee DECIMAL(10,2) NOT NULL DEFAULT 0,FOREIGN KEY(batch_id) REFERENCES batches(id) ON DELETE RESTRICT,FOREIGN KEY(parent_id) REFERENCES users(id) ON DELETE RESTRICT);
CREATE TABLE activities(id INT AUTO_INCREMENT PRIMARY KEY,child_id INT NOT NULL,teacher_id INT NULL,type ENUM('meal','nap','mood','toilet','activity') NOT NULL,detail VARCHAR(300),photo VARCHAR(200),toilet_type ENUM('pee','poop') NULL,irregular TINYINT DEFAULT 0,event_time VARCHAR(10) NULL,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,INDEX(child_id,created_at),FOREIGN KEY(child_id) REFERENCES children(id) ON DELETE CASCADE,FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE attendance(id INT AUTO_INCREMENT PRIMARY KEY,child_id INT NOT NULL,day DATE NOT NULL,status ENUM('present','absent','late') NOT NULL,UNIQUE KEY(child_id,day),FOREIGN KEY(child_id) REFERENCES children(id) ON DELETE CASCADE);
CREATE TABLE messages(id INT AUTO_INCREMENT PRIMARY KEY,sender_id INT NOT NULL,receiver_id INT NOT NULL,kind ENUM('text','voice','image') DEFAULT 'text',body TEXT,media VARCHAR(200),created_at DATETIME DEFAULT CURRENT_TIMESTAMP,INDEX(sender_id,receiver_id),FOREIGN KEY(sender_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(receiver_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE notices(id INT AUTO_INCREMENT PRIMARY KEY,title VARCHAR(150) NOT NULL,body TEXT,batch_id INT NULL,created_by INT NULL,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(batch_id) REFERENCES batches(id) ON DELETE CASCADE,FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE emergency_contacts(id INT AUTO_INCREMENT PRIMARY KEY,label VARCHAR(50) NOT NULL,phone VARCHAR(20) NOT NULL);
CREATE TABLE sos_incidents(id INT AUTO_INCREMENT PRIMARY KEY,teacher_id INT NULL,type VARCHAR(50),phone VARCHAR(20),location VARCHAR(100),status ENUM('open','resolved') DEFAULT 'open',created_at DATETIME DEFAULT CURRENT_TIMESTAMP,resolved_at DATETIME NULL,FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE audit_log(id INT AUTO_INCREMENT PRIMARY KEY,action VARCHAR(200),user_id INT NULL,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL);
INSERT INTO emergency_contacts(label,phone) VALUES('Fire','999'),('Hospital','999'),('Ambulance','999'),('Police','999');
-- Safe pickup (parent creates an OTP, teacher/admin verifies)
CREATE TABLE safe_pickups (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_name VARCHAR(100) NOT NULL,
  guardian_name VARCHAR(100) NOT NULL,
  relation VARCHAR(50) NOT NULL,
  otp_code VARCHAR(10) NOT NULL,
  status ENUM('Pending','Verified') DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  child_id INT(11) DEFAULT NULL,
  parent_id INT(11) DEFAULT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE calendar_events (
  id INT(11) NOT NULL AUTO_INCREMENT,
  title VARCHAR(150) NOT NULL,
  title_en VARCHAR(255) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  description_en TEXT DEFAULT NULL,
  event_date DATE NOT NULL,
  start_time TIME DEFAULT NULL,
  location VARCHAR(150) DEFAULT NULL,
  location_en VARCHAR(255) DEFAULT NULL,
  batch_id INT(11) DEFAULT NULL,
  created_by INT(11) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


INSERT INTO calendar_events
  (id, title, title_en, description, description_en, event_date, start_time, location, location_en, batch_id, created_by, created_at) 
VALUES
  (1, 'বার্ষিক ক্রীড়া দিবস', 'Annual Sports Day', 'শিশুদের দৌড়, বল ছোড়া ও পুরস্কার বিতরণ। অভিভাবকদের...', 'Running, ball throw and prize distribution for the...', '2026-12-05', '10:00:00', 'স্কুল মাঠ', 'School Field', NULL, NULL, '2026-11-28 21:09:37'),
  (2, 'অভিভাবক-শিক্ষক সভা', 'Parent-Teacher Meeting', 'শিশুদের অগ্রগতি নিয়ে আলোচনা।', 'Discussion about the children''s progress.', '2026-12-12', '16:30:00', 'মূল হলরুম', 'Main Hall', NULL, NULL, '2026-11-28 21:09:37'),
  (3, 'শীতকালীন ছুটি', 'Winter Break', 'এই দিন কোনো ক্লাস হবে না।', 'No classes on this day.', '2026-12-16', NULL, NULL, NULL, NULL, NULL, '2026-11-28 21:09:37');


CREATE TABLE complaints (
  id INT(11) NOT NULL AUTO_INCREMENT,
  parent_id INT(11) NOT NULL,
  child_id INT(11) NOT NULL,
  teacher_id INT(11) NOT NULL,
  category ENUM('behaviour','safety','communication','care','other') NOT NULL,
  details TEXT NOT NULL,
  anonymous TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('submitted','reviewing','resolved') NOT NULL DEFAULT 'submitted',
  admin_reply TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE fee_invoices (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_id INT(11) NOT NULL,
  month CHAR(7) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  status ENUM('unpaid','submitted','paid') DEFAULT 'unpaid',
  method VARCHAR(20) DEFAULT NULL,
  trx_id VARCHAR(50) DEFAULT NULL,
  paid_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_child_month (child_id, month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE growth_records (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_id INT(11) NOT NULL,
  measured_on DATE NOT NULL,
  height_cm DECIMAL(5,1) DEFAULT NULL,
  weight_kg DECIMAL(5,2) DEFAULT NULL,
  recorded_by INT(11) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE medical_info (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_id INT(11) NOT NULL,
  blood_group VARCHAR(5) DEFAULT NULL,
  food_allergy TEXT DEFAULT NULL,
  drug_allergy TEXT DEFAULT NULL,
  allergy_reaction TEXT DEFAULT NULL,
  conditions TEXT DEFAULT NULL,
  medications TEXT DEFAULT NULL,
  hospital_name VARCHAR(150) DEFAULT NULL,
  hospital_phone VARCHAR(30) DEFAULT NULL,
  doctor_name VARCHAR(100) DEFAULT NULL,
  doctor_phone VARCHAR(30) DEFAULT NULL,
  updated_by INT(11) DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY child_id (child_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE milestones (
  id INT(11) NOT NULL AUTO_INCREMENT,
  area VARCHAR(20) NOT NULL,
  name_bn VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO milestones (area,name_bn,name_en) VALUES
('creative','ছবি আঁকা','Drawing'),
('creative','রং করা','Colouring'),
('creative','কাগজ দিয়ে হাতের কাজ','Simple paper craft'),
('language','ছড়া বলা','Reciting rhymes'),
('language','অক্ষর চেনা','Recognising letters'),
('language','ছোট বাক্যে কথা বলা','Speaking in short sentences'),
('numbers','১ থেকে ১০ গোনা','Counting to 10'),
('numbers','আকার চেনা','Recognising shapes'),
('numbers','রং চেনা','Recognising colours'),
('social','খেলনা ভাগ করে নেওয়া','Sharing toys'),
('social','নিজে হাত ধোয়া','Washing hands alone'),
('social','অন্যদের সাথে খেলা','Playing with others'),
('motor','ক্রেয়ন ধরা','Holding a crayon'),
('motor','লাফানো','Jumping'),
('motor','বল ছোড়া','Throwing a ball');

CREATE TABLE vaccinations (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_id INT(11) NOT NULL,
  vaccine_name VARCHAR(100) NOT NULL,
  dose VARCHAR(20) DEFAULT NULL,
  date_given DATE DEFAULT NULL,
  next_due DATE DEFAULT NULL,
  card_image VARCHAR(255) DEFAULT NULL,
  status ENUM('pending','verified') DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE child_milestones (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_id INT(11) NOT NULL,
  milestone_id INT(11) NOT NULL,
  status ENUM('learning','achieved') NOT NULL,
  achieved_on DATE DEFAULT NULL,
  teacher_id INT(11) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_child_ms (child_id, milestone_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE weekly_comments (
  id INT(11) NOT NULL AUTO_INCREMENT,
  child_id INT(11) NOT NULL,
  week_start DATE NOT NULL,
  comment TEXT DEFAULT NULL,
  teacher_id INT(11) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_child_week (child_id, week_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
