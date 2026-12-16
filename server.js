
require("dotenv").config();

// Vercel runs in UTC. Form times are Bangladesh local time, so read them that way.
process.env.TZ = "Asia/Dhaka";

const express = require("express");
const path = require("path");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const pool = require("./backend/db");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Vercel sits in front of the app; needed so rate limits apply per visitor.
app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
    "/api",
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 300
    })
);

// Used locally. On Vercel, files in public/ are served by the CDN.
const PUBLIC_DIR = path.join(__dirname, "public");
app.use(express.static(PUBLIC_DIR));

app.use("/api/auth", require("./backend/routes/auth"));
app.use("/api/donations", require("./backend/routes/donations"));
app.use("/api/impact", require("./backend/routes/impact"));
app.use("/api", require("./backend/routes/platform"));

app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ status: "ok", database: "connected" });
    } catch {
        res.status(503).json({
            status: "error",
            database: "disconnected"
        });
    }
});

app.get("/", (req, res) =>
    res.sendFile(path.join(PUBLIC_DIR, "index.html"))
);

app.use((req, res) =>
    res.status(404).json({ message: "Route not found" })
);

app.use((err, req, res, next) => {
    console.error(err);

    if (err.code === "ER_NO_SUCH_TABLE")
        return res.status(503).json({
            message: "Database schema is outdated. Import the latest database/foodvai.sql."
        });

    res.status(500).json({
        message: "Something went wrong on the server."
    });
});

if (require.main === module) {
    app.listen(PORT, () =>
        console.log(`FoodVai running at http://localhost:${PORT}`)
    );
}

module.exports = app;
