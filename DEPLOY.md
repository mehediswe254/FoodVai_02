# Deploy FoodVai to Vercel

Vercel runs the website and API. It does not host your database, so create that first.

## 1. Create the database (TiDB Cloud Starter, free, MySQL-compatible)
1. Sign up at https://tidbcloud.com and create a **Starter** instance.
2. Click **Connect**, generate a password, and note the host, port (4000), user and password.

## 2. Create the tables and your admin account (on your computer)
1. In this folder, copy `.env.example` to `.env`.
2. Set `DB_HOST`, `DB_PORT=4000`, `DB_USER` (keep the full prefix), `DB_PASSWORD`, `DB_NAME=foodvai`.
3. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters).
4. Run:

       npm install
       npm run db:setup
       npm run admin:create

## 3. Deploy
Either run this in this folder:

    npx vercel
    npx vercel --prod

or push this folder to a GitHub repository and import it at https://vercel.com/new.
If the repository contains a parent folder, set **Root Directory** to `foodvai_work`.

## 4. Add environment variables
Vercel project > Settings > Environment Variables:

| Name | Value |
|---|---|
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME | Same as your `.env` |
| JWT_SECRET | A new random string, 32+ characters |
| GEMINI_API_KEY | From https://aistudio.google.com/apikey |
| GEMINI_MODEL | gemini-3.5-flash-lite |
| APP_BASE_URL | Your Vercel address, e.g. https://foodvai.vercel.app |
| SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM | Optional, for email alerts |

Do not add the ADMIN_ values to Vercel. **Redeploy** after adding variables.

## 5. Check
Open `https://YOUR-SITE.vercel.app/api/health`. It should show `"database":"connected"`.
Then run through the TEST FLOW in README.txt.

## Note
Request limits are counted separately by each running server instance, so they are only approximate on Vercel.
