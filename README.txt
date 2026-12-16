# 🍲 FoodVai 2.0

\<h2 align="center">SHARE FOOD. CARE PEOPLE.\</h2>

\<p align="center">
&#x20; A Smart Food Donation & Redistribution Platform
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/Version-2.0-blue?style=for-the-badge](https://img.shields.io/badge/Version-2.0-blue?style=for-the-badge)">
&#x20; \<img src="[https://img.shields.io/badge/Status-Development-success?style=for-the-badge](https://img.shields.io/badge/Status-Development-success?style=for-the-badge)">
&#x20; \<img src="[https://img.shields.io/badge/Team-TechNova-purple?style=for-the-badge](https://img.shields.io/badge/Team-TechNova-purple?style=for-the-badge)">
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/HTML5-orange?style=flat-square&logo=html5&logoColor=white](https://img.shields.io/badge/HTML5-orange?style=flat-square\&logo=html5\&logoColor=white)">
&#x20; \<img src="[https://img.shields.io/badge/CSS3-blue?style=flat-square&logo=css3&logoColor=white](https://img.shields.io/badge/CSS3-blue?style=flat-square\&logo=css3\&logoColor=white)">
&#x20; \<img src="[https://img.shields.io/badge/JavaScript-yellow?style=flat-square&logo=javascript&logoColor=black](https://img.shields.io/badge/JavaScript-yellow?style=flat-square\&logo=javascript\&logoColor=black)">
&#x20; \<img src="[https://img.shields.io/badge/Node.js-green?style=flat-square&logo=node.js&logoColor=white](https://img.shields.io/badge/Node.js-green?style=flat-square\&logo=node.js\&logoColor=white)">
&#x20; \<img src="[https://img.shields.io/badge/Express.js-black?style=flat-square&logo=express&logoColor=white](https://img.shields.io/badge/Express.js-black?style=flat-square\&logo=express\&logoColor=white)">
&#x20; \<img src="[https://img.shields.io/badge/MySQL-blue?style=flat-square&logo=mysql&logoColor=white](https://img.shields.io/badge/MySQL-blue?style=flat-square\&logo=mysql\&logoColor=white)">
\</p>

---

## 🌍 About FoodVai

**FoodVai 2.0** is a smart food donation and redistribution platform designed to reduce food waste and connect food providers with NGOs and volunteers.

The platform helps people share surplus food with those who need it through a structured donation, request, approval and delivery system.

Our mission is simple:

**Share Food. Care People.**

## ✨ Key Features

### 🥗 Phase 1 — Core Platform

- Food Provider, NGO and Volunteer Registration & Login
- English and Bangla Language Toggle
- Food Donation Posting
- Admin Approval and Rejection System
- NGO Food Request Management
- Role-Based Dashboards
- Impact Statistics

### 📍 Phase 2 — FoodRadar & Delivery

- Interactive FoodRadar Map
- Leaflet and OpenStreetMap Integration
- Nearby Donation Discovery
- GPS-Based Location Support
- Volunteer Pickup Task Management
- Live Delivery Status Updates
- In-App Notifications
- Beneficiary Confirmation

### 🤖 Phase 3 — Smart Engagement

- Meet FoodAI Powered by Google Gemini
- Bangla, Banglish and English Support
- Reward Points System
- Community Leaderboard
- Monthly and Yearly Awards
- Digital Certificate Generation
- Searchable Award Archive
- Impact Dashboard

### 📧 Smart Nearby Donation Alerts

- Location-Based NGO and Volunteer Matching
- Custom Alert Radius (5/10/20/30 KM)
- In-App Notifications
- Optional Email Notifications

### 🏆 My Points & Rewards

- Personal Reward History
- Monthly and Yearly Points
- Role-Based Ranking
- Verified Activity-Based Rewards

## 🛠️ Technology Stack

| Technology        | Purpose                |
| ----------------- | ---------------------- |
| HTML5             | Frontend Structure     |
| CSS3              | UI Design              |
| JavaScript        | Frontend Functionality |
| Node.js           | Backend Runtime        |
| Express.js        | REST API               |
| MySQL             | Database               |
| Leaflet           | Interactive Maps       |
| OpenStreetMap     | Map Data               |
| Google Gemini API | FoodAI Assistant       |

## 👥 User Roles

| Role          | Responsibilities                      |
| ------------- | ------------------------------------- |
| Food Provider | Donate surplus food                   |
| NGO           | Request available food                |
| Volunteer     | Collect and deliver food              |
| Admin         | Manage platform and approve donations |

## 🔄 How FoodVai Works

1. A Food Provider registers and posts a food donation.
2. Admin reviews and approves the donation.
3. NGOs discover available food through Find Food or FoodRadar.
4. An NGO submits a food request.
5. The Food Provider accepts or rejects the request.
6. A Volunteer claims the pickup task.
7. The Volunteer completes the delivery.
8. The Food Provider confirms the final distribution and beneficiary count.
9. Eligible users receive reward points.

## 🚀 Installation & Setup

### Requirements

- Node.js 18+
- MySQL 8+
- npm

### 1. Clone Repository

```bash
git clone https://github.com/YOUR-USERNAME/foodvai.git
cd foodvai
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Database Setup

For a new database:

```sql
database/foodvai.sql
```

For an existing FoodVai database, back it up first and import:

```sql
database/upgrade-v2.sql
```

For nearby notification upgrades, apply:

```sql
database/upgrade-nearby-notifications.sql
```

Do not import both the new database schema and upgrade schema.

### 4. Environment Configuration

Copy `.env.example` to `.env` and configure:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=foodvai

JWT_SECRET=your_private_secret_key
GEMINI_API_KEY=your_gemini_api_key
```

Configure optional SMTP settings for email notifications.

### 5. Create Admin Account

Set the admin details in `.env` and run:

```bash
npm run admin:create
```

Remove the admin password from `.env` after account creation.

### 6. Start Application

```bash
npm start
```

Open in browser:

```text
http://localhost:3000
```

**Note:** Do not open the HTML files using Live Server. Run the Node.js server.

## 🤖 Meet FoodAI

FoodAI is an AI-powered conversational assistant integrated with Google Gemini API.

Features:

- Bangla, Banglish and English conversations
- FoodVai platform guidance
- Recent conversation context
- Read-only account-aware summaries
- Active FoodRadar listing information

FoodAI does not perform administrative actions or modify database records.

Get your API key: [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)

## 🔐 Security & Privacy

- JWT-based authentication
- Role-based access control
- Private environment variables
- Protected admin registration
- Account-specific reward history
- Optional location permissions
- Server-side AI API key management

**Never upload your `.env` file or expose private API keys on GitHub.**

## 📡 Main API Endpoints

| Method | Endpoint                      | Purpose                |
| ------ | ----------------------------- | ---------------------- |
| POST   | `/api/auth/register`          | User Registration      |
| POST   | `/api/auth/login`             | User Login             |
| GET    | `/api/donations`              | View Donations         |
| POST   | `/api/donations`              | Create Donation        |
| POST   | `/api/donations/:id/request`  | Request Food           |
| PATCH  | `/api/donations/:id/complete` | Confirm Distribution   |
| GET    | `/api/tasks`                  | View Tasks             |
| POST   | `/api/tasks/:id/claim`        | Claim Delivery         |
| GET    | `/api/notifications`          | View Notifications     |
| GET    | `/api/rewards`                | View Rewards           |
| GET    | `/api/leaderboard`            | View Leaderboard       |
| GET    | `/api/awards`                 | View Awards            |
| GET    | `/api/impact`                 | View Impact Statistics |
| POST   | `/api/ai/assist`              | Meet FoodAI            |

## 🏅 Reward System

| Verified Activity             | Points |
| ----------------------------- | -----: |
| Donor Impact Confirmation     |    +20 |
| Volunteer Delivery Completion |    +25 |
| NGO Receipt Confirmation      |    +15 |

Points are awarded only after verified activities.

## 🏆 Awards & Digital Certificates

- Best Donor
- Best NGO
- Best Volunteer
- Monthly and Yearly Awards
- Admin-Published Winners
- Unique Certificate ID
- Printable Digital Certificates
- Searchable Award Archive

## ⚠️ Production Checklist

Before public launch:

- Enable HTTPS
- Configure secure HTTP-only cookies
- Implement CSRF protection
- Add strict input validation
- Scan uploaded images
- Configure database backups
- Add audit logs and rate limits
- Review privacy and moderation policies

## 👨‍💻 Team TechNova

**Project Contributors**

- Md. Mehedi Hasan
- Siam Ahmed Prottoy
- Md. Nayeem Ahmed Fardin

## 💙 Our Mission

We believe that food should never go to waste when someone needs it.

FoodVai connects communities, supports NGOs and empowers volunteers to build a better future.

\<p align="center">   \<b>SHARE FOOD. CARE PEOPLE.\</b>   \<br>   Made with ❤️ by Team TechNova \</p>
