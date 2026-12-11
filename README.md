<p align="center">
  <img src="assets/banner.svg" alt="Shishu Bondhon banner" width="100%">
</p>

<h1 align="center">শিশু বন্ধন · Shishu Bondhon</h1>

<p align="center">
  <b>A bilingual (বাংলা / English) daycare management web app that keeps parents, teachers and the daycare admin connected in real time.</b>
</p>

<p align="center">
  <a href="https://shishu-bondhon.pages.dev"><img src="https://img.shields.io/badge/Live%20Demo-shishu--bondhon.pages.dev-ec4899?style=for-the-badge&logo=cloudflarepages&logoColor=white" alt="Live demo"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/MySQL-TiDB%20Cloud-4479A1?logo=mysql&logoColor=white" alt="MySQL">
  <img src="https://img.shields.io/badge/Socket.IO-realtime-010101?logo=socketdotio&logoColor=white" alt="Socket.IO">
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-000000?logo=jsonwebtokens&logoColor=white" alt="JWT">
  <img src="https://img.shields.io/badge/Backend-Render-46E3B7?logo=render&logoColor=black" alt="Render">
</p>

---

## 📖 About

Parents leave their child at a daycare and then spend the whole day wondering — *did my child eat? sleep? is everything okay?*
**Shishu Bondhon** (meaning *"a child's bond"*) solves that. Teachers log activities with photos, mark attendance and message parents directly, while the admin manages the whole daycare from one dashboard. In an emergency, a single **SOS** button alerts everyone instantly.

> Built as the CSE412 (Software Engineering) group project at **East West University**, using **XP + incremental** development over about 3 months.

## ✨ Features

There are three roles, and each one gets its own dashboard:

| 👨‍👩‍👧 Parent | 👩‍🏫 Teacher | 🛡️ Admin |
|---|---|---|
| Daily activity feed with photos | Log meals, naps, play & learning activities | Enrol children and create parent accounts |
| Chat with the teacher (text, voice note, image) | Take daily attendance | Manage users, batches and teachers |
| Create a **Safe Pickup** with a one-time code | Verify the pickup person's code at the gate | Dashboard with live stats & attendance reports |
| Medical info, allergies & vaccination records | Track growth, milestones & weekly comments | Verify vaccinations, handle fee invoices |
| View & pay monthly fees | Press **SOS** in an emergency | Receive SOS alerts and resolve incidents |
| Photo gallery, events calendar, notices | Read notices & emergency contacts | Post notices, events, emergency contacts |
| Private complaints (teachers never see them) | — | Full **audit log** of every important action |

**Also:**
- 🔔 **Real-time notifications** with Socket.IO, with an **SMS fallback** when the user is offline
- 🌐 Full **Bangla / English** switch, saved per user
- 🌙 Dark mode, animated preloader and a playful child-friendly UI
- 🔒 Role-based access: a parent only sees their own child, a teacher only sees their own batch
- 🧪 A **mock mode** (`VITE_MOCK=1`) so the frontend can run without any backend

## 🏗️ Architecture

```mermaid
flowchart LR
    U["👨‍👩‍👧 Parent / 👩‍🏫 Teacher / 🛡️ Admin<br/>(browser)"] -->|HTTPS| FE["React + Vite frontend<br/>Cloudflare Pages"]
    FE -->|REST API + JWT| BE["Node.js + Express API<br/>Render"]
    FE <-->|Socket.IO realtime| BE
    BE -->|mysql2| DB[("MySQL<br/>TiDB Cloud")]
    BE -->|uploads| ST["Photos & voice notes<br/>/uploads"]
    BE -.->|offline fallback| SMS["SMS gateway"]
```

## 🗂️ Project Structure

```
shishu-backend/
├── server.js          # Express API + Socket.IO (60+ endpoints)
├── db.js              # MySQL connection pool
├── seed.js            # Creates demo admin / teacher / parent accounts
├── database/
│   └── schema.sql     # 19 tables: users, children, activities, fees, sos_incidents ...
└── frontend/
    ├── src/
    │   ├── App.jsx        # Main app, dashboards for all 3 roles
    │   ├── SafePickup.jsx # One-time-code pickup flow
    │   ├── Medical.jsx    # Medical info & vaccinations
    │   ├── Fees.jsx       # Fee invoices
    │   ├── Progress.jsx   # Growth, milestones, comments
    │   ├── Gallery.jsx · Events.jsx · Complaints.jsx
    │   ├── i18n.js        # Bangla / English text
    │   └── api.js · mock.js
    └── vite.config.js
```

## 🚀 Run It Locally

**Requirements:** Node.js 18+ and a MySQL database (local MySQL, XAMPP or TiDB Cloud all work).

```bash
# 1. Clone
git clone https://github.com/shawriz/shishu-backend.git
cd shishu-backend

# 2. Create the database tables
mysql -u root -p shishu < database/schema.sql

# 3. Add a .env file (see below), then install & seed
npm install
npm run seed

# 4. Start the backend  ->  http://localhost:5000
npm start

# 5. In a new terminal, start the frontend
cd frontend
npm install
npm run dev
```

**`.env` example**

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=your_password
DB_NAME=shishu
DB_SSL=            # set to 1 for TiDB Cloud
JWT_SECRET=any_long_random_text
PORT=5000
```

For the frontend, set `VITE_API=http://localhost:5000` in `frontend/.env`, or use `VITE_MOCK=1` to try the UI with no backend at all.

**Demo accounts** (created by `npm run seed`, password `123456`):

| Role | Email |
|---|---|
| Admin | `admin@sb.com` |
| Teacher | `teacher@sb.com` |
| Parent | `parent@sb.com` |

## 🔌 API Overview

| Area | Example endpoints |
|---|---|
| Auth | `POST /api/login`, `PUT /api/me/lang` |
| Children | `GET/POST /api/children`, `PUT/DELETE /api/children/:id` |
| Daily care | `POST /api/activities`, `POST /api/attendance`, `GET /api/reports/attendance` |
| Messaging | `GET /api/messages/:uid`, `POST /api/messages` (text / voice / image) |
| Safety | `POST /api/sos`, `GET /api/incidents`, `POST /api/pickup`, `POST /api/pickup/verify` |
| Health | `GET/PUT /api/medical/:cid`, `POST /api/vaccinations` |
| Fees | `POST /api/fees/generate`, `PUT /api/fees/:id/submit`, `PUT /api/fees/:id/confirm` |
| Progress | `GET /api/progress/:cid`, `POST /api/progress/:cid/growth` |
| Admin | `GET /api/stats`, `GET /api/audit`, `/api/users`, `/api/batches` |

All routes except login need a `Bearer` JWT token, and each route checks the user's role.

## 👥 Team — CSE412, Section 4, Group 8

| Member | Role |
|---|---|
| **Shawan Ahmed Rizve** | Backend, database, deployment |
| **Mehjabin Islam Manha** | Backend & database |
| **Shanjida Islam** | Frontend & database |
| **Nadiatul Swargo** | Testing |

Instructor: **Nishat Tasnim Niloy**, Senior Lecturer, East West University.

---

<p align="center">Made with ❤️ in Bangladesh 🇧🇩</p>
