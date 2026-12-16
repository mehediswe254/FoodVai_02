
const router = require("express").Router();
const pool = require("../db");
const { authenticateToken, allowRoles } = require("../middleware/auth");

const notify = async (userId, title, message, link = null) => {
    if (userId)
        await pool.execute(
            "INSERT INTO notifications(user_id,title,message,link) VALUES(?,?,?,?)",
            [userId, title, message, link]
        );
};

router.get("/", async (req, res, next) => {
    try {
        const [rows] = await pool.execute(`
            SELECT
                d.id,
                d.food_name AS foodName,
                d.category,
                d.quantity,
                d.prepared_at AS preparedAt,
                d.deadline,
                d.pickup_address AS pickupAddress,
                d.latitude,
                d.longitude,
                d.safety_notes AS safetyNotes,
                d.status,
                u.name AS donorName
            FROM donations d
            JOIN users u ON u.id = d.donor_id
            WHERE d.status = 'approved'
                AND d.deadline > NOW()
            ORDER BY d.created_at DESC
        `);

        res.json(rows);

    } catch (e) {
        next(e);
    }
});

router.post(
    "/",
    authenticateToken,
    allowRoles("food_provider"),
    async (req, res, next) => {
        try {
            const {
                foodName,
                category,
                quantity,
                preparedAt,
                deadline,
                contactNumber,
                pickupAddress,
                safetyNotes,
                latitude,
                longitude
            } = req.body;

            if (
                !foodName ||
                !category ||
                !quantity ||
                !preparedAt ||
                !deadline ||
                !contactNumber ||
                !pickupAddress
            )
                return res.status(400).json({
                    message: "Complete all required donation fields."
                });

            if (
                new Date(deadline) <= new Date() ||
                new Date(preparedAt) > new Date()
            )
                return res.status(400).json({
                    message: "Check preparation time and future collection deadline."
                });

            const dt = v =>
                String(v).replace("T", " ").length === 16
                    ? String(v).replace("T", " ") + ":00"
                    : String(v).replace("T", " ");

            const [r] = await pool.execute(
                `INSERT INTO donations(
                    donor_id,
                    food_name,
                    category,
                    quantity,
                    prepared_at,
                    deadline,
                    contact_number,
                    pickup_address,
                    latitude,
                    longitude,
                    safety_notes
                ) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
                [
                    req.user.id,
                    foodName,
                    category,
                    quantity,
                    dt(preparedAt),
                    dt(deadline),
                    contactNumber,
                    pickupAddress,
                    latitude || null,
                    longitude || null,
                    safetyNotes || null
                ]
            );

            res.status(201).json({
                message: "Donation submitted for safety review.",
                donationId: r.insertId
            });

        } catch (e) {
            next(e);
        }
    }
);

router.post(
    "/:id/request",
    authenticateToken,
    allowRoles("ngo"),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            const { requestedQuantity, message } = req.body;

            const [d] = await pool.execute(
                "SELECT id,donor_id,status,deadline FROM donations WHERE id=?",
                [id]
            );

            if (
                !d.length ||
                d[0].status !== "approved" ||
                new Date(d[0].deadline) <= new Date()
            )
                return res.status(404).json({
                    message: "This donation is no longer available."
                });

            const [r] = await pool.execute(
                "INSERT INTO food_requests(donation_id,ngo_id,requested_quantity,message) VALUES(?,?,?,?)",
                [
                    id,
                    req.user.id,
                    requestedQuantity || "Full quantity",
                    message || null
                ]
            );

            await notify(
                d[0].donor_id,
                "New food request",
                `${req.user.name} requested your donation #${id}.`,
                "food-donation.html"
            );

            res.status(201).json({
                message: "Food request sent to the donor.",
                requestId: r.insertId
            });

        } catch (e) {
            if (e.code === "ER_DUP_ENTRY")
                return res.status(409).json({
                    message: "Your NGO has already requested this donation."
                });

            next(e);
        }
    }
);

router.patch(
    "/:id/complete",
    authenticateToken,
    allowRoles("food_provider"),
    async (req, res, next) => {
        try {
            const count = Math.max(
                0,
                Math.min(100000, Number(req.body.beneficiaryCount) || 0)
            );

            const [r] = await pool.execute(
                "UPDATE donations SET status='completed',beneficiary_count=? WHERE id=? AND donor_id=? AND status='delivered'",
                [count, req.params.id, req.user.id]
            );

            if (!r.affectedRows)
                return res.status(409).json({
                    message: "This donation must be marked delivered before final confirmation."
                });

            await pool.execute(
                "INSERT INTO reward_events(user_id,points,reason,reference_type,reference_id) VALUES(?,20,'Confirmed a completed food donation','donation',?)",
                [req.user.id, req.params.id]
            );

            res.json({
                message: "Donation impact confirmed. Thank you for sharing food."
            });

        } catch (e) {
            next(e);
        }
    }
);

router.get("/mine", authenticateToken, async (req, res, next) => {
    try {
        let sql = "SELECT d.*,u.name donor_name FROM donations d JOIN users u ON u.id=d.donor_id WHERE d.donor_id=? ORDER BY d.created_at DESC";
        let args = [req.user.id];

        if (req.user.role === "ngo") {
            sql = `SELECT
                d.*,
                u.name donor_name,
                fr.id request_id,
                fr.status request_status
            FROM food_requests fr
            JOIN donations d ON d.id=fr.donation_id
            JOIN users u ON u.id=d.donor_id
            WHERE fr.ngo_id=?
            ORDER BY fr.created_at DESC`;
        } else if (req.user.role === "admin") {
            sql = "SELECT d.*,u.name donor_name FROM donations d JOIN users u ON u.id=d.donor_id ORDER BY d.created_at DESC";
            args = [];
        }

        const [rows] = await pool.execute(sql, args);

        res.json(rows);

    } catch (e) {
        next(e);
    }
});

module.exports = router;
