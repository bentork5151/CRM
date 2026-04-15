# 📨 Bentork Industries – Cold SMS & Email Automation Platform

A full-stack marketing automation platform: upload Excel contact lists, validate data, and fire personalised Cold SMS / Cold Email campaigns at scale.

---

## 🗂 Project Structure

```
bentork-crm/
├── backend/
│   ├── config/
│   │   ├── database.js      # Sequelize connection
│   │   └── models.js        # All ORM models + associations
│   ├── middleware/
│   │   └── errors.js        # Central error handler + asyncWrap
│   ├── routes/
│   │   ├── upload.js        # Excel upload, preview, confirm
│   │   ├── campaigns.js     # Campaign CRUD + launch
│   │   ├── leads.js         # Lead list, status update, delete
│   │   └── dashboard.js     # Aggregated stats + activity
│   ├── services/
│   │   ├── excelParser.js   # Column mapping, phone/email validation
│   │   └── dispatcher.js    # Twilio SMS + Nodemailer + bulk dispatch
│   ├── uploads/             # Temp Excel files (auto-created)
│   ├── db.sql               # Raw MySQL schema
│   ├── server.js            # Express + Socket.io entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── ExcelUpload.jsx     # Drag-drop + preview + confirm
    │   │   ├── LeadsTable.jsx      # Searchable, filterable contact table
    │   │   ├── CampaignManager.jsx # Campaign CRUD + real-time progress
    │   │   ├── Sidebar.jsx
    │   │   ├── Topbar.jsx
    │   │   └── StatCard.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx       # Charts + KPI overview
    │   │   ├── UploadPage.jsx
    │   │   ├── LeadsPage.jsx
    │   │   └── CampaignsPage.jsx
    │   ├── services/api.js         # Axios service layer
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css               # Tailwind + component layer
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8+

### 1. Database

```sql
CREATE DATABASE bentork_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then optionally run `backend/db.sql` for the raw schema, or let Sequelize auto-sync on boot.

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env → set DB_HOST, DB_USER, DB_PASSWORD
# Optionally add TWILIO_* and SMTP_* for real sending

npm install
npm run dev
# → http://localhost:5000/api
```

On first boot: tables are auto-created via `sequelize.sync({ alter: true })`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## 🔌 API Reference

### Upload
| Method | Endpoint                          | Description                  |
|--------|-----------------------------------|------------------------------|
| POST   | `/api/upload/preview`             | Parse Excel, return preview  |
| POST   | `/api/upload/confirm`             | Save validated rows to MySQL |
| GET    | `/api/upload/batches`             | List all upload batches      |
| GET    | `/api/upload/batches/:id/leads`   | Paginated leads for batch    |
| DELETE | `/api/upload/batches/:id`         | Delete batch + all leads     |

### Campaigns
| Method | Endpoint                          | Description                  |
|--------|-----------------------------------|------------------------------|
| POST   | `/api/campaigns`                  | Create (sms / email / both)  |
| POST   | `/api/campaigns/:id/launch`       | Fire campaign (async)        |
| GET    | `/api/campaigns`                  | List campaigns               |
| GET    | `/api/campaigns/:id`              | Detail + log entries         |
| DELETE | `/api/campaigns/:id`              | Delete                       |

### Leads
| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | `/api/leads`              | List with filters/search |
| PUT    | `/api/leads/:id/status`   | Update lead status       |
| DELETE | `/api/leads/:id`          | Delete lead              |

### Dashboard
| Method | Endpoint                  | Description                 |
|--------|---------------------------|-----------------------------|
| GET    | `/api/dashboard/stats`    | KPIs + recent campaigns     |
| GET    | `/api/dashboard/activity` | 30-day send activity        |

---

## 📊 Excel Format

| Column     | Required | Accepted Header Names                                    |
|------------|----------|----------------------------------------------------------|
| Name       | ✅ Yes   | Name, Full Name, Contact Name, Person                    |
| Phone      | ✅ Yes   | Phone, Phone No, Mobile, Mobile No, Tel, Cell, WhatsApp  |
| Email      | ❌ No    | Email, Email Address, E-mail, Mail                       |

**Validation rules:**
- Phone: 7–15 digits, auto-normalised to E.164 (+91XXXXXXXXXX)
- Email: standard RFC pattern
- Duplicates (same phone) are flagged as invalid
- Blank rows are skipped silently

---

## 📱 SMS / Email Sending

### Simulation mode (default – no credentials needed)
When Twilio/SMTP credentials are absent, the dispatcher runs in **simulation mode**: logs sends to console, introduces 5% random failures for realistic stats.

### Real Twilio SMS
Set in `.env`:
```
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_FROM_NUMBER=+1XXXXXXXXXX
```

### Real SMTP Email
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=Bentork Industries <you@gmail.com>
```

---

## 🛠 Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React 18, Vite, Tailwind CSS        |
| Icons       | Lucide React                        |
| Charts      | Chart.js + react-chartjs-2          |
| Backend     | Node.js, Express                    |
| Database    | MySQL + Sequelize ORM               |
| Excel       | SheetJS (xlsx)                      |
| SMS         | Twilio (with simulation fallback)   |
| Email       | Nodemailer                          |
| Real-time   | Socket.io (campaign progress)       |
| File upload | Multer                              |

---

## 📄 License
MIT © 2024 Bentork Industries
