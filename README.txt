FOODVAI 2.0 — SHARE FOOD. CARE PEOPLE.
Tech: HTML, CSS, JavaScript + Node.js/Express + MySQL
Team: TechNova

WHAT'S INCLUDED
Phase 1 — Core platform
- Existing FoodVai homepage, English/Bangla toggle, original blue #2563EB + gold/lavender styling retained.
- Food Provider, NGO and Volunteer registration/login (admin cannot self-register).
- Food donation posting with preparation time, deadline, handling notes, address and optional map coordinates.
- Admin approval/rejection workflow.
- NGO food requests; donor accepts/rejects requests.
- Role-based dashboards and impact statistics.

Phase 2 — FoodRadar and delivery
- FoodRadar map using Leaflet + OpenStreetMap; map pins appear for donations with latitude/longitude.
- Approved active donations list and map; refresh and optional browser geolocation.
- Pickup task created when a donor accepts an NGO request.
- Volunteers claim open tasks and update Picked Up → On The Way → Delivered.
- In-app notifications for request and delivery events.
- Donor confirms final impact and beneficiary count after delivery.

Phase 3 — Engagement
- Meet FoodAI conversational assistant powered by Google Gemini API, with Bangla/English support, short conversation context, and read-only account-aware summaries for signed-in users.
- Points for confirmed donations and completed volunteer deliveries.
- Community leaderboard and reward history.
- Monthly and annual awards for Best Donor, Best NGO and Best Volunteer.
- Admin can publish a winner with their uploaded photo; public homepage shows current winners.
- Permanent searchable award archive; certificates open in a printable / Save-as-PDF view.
- Impact dashboard fed from MySQL.

SETUP
To publish on Vercel, see DEPLOY.md. HTML, CSS and JS now live in the public/ folder.
1. Install Node.js 18+ and MySQL 8+. FoodAI uses Node.js built-in fetch; Node.js 18+ is required.
2. For a NEW database, import database/foodvai.sql. If upgrading the existing FoodVai database, back it up first and import database/upgrade-v2.sql instead (do not run both).
3. Copy .env.example to .env and set DB credentials, a private JWT_SECRET (32+ random characters), and GEMINI_API_KEY for Meet FoodAI.
4. Install packages: npm install
5. Start server: npm start
6. Open http://localhost:3000 (do not open HTML through Live Server).

ADMIN ACCOUNT
- Admin is intentionally not available through public registration.
- Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE and ADMIN_PASSWORD in .env, then run: npm run admin:create
- After creating the account, remove ADMIN_PASSWORD from .env or replace it with a blank value. Never upload .env.

TEST FLOW
1. Create a Food Provider account and post a donation.
2. Create an Admin account using the secure bootstrap command; approve the donation in Admin Dashboard.
3. Create an NGO account; use Find Food or FoodRadar to request the donation.
4. Login as the Food Provider; accept the NGO request. This creates an open pickup task.
5. Create a Volunteer account; claim the task and update Picked Up, On The Way, Delivered.
6. Login as the Food Provider; confirm the beneficiary count through the donation completion API (PATCH /api/donations/:id/complete) after the actual distribution.
7. Review impact, reward points, leaderboard and notifications.

IMPORTANT LIMITATIONS / PRODUCTION CHECKLIST
- FoodAI requires a valid server-side GEMINI_API_KEY. Without the key, the chat returns a clear setup message and does not pretend to be live AI.
- Map markers require latitude/longitude. If coordinates are omitted, donations still appear in the list. Leaflet tiles require internet access.
- Notifications are in-app database notifications; push notifications/email/SMS are not configured.
- Food safety, NGO identity and delivery evidence need real-world moderation. Never treat an uploaded listing as safety-certified.
- Before public launch: enforce HTTPS, secure httpOnly cookies, CSRF protection, strict validation, image upload scanning, audit logs, backups, admin user management, rate limits per account, and privacy review. Use an external AI provider only after adding server-side secrets and abuse controls.

KEY API ROUTES
POST /api/auth/register | POST /api/auth/login | GET /api/auth/me
GET/POST /api/donations | GET /api/donations/mine | POST /api/donations/:id/request
PATCH /api/donations/:id/complete
GET /api/requests | PATCH /api/requests/:id
GET /api/tasks | POST /api/tasks/:id/claim | PATCH /api/tasks/:id/status
GET /api/notifications | PATCH /api/notifications/read-all
GET /api/rewards | GET /api/leaderboard | GET /api/awards | POST /api/admin/awards (admin) | POST /api/ai/assist (Gemini-powered; GEMINI_API_KEY required)
GET /api/admin/overview | PATCH /api/admin/donations/:id
GET /api/impact | GET /api/health

AWARDS WORKFLOW
- Run the database import/migration above to create the awards archive table.
- Login to Admin Dashboard. In Publish Award Winner, choose Monthly or Yearly, category, winner, period and the winner's photo (obtain permission before displaying it).
- Publish one winner per category and period. The homepage current cards update from the database; previous award records remain searchable by year/month.
- Click View Digital Certificate to open the certificate, then use Print / Save as PDF.
- Monthly/yearly winner selection is published by an admin after reviewing verified activity. The system does not automatically decide winners from points.



MEET FOODAI — ADVANCED GEMINI ASSISTANT
1. Create a Gemini API key in Google AI Studio: https://aistudio.google.com/apikey
2. Copy the key into the server .env as GEMINI_API_KEY=your_key. Never put this key in HTML/JavaScript, screenshots, GitHub, or a public repository.
3. Optional model setting: GEMINI_MODEL=gemini-3.5-flash-lite. Restart the server after changing .env.
4. FoodAI supports Bangla, Banglish and English, recent chat context (held in the current browser page only), FoodVai workflow guidance, and a small read-only snapshot of active FoodRadar listings.
5. When a member is logged in, FoodAI can read only that member's own role, points total and role-specific activity counts. Guests receive general platform guidance. It never receives another member's private ledger.
6. FoodAI cannot create/approve donations, accept requests, assign tasks, change points, publish awards, or perform database writes. Use the proper FoodVai dashboard for actions.
7. Chat messages are not saved to the ai_feedback table by this endpoint. The browser conversation context is temporary and is cleared when the page is reloaded.
8. Gemini API usage may have quotas or costs depending on the Google account and current plan. If the API key is missing, invalid, restricted, or quota-limited, FoodAI will show a setup/service message.

SMART NEARBY DONATION EMAIL ALERTS
----------------------------------
1. NGO and Volunteer users should register with their service area (example: Ashulia, Savar, Dhaka). They can optionally add GPS coordinates and choose a 5/10/20/30 km alert radius.
2. Donors should enter a clear pickup address. For better GPS matching, use the current pickup location button or enter latitude/longitude.
3. Donations remain pending until an Admin approves them. After approval, FoodVai matches active, verified NGOs and Volunteers by service-area text OR GPS distance and creates an in-app notification.
4. To send email too, configure SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM and APP_BASE_URL in .env. For Gmail, use a Google App Password (never your normal account password).
5. Install dependencies with npm install, import database/foodvai.sql for a new database; for an existing database, apply the original upgrade-v2.sql if not already applied, then run database/upgrade-nearby-notifications.sql once, then restart the server.
6. If SMTP is not configured, in-app notifications still work; email status is recorded as not_configured. Duplicate alerts for the same donation and recipient are prevented.

SECURITY / PRIVACY
------------------
Location access is optional and only requested after the user presses the location button. Store SMTP credentials only in the server .env file; never put them in frontend JavaScript or commit .env to Git. Only active, verified NGO and Volunteer accounts with notifications enabled are eligible.


AWARDS — AUTOMATIC CERTIFICATE GENERATION
1. Sign in as Admin and open Admin Dashboard > Publish Award Winner.
2. Select award period, category, and the verified winner account.
3. The winner display name is filled from the selected account; Admin may edit it.
4. Upload the winner photo and publish.
5. The server automatically creates a unique Certificate ID and saves the winner name, photo, award category and period in the awards table.
6. On the public homepage, the winner photo appears only on the award card. Clicking View Certificate opens a generated certificate with the saved winner name, category, period and Certificate ID. The winner photo is intentionally not shown on the certificate.
7. Use Print / Save as PDF on the certificate page.


MY POINTS & REWARDS (added)
- Food Providers, NGOs and Volunteers can view their own all-time points, current-month points, current-year points, rank and latest 100 point transactions in their dashboard.
- The /api/rewards endpoint requires login and returns only the signed-in account's point ledger. Public leaderboard remains a separate endpoint and does not expose private activity history.
- This feature uses the existing reward_events table; no new SQL migration is required when the supplied foodvai.sql schema is installed.
- Existing verified reward triggers remain: donor impact confirmation (+20), volunteer delivery completion (+25), and NGO receipt after delivery (+15). Points are not awarded merely for posting or claiming food.
- Monthly/yearly rank is calculated within the member's own role category. Dates follow the MySQL server's current date/time settings, matching the leaderboard query.
