const pool = require("../db");
const nodemailer = require("nodemailer");

const normalize = value => String(value || "").toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const areaMatches = (serviceArea, pickupAddress) => {
  const area = normalize(serviceArea);
  const address = normalize(pickupAddress);
  if (!area || !address) return false;
  const broadTerms = new Set(["dhaka", "bangladesh", "division", "district", "upazila", "city"]);
  return address.includes(area) || area.split(" ").filter(x => x.length > 2 && !broadTerms.has(x)).some(token => address.includes(token));
};
const distanceKm = (lat1, lon1, lat2, lon2) => {
  const rad = n => Number(n) * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE || "false") === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}

async function dispatchNearbyDonation(donationId) {
  const [[donation]] = await pool.execute(
    `SELECT d.id,d.food_name,d.category,d.quantity,d.deadline,d.pickup_address,d.latitude,d.longitude,d.safety_notes,u.name donor_name
     FROM donations d JOIN users u ON u.id=d.donor_id WHERE d.id=? AND d.status='approved'`, [donationId]
  );
  if (!donation) return { matched: 0, emailsSent: 0 };

  const [members] = await pool.execute(
    `SELECT id,name,email,role,service_area,latitude,longitude,notification_radius_km,notifications_enabled
     FROM users WHERE role IN ('ngo','volunteer') AND is_active=1 AND is_verified=1 AND notifications_enabled=1`
  );
  const matches = members.filter(member => {
    const byArea = areaMatches(member.service_area, donation.pickup_address);
    const hasGps = donation.latitude !== null && donation.longitude !== null && member.latitude !== null && member.longitude !== null;
    const byDistance = hasGps && distanceKm(donation.latitude, donation.longitude, member.latitude, member.longitude) <= Number(member.notification_radius_km || 10);
    return byArea || byDistance;
  });

  const mailer = getTransporter();
  let emailsSent = 0;
  for (const member of matches) {
    const [insert] = await pool.execute(
      `INSERT IGNORE INTO notification_dispatches(donation_id,user_id) VALUES(?,?)`, [donation.id, member.id]
    );
    if (!insert.affectedRows) continue;

    const title = "New food donation available near your area";
    const message = `${donation.food_name} (${donation.quantity}) is available near ${donation.pickup_address}. Pickup deadline: ${donation.deadline}.`;
    const link = `food-details.html?id=${donation.id}`;
    await pool.execute("INSERT INTO notifications(user_id,title,message,link) VALUES(?,?,?,?)", [member.id, title, message, link]);

    if (mailer && member.email) {
      const baseUrl = String(process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
      const donationUrl = `${baseUrl}/food-details.html?id=${donation.id}`;
      try {
        await mailer.sendMail({
          from: process.env.MAIL_FROM || `FoodVai <${process.env.SMTP_USER}>`,
          to: member.email,
          subject: `FoodVai Alert: ${donation.food_name} available near you`,
          text: `Hello ${member.name},\n\nA new food donation is available in your registered service area.\nFood: ${donation.food_name}\nQuantity: ${donation.quantity}\nLocation: ${donation.pickup_address}\nPickup deadline: ${donation.deadline}\nDonor: ${donation.donor_name}\n\nView details: ${donationUrl}\n\nShare Food. Care People.\nFoodVai`,
          html: `<!doctype html><html><body style="margin:0;background:#f4f7fb;font-family:Arial,sans-serif;color:#172033;padding:24px"><div style="max-width:600px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e5eaf2"><div style="background:#174fc5;color:#fff;padding:22px 26px"><h1 style="margin:0;font-size:24px">Food<span style="color:#ffd36b">Vai</span></h1><p style="margin:7px 0 0">SHARE FOOD. CARE PEOPLE.</p></div><div style="padding:26px"><p>Hello ${escapeHtml(member.name)},</p><h2 style="color:#174fc5">New food donation near your area!</h2><p>A verified FoodVai donor has posted a donation matching your registered service area or distance preference.</p><div style="background:#f5f8ff;border-radius:12px;padding:18px"><p><b>Food:</b> ${escapeHtml(donation.food_name)}</p><p><b>Quantity:</b> ${escapeHtml(donation.quantity)}</p><p><b>Location:</b> ${escapeHtml(donation.pickup_address)}</p><p><b>Pickup deadline:</b> ${escapeHtml(donation.deadline)}</p><p><b>Donor:</b> ${escapeHtml(donation.donor_name)}</p>${donation.safety_notes ? `<p><b>Food handling notes:</b> ${escapeHtml(donation.safety_notes)}</p>` : ""}</div><p style="margin:26px 0"><a href="${escapeHtml(donationUrl)}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:13px 22px;border-radius:9px;font-weight:bold">View Donation on FoodVai</a></p><p style="color:#687386;font-size:13px">Please review the food details and deadline before requesting pickup. FoodVai does not transport food directly.</p></div><div style="padding:16px 26px;background:#f8fafc;color:#687386;font-size:12px">You received this alert because your FoodVai account has nearby donation notifications enabled.</div></div></body></html>`
        });
        emailsSent++;
        await pool.execute("UPDATE notification_dispatches SET email_status='sent',email_sent_at=NOW() WHERE donation_id=? AND user_id=?", [donation.id, member.id]);
      } catch (error) {
        console.error(`FoodVai email failed for user ${member.id}:`, error.message);
        await pool.execute("UPDATE notification_dispatches SET email_status='failed' WHERE donation_id=? AND user_id=?", [donation.id, member.id]);
      }
    } else {
      await pool.execute("UPDATE notification_dispatches SET email_status='not_configured' WHERE donation_id=? AND user_id=?", [donation.id, member.id]);
    }
  }
  return { matched: matches.length, emailsSent };
}

module.exports = { dispatchNearbyDonation };
