const express = require('express');
const router = express.Router();
const multer = require('multer');
const { uploadProfileImage, deleteProfileImage } = require('../services/imageService');
const db = require('../config/db');
const authMiddleware = require('../middleware/auth.middleware');
const bcrypt = require('bcrypt');

// Apply authentication middleware to all routes in this router
router.use(authMiddleware);
console.log("User Routes Loaded");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
        if (!allowed.includes(file.mimetype)) {
            const error = new Error('Choose a JPEG, PNG, WebP or HEIC image.');
            error.status = 400;
            return cb(error);
        }
        cb(null, true);
    },
});

        //Password validation function
      const isValidPassword = (password) => {
        if(typeof password !== 'string') {
            return false;
        }
        const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).+$/;
        return passwordRegex.test(password) && password.length >= 8 && password.length <= 128;
    };




router.put('/update-profile', upload.single('profile_image'), async (req, res) => {
    const userId = req.user.user_id;
    const { name, phone } = req.body;
    if (typeof name !== 'string' || !name.trim() || name.length > 255 ||
        (phone != null && (typeof phone !== 'string' || phone.length > 30))) {
        return res.status(400).json({ success: false, message: 'Provide a valid name and phone number.' });
    }
    let uploaded;
    try {
        const { rows } = await db.query('SELECT profile_image_public_id FROM users WHERE user_id = $1', [userId]);
        if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
        if (req.file) {
            uploaded = await uploadProfileImage(req.file.buffer);
            await db.query(
                'UPDATE users SET name = $1, phone_number = $2, profile_image = $3, profile_image_public_id = $4, updated_at = NOW() WHERE user_id = $5',
                [name.trim(), phone || null, uploaded.secure_url, uploaded.public_id, userId]
            );
        } else {
            await db.query('UPDATE users SET name = $1, phone_number = $2, updated_at = NOW() WHERE user_id = $3', [name.trim(), phone || null, userId]);
        }
        // Delete the previous asset only after its replacement is saved.
        if (uploaded && rows[0].profile_image_public_id) {
            deleteProfileImage(rows[0].profile_image_public_id).catch(error => console.error('Old image cleanup failed:', error.message));
        }
        res.json({ success: true, message: 'Profile updated successfully.' });
    } catch (error) {
        if (uploaded) await deleteProfileImage(uploaded.public_id).catch(() => {});
        console.error('Profile update failed:', error.message);
        res.status(500).json({ success: false, message: 'Could not update profile. Check the backend image service configuration.' });
    }
});

// GET USER PROFILE ROUTE
router.get('/profile', async (req, res) => {
     const userId = req.user.user_id; // From token

    try {
        const { rows } = await db.query(
            "SELECT name, email, phone_number, profile_image FROM users WHERE user_id = $1",
            [userId]
        );

        if (rows.length > 0) {
            res.json({ success: true, user: rows[0] });
        } else {
            res.status(404).json({ success: false, message: "User not found" });
        }
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});
// CHANGE PASSWORD ROUTE




router.put('/change-password', async (req, res) => {
    const userId = req.user.user_id;
    const { oldPassword, newPassword } = req.body;


    if (typeof oldPassword !== "string" || !oldPassword) {
        return res.status(400).json({ success: false, message: "Current password is required." });
    }

    // Validate new password
    if (!isValidPassword(newPassword)) {
        return res.status(400).json({ success: false, message: "New password must be between 8 and 128 characters." });
    }

    try {
        // 1. Get the current hashed password from PostgreSQL
        const { rows: users } = await db.query("SELECT password_hash FROM users WHERE user_id = $1", [userId]);
        if (users.length === 0) return res.status(404).json({ success: false, message: "User not found" });

        const user = users[0];

        // 2. Verify the old password
        const isMatch = await bcrypt.compare(oldPassword, user.password_hash);
        if (!isMatch) {
            return res.json({ success: false, message: "Current password is incorrect" });
        }

        // 3. Hash the NEW password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // 4. Update the database
        await db.query("UPDATE users SET password_hash = $1, updated_at = $2 WHERE user_id = $3", [hashedPassword, new Date(), userId]);

        res.json({ success: true, message: "Password updated successfully" });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});


router.put('/settings/notifications', async (req, res) => {
    const { key, value } = req.body;
    const userId = req.user.user_id;
    console.log("Updating notification setting:", key, value);
    // Whitelist keys to prevent SQL injection
    const allowedKeys = ['overspeed_alerts', 'geofence_alerts', 'low_battery_alerts', 'power_cut_alerts', 'sos_alerts', 'vibration_alerts'];
    if (!allowedKeys.includes(key)) return res.status(400).json({ success: false });

    if (![0, 1, false, true].includes(value)) return res.status(400).json({ success: false, message: "Setting value must be a boolean or 0/1." });

    try {
        const query = `
            INSERT INTO user_settings (user_id, ${key})
            VALUES ($1, $2)
            ON CONFLICT (user_id) DO UPDATE SET ${key} = EXCLUDED.${key}
        `;
        await db.query(query, [userId, Boolean(value)]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});


router.get('/settings/notifications', async (req, res) => {
    const userId = req.user.user_id;

    try {
        const { rows } = await db.query(
            "SELECT overspeed_alerts, geofence_alerts, low_battery_alerts, power_cut_alerts, sos_alerts, vibration_alerts FROM user_settings WHERE user_id = $1",
            [userId]
        );

        if (rows.length > 0) {
            res.json({ success: true, settings: rows[0] });
        } else {
            res.json({ success: true, settings: { overspeed_alerts: true, geofence_alerts: true, low_battery_alerts: true, power_cut_alerts: true, sos_alerts: true, vibration_alerts: true } });
        }
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
