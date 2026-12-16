const router = require("express").Router();
const pool = require("../db");

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM donations WHERE status IN ('approved','reserved','pickup_assigned','on_the_way','delivered','completed')) AS totalDonations,
        (SELECT COALESCE(SUM(beneficiary_count), 0) FROM donations WHERE status = 'completed') AS peopleHelped,
        (SELECT COUNT(*) FROM users WHERE role = 'ngo' AND is_active = 1) AS ngoPartners,
        (SELECT COUNT(*) FROM users WHERE role = 'volunteer' AND is_active = 1) AS volunteers
    `);
    res.set("Cache-Control", "no-store");
    res.json(rows[0]);
  } catch (error) { next(error); }
});

module.exports = router;
