# 🚂 IndiaRail Express — Railway Reservation System
### Capstone Project | Node.js + Express + SQLite + HTML/CSS/JS

---

## 📋 Project Overview
A full-stack Railway Reservation System with user authentication, train search, seat booking, PNR tracking, cancellation, and an admin dashboard.

---

## 🛠️ Tech Stack
| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express.js |
| Database | SQLite (via better-sqlite3) |
| Frontend | HTML5, CSS3, Vanilla JavaScript (SPA) |
| Auth | JWT (JSON Web Tokens) + bcryptjs |
| Styling | Custom CSS with CSS Variables |

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js v18 or higher → https://nodejs.org
- VS Code (recommended)
- Git (optional)

### 1. Install & Run
```bash
# Open terminal in the project folder
cd railway-reservation

# Install dependencies
npm install

# Start server
npm start
```

### 2. Open Browser
```
http://localhost:3000
```

### 3. Default Login Credentials
| Role  | Email | Password |
|-------|-------|----------|
| Admin | admin@railway.com | admin123 |
| User  | Register from UI | — |

---

## 📁 Project Structure
```
railway-reservation/
├── server.js              ← Entry point (Express app)
├── .env                   ← Environment variables
├── package.json           ← Dependencies
├── database/
│   └── db.js              ← SQLite setup + seed data
├── middleware/
│   └── auth.js            ← JWT auth middleware
├── routes/
│   ├── auth.js            ← Register, Login, Profile
│   ├── trains.js          ← Train search & management
│   ├── booking.js         ← Book, Cancel, PNR check
│   └── admin.js           ← Admin stats & management
└── public/
    ├── index.html         ← Main HTML shell (SPA)
    ├── style.css          ← All styles
    └── app.js             ← All frontend logic
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET  | /api/auth/profile | Get profile (auth required) |
| PUT  | /api/auth/profile | Update profile (auth required) |
| PUT  | /api/auth/change-password | Change password |

### Trains
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/trains | List all trains |
| GET | /api/trains/search?from=&to=&date= | Search trains |
| GET | /api/trains/:id | Get train details |
| GET | /api/trains/stations/all | All stations |
| POST | /api/trains | Add train (admin) |
| DELETE | /api/trains/:id | Remove train (admin) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/bookings | Book ticket |
| GET  | /api/bookings/my-bookings | My bookings (auth) |
| GET  | /api/bookings/pnr/:pnr | PNR status (public) |
| PUT  | /api/bookings/cancel/:id | Cancel booking |
| GET  | /api/bookings/:id | Booking details |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/stats | Dashboard stats |
| GET | /api/admin/users | All users |
| GET | /api/admin/bookings | All bookings |
| GET | /api/admin/revenue | Revenue report |
| DELETE | /api/admin/users/:id | Delete user |

---

## ✨ Features

### User Features
- ✅ Register & Login with JWT authentication
- ✅ Search trains by source, destination & date
- ✅ View fares for all classes (Sleeper, 3AC, 2AC, 1AC)
- ✅ Book tickets with up to 6 passengers
- ✅ Auto PNR number generation
- ✅ Auto seat number assignment
- ✅ PNR status check (no login needed)
- ✅ View booking history
- ✅ Cancel booking with refund calculation
- ✅ Profile management & password change
- ✅ Responsive design (mobile-friendly)

### Admin Features
- ✅ Dashboard with live stats
- ✅ Total users, trains, revenue, bookings
- ✅ View & manage all bookings
- ✅ Add / Remove trains
- ✅ User management (view/delete)
- ✅ Revenue reporting

---

## 🗄️ Database Schema

### Tables
- **users** — id, name, email, password, phone, role
- **trains** — id, train_number, name, source, destination, timings, fares, seats
- **stations** — id, code, name, city, state
- **bookings** — id, pnr, user_id, train_id, date, class, fare, status
- **passengers** — id, booking_id, name, age, gender, seat_number
- **schedules** — train route stops

---

## 🌐 Deployment (Free Options)

### Option 1: Railway.app (Recommended — Free)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway init
railway up
```

### Option 2: Render.com (Free)
1. Push code to GitHub
2. Go to https://render.com → New Web Service
3. Connect GitHub repo
4. Build command: `npm install`
5. Start command: `npm start`

### Option 3: Heroku
```bash
heroku create railway-reservation-yourname
git push heroku main
```

---

## 📸 Screenshots
- Home page with train search
- Search results with fare options
- Booking flow with passenger form
- PNR status page
- User dashboard
- Admin panel

---

## 👤 Author
**[Your Name]**  
Roll Number: [Your Roll Number]  
Batch/Program: [Your Batch]  
Capstone Submission — April 2026
