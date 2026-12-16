
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const roles = ["food_provider", "ngo", "volunteer"];

router.post("/register", async (req, res, next) => {
    try {
        const {
            name,
            email,
            phone,
            role,
            password,
            organizationName,
            serviceArea,
            latitude,
            longitude,
            notificationRadiusKm,
            notificationsEnabled
        } = req.body;

        if (!name || !email || !phone || !role || !password)
            return res.status(400).json({
                message: "Please fill in all required fields."
            });

        if (!roles.includes(role))
            return res.status(400).json({
                message: "Select a valid account role."
            });

        if (["ngo", "volunteer"].includes(role) && !String(serviceArea || "").trim())
            return res.status(400).json({
                message: "NGO and Volunteer accounts must add a service area for nearby alerts."
            });

        if (String(password).length < 8)
            return res.status(400).json({
                message: "Password must be at least 8 characters."
            });

        const hash = await bcrypt.hash(password, 12);

        const [r] = await pool.execute(
            "INSERT INTO users(name,email,phone,role,organization_name,service_area,latitude,longitude,notification_radius_km,notifications_enabled,password_hash) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
            [
                String(name).trim(),
                String(email).trim().toLowerCase(),
                String(phone).trim(),
                role,
                String(organizationName || "").trim() || null,
                String(serviceArea || "").trim() || null,
                latitude !== undefined && latitude !== "" ? Number(latitude) : null,
                longitude !== undefined && longitude !== "" ? Number(longitude) : null,
                Math.max(1, Math.min(100, Number(notificationRadiusKm) || 10)),
                notificationsEnabled === false || notificationsEnabled === "false" ? 0 : 1,
                hash
            ]
        );

        res.status(201).json({
            message: "Account created. Please login.",
            userId: r.insertId
        });

    } catch (e) {
        if (e.code === "ER_DUP_ENTRY")
            return res.status(409).json({
                message: "This email is already registered."
            });

        next(e);
    }
});

router.post("/login", async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password)
            return res.status(400).json({
                message: "Email and password are required."
            });

        const [rows] = await pool.execute(
            "SELECT id,name,email,role,organization_name,is_verified,password_hash FROM users WHERE email=? AND is_active=1",
            [String(email).trim().toLowerCase()]
        );

        if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash)))
            return res.status(401).json({
                message: "Invalid email or password."
            });

        const u = rows[0];

        const token = jwt.sign(
            {
                id: u.id,
                name: u.name,
                email: u.email,
                role: u.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful.",
            token,
            user: {
                id: u.id,
                name: u.name,
                email: u.email,
                role: u.role,
                organizationName: u.organization_name,
                isVerified: !!u.is_verified
            }
        });

    } catch (e) {
        next(e);
    }
});

router.get(
    "/me",
    require("../middleware/auth").authenticateToken,
    async (req, res, next) => {
        try {
            const [r] = await pool.execute(
                "SELECT id,name,email,phone,role,organization_name,is_verified,service_area,latitude,longitude,notification_radius_km,notifications_enabled,created_at FROM users WHERE id=?",
                [req.user.id]
            );

            res.json(r[0] || null);

        } catch (e) {
            next(e);
        }
    }
);

router.patch(
    "/nearby-settings",
    require("../middleware/auth").authenticateToken,
    require("../middleware/auth").allowRoles("ngo", "volunteer"),
    async (req, res, next) => {
        try {
            const {
                serviceArea,
                latitude,
                longitude,
                notificationRadiusKm,
                notificationsEnabled
            } = req.body;

            if (!String(serviceArea || "").trim())
                return res.status(400).json({
                    message: "Enter your service area."
                });

            const radius = Math.max(
                1,
                Math.min(100, Number(notificationRadiusKm) || 10)
            );

            await pool.execute(
                "UPDATE users SET service_area=?,latitude=?,longitude=?,notification_radius_km=?,notifications_enabled=? WHERE id=?",
                [
                    String(serviceArea).trim(),
                    latitude !== undefined && latitude !== "" ? Number(latitude) : null,
                    longitude !== undefined && longitude !== "" ? Number(longitude) : null,
                    radius,
                    notificationsEnabled ? 1 : 0,
                    req.user.id
                ]
            );

            res.json({
                message: "Nearby alert settings updated."
            });

        } catch (e) {
            next(e);
        }
    }
);

module.exports = router;
