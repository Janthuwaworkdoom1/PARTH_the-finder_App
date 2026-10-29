// routes/alerts.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/auth.middleware');
const { processAlert } = require('../services/alertProcessor');
const recentTests = new Map();

router.use(authMiddleware);
console.log("Vehicle Alerts Loaded.");


router.get('/alerts', async (req, res) => {
    try {
        const userId = req.user.user_id;

        // SQL query to join alerts with vehicles to ensure data privacy
        const sql = `
            SELECT a.*, v.license_plate
            FROM alerts a
            JOIN vehicles v ON a.vehicle_id = v.vehicle_id
            WHERE v.user_id = $1 AND a.is_read = FALSE
            ORDER BY a.created_at DESC`;

        // 🚀 Using await with PostgreSQL
        const { rows: results } = await db.query(sql, [userId]);

        // Return the array of results to the mobile app
        res.status(200).json({
            success: true,
            alerts: results
        });

    } catch (error) {
        console.error("❌ Database Error fetching alerts:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error while fetching alerts."
        });
    }

});


router.post('/alerts/test', async (req, res) => {
    const userId = req.user.user_id;
    const vehicleId = req.body?.vehicleId;
    if (vehicleId != null && !/^\d+$/.test(String(vehicleId))) {
        return res.status(400).json({ message: 'Choose a valid registered vehicle.' });
    }
    const now = Date.now();
    for (const [key, expiry] of recentTests) if (expiry <= now) recentTests.delete(key);
    if (recentTests.has(userId)) return res.status(429).json({ message: 'Wait 30 seconds before sending another test notification.' });
    try {
        const { rows } = await db.query(
            'SELECT vehicle_id FROM vehicles WHERE user_id=$1 AND is_deleted=FALSE AND is_active=TRUE' +
            (vehicleId != null ? ' AND vehicle_id=$2' : '') + ' ORDER BY vehicle_id LIMIT 1',
            vehicleId != null ? [userId, vehicleId] : [userId]);
        if (!rows.length) return res.status(404).json({ message: 'Register an active vehicle before testing notifications.' });
        recentTests.set(userId, now + 30000);
        const result = await processAlert(userId, rows[0].vehicle_id, 'TEST', null, null);
        res.json({ success: true, ...result });
    } catch (error) {
        recentTests.delete(userId);
        console.error('Test alert failed:', error.message);
        res.status(500).json({ message: 'Could not send the test alert. Please try again.' });
    }
});

router.put('/alerts/:id', async (req, res) => {
    try {
        const userId = req.user.user_id;
        const alertId = req.params.id;
        // SQL query to update alert as read, ensuring it belongs to the user's vehicle
        const sql = `
            UPDATE alerts a
            SET is_read = TRUE
            FROM vehicles v
            WHERE a.vehicle_id = v.vehicle_id AND a.alert_id = $1 AND v.user_id = $2`;

        // 🚀 Using await with PostgreSQL
        const { rows: results } = await db.query(sql, [alertId, userId]);

        // Return success message to the mobile app
        res.status(200).json({
            success: true,
            message: "Alert marked as read successfully."
        });

    } catch (error) {
        console.error("❌ Database Error marking alert as read:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error while marking alert as read."
        });
    }
})

module.exports = router;
