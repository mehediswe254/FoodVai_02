# FoodVai 2.0 — Share Food. Care People.

A smart food donation and redistribution platform that connects Food Providers, NGOs and Volunteers to reduce food waste and help people in need.

**Tech:** HTML, CSS, JavaScript | Node.js + Express.js | MySQL | Leaflet | Google Gemini API

**Team:** TechNova

## Roles

| **Role** | **What they do** |
|---|---|
| Food Provider | Register, post food donations, manage requests and confirm distribution |
| NGO | Find available food, request donations and confirm received food |
| Volunteer | Discover pickup tasks, collect food and complete deliveries |
| Admin | Approve donations, manage users, publish awards and monitor the platform |

The system uses role-based access control. Admin approval is required before donations become publicly available.

## What's Included

### Phase 1 — Core Platform

- Food Provider, NGO and Volunteer registration/login.
- English and Bangla language toggle.
- Food donation posting with preparation time, deadline, pickup address and handling notes.
- Admin approval and rejection workflow.
- NGO food requests and donor request management.
- Role-based dashboards and impact statistics.

### Phase 2 — FoodRadar and Delivery

- Interactive FoodRadar map using Leaflet and OpenStreetMap.
- Approved active donations list and map markers.
- Optional browser geolocation and GPS coordinates.
- Volunteer pickup task creation and claiming.
- Delivery tracking: Picked Up → On The Way → Delivered.
- In-app notifications for requests and delivery events.
- Donor confirmation of final impact and beneficiary count.

### Phase 3 — Smart Engagement

- Meet FoodAI powered by Google Gemini API.
- Bangla, Banglish and English conversation support.
- Recent conversation context and account-aware summaries.
- Reward points for verified activities.
- Community leaderboard and reward history.
- Monthly and yearly awards for Best Donor, Best NGO and Best Volunteer.
- Admin-published award winners with photos.
- Searchable award archive and digital certificates.
- MySQL-powered impact dashboard.

### Smart Nearby Donation Alerts

- Location-based NGO and Volunteer matching.
- Custom alert radius: 5, 10, 20 and 30 KM.
- In-app notifications.
- Optional email notifications using SMTP.
- Duplicate alert prevention.

## Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Frontend structure |
| CSS3 | UI design and styling |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API |
| MySQL | Database |
| Leaflet | Interactive maps |
| OpenStreetMap | Map data |
| Google Gemini API | FoodAI assistant |

## Project Structure

```text
FoodVai/
│
├── public/                 # Frontend files
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── images/
│
├── database/
│   ├── foodvai.sql
│   ├── upgrade-v2.sql
│   └── upgrade-nearby-notifications.sql
│
├── .env.example
├── .gitignore
├── package.json
├── server.js
├── DEPLOY.md
└── README.md
```

*The structure above is illustrative; adjust it to match the actual repository.*

## How to Run

Install Node.js 18+ and MySQL 8+ first.

**1. Clone the repository**

```bash
git clone https://github.com/YOUR-USERNAME/foodvai.git
cd foodvai
```

**2. Database setup**

For a new database, import:

```text
database/foodvai.sql
```

For an existing FoodVai database, back it up first and import:

```text
database/upgrade-v2.sql
```

For nearby notification upgrades, apply:

```text
database/upgrade-nearby-notifications.sql
```

Do not import both the new database schema and upgrade schema.

**3. Environment configuration**

Copy `.env.example` to `.env` and configure:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=foodvai

JWT_SECRET=your_private_secret_key
GEMINI_API_KEY=your_gemini_api_key
```

Configure SMTP credentials if email notifications are required.

**4. Install packages**

```bash
npm install
```

**5. Create Admin Account**

Set admin information in `.env`:

```env
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PHONE=your_phone
ADMIN_PASSWORD=your_secure_password
```

Then run:

```bash
npm run admin:create
```

Remove the admin password from `.env` after account creation.

**6. Start the server**

```bash
npm start
```

Open:

[http://localhost:3000](http://localhost:3000)

Do not open frontend HTML through Live Server. Use the Node.js server.

## Quick Test

1. Register as a Food Provider and post a donation.
2. Login as Admin and approve the donation.
3. Register as an NGO and request the available food.
4. Login as the Food Provider and accept the request.
5. Register as a Volunteer and claim the pickup task.
6. Update delivery status through Picked Up, On The Way and Delivered.
7. Confirm beneficiary count as the Food Provider.
8. Review impact statistics, reward points, leaderboard and notifications.

## Reward System

| Verified Activity | Points |
|---|---:|
| Donor impact confirmation | +20 |
| Volunteer delivery completion | +25 |
| NGO receipt confirmation | +15 |

Points are awarded only after verified activities.

## Meet FoodAI

FoodAI is a conversational assistant powered by Google Gemini API.

- Supports Bangla, Banglish and English.
- Provides FoodVai platform guidance.
- Uses recent conversation context.
- Provides read-only account-aware summaries.
- Can access a limited snapshot of active FoodRadar listings.

Get an API key from [Google AI Studio](https://aistudio.google.com/apikey).

Add it to the server `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

FoodAI cannot create donations, approve requests, assign tasks, modify points or publish awards.

## Awards and Certificates

- Admin selects Monthly or Yearly award period.
- Selects Best Donor, Best NGO or Best Volunteer.
- Selects a verified winner and uploads their photo with permission.
- The system generates a unique Certificate ID.
- Current winners appear on the public homepage.
- Previous awards remain searchable in the archive.
- Certificates can be printed or saved as PDF.

Winner selection is published by an admin after reviewing verified activity.

## Main API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Registration |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/donations` | Donations |
| POST | `/api/donations/:id/request` | Request food |
| PATCH | `/api/donations/:id/complete` | Confirm distribution |
| GET | `/api/requests` | View requests |
| PATCH | `/api/requests/:id` | Manage requests |
| GET | `/api/tasks` | View tasks |
| POST | `/api/tasks/:id/claim` | Claim delivery |
| PATCH | `/api/tasks/:id/status` | Update delivery |
| GET | `/api/notifications` | Notifications |
| GET | `/api/rewards` | My rewards |
| GET | `/api/leaderboard` | Leaderboard |
| GET | `/api/awards` | Award archive |
| POST | `/api/ai/assist` | FoodAI assistant |
| GET | `/api/impact` | Impact statistics |
| GET | `/api/health` | Server health |

## Security Notes

- Never upload `.env` to GitHub.
- Keep JWT secrets and Gemini API keys private.
- Use server-side role validation.
- Protect admin registration.
- Use HTTPS and secure HTTP-only cookies in production.
- Implement CSRF protection and strict input validation.
- Scan uploaded images and maintain database backups.
- Review privacy and moderation policies.

## Important Limitations

- FoodAI requires a valid server-side Gemini API key.
- FoodRadar map markers require latitude and longitude.
- Leaflet map tiles require internet access.
- Email notifications require SMTP configuration.
- Uploaded food listings are not automatically safety-certified.
- Real-world food safety and delivery require moderation.

## Publishing

- Push the project to GitHub.
- For Vercel deployment, follow `DEPLOY.md`.
- Configure a cloud MySQL database.
- Add environment variables in the hosting platform.
- Never commit `.env` or private API keys.

## About

**FoodVai 2.0**

Project by **Team TechNova**

- Md. Mehedi Hasan
- Siam Ahmed Prottoy
- Md. Nayeem-Ur-Rahman-Fardin

**SHARE FOOD. CARE PEOPLE. ❤️**
