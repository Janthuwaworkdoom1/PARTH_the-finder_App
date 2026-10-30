const express = require('express');
const crypto = require('crypto');
const { createMailTransport } = require('../services/mailService');
const db = require('../config/db'); // Your SQL database connection file
const router = express.Router();
require('dotenv').config();


router.post('/forgot-password', async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';

    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "A valid email address is required." });
    }



    try {
        // 1. Check if user exists in SQL
        const { rows: users } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = users[0];

        if (!user) {
            return res.status(404).json({ message: "Email not found." });
        }

        const baseUrl = new URL(process.env.PUBLIC_BASE_URL);
        if (!['http:', 'https:'].includes(baseUrl.protocol)) throw new Error('Invalid PUBLIC_BASE_URL');

        // 2. Generate Token
        const token = crypto.randomBytes(32).toString('hex');
        const expires = Date.now() + 3600000; // 1 hour from now

        // 3. Update the User record with the token
        await db.query(
            'UPDATE users SET reset_token = $1, reset_expires = $2 WHERE email = $3',
            [token, expires, email]
        );

        // 4. Send the browser reset link
        const { transporter, from } = createMailTransport();

const resetUrl = new URL('/reset-password', baseUrl);
resetUrl.hash = new URLSearchParams({ token }).toString();

await transporter.sendMail({
    from,
    to: email,
    subject: 'Password Reset - THE PARTH FINDER',
    text: `Reset your THE PARTH FINDER password: ${resetUrl}\nThis link expires in 1 hour. If you did not request this, ignore this email.`,
    // Use a proper HTML template
    html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #333;">Password Reset Request</h2>
            <p style="color: #666;">You requested to reset your password for the THE PARTH FINDER app. Click the button below to continue:</p>

            <div style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}"
                   style="background-color: #3f51b5; color: white; padding: 15px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                   Reset Password
                </a>
            </div>

            <p style="color: #999; font-size: 12px;">If the button above doesn't work, please copy and paste this link into your mobile browser:</p>
            <p style="color: #3f51b5; font-size: 12px; word-break: break-all;">${resetUrl}</p>

            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #999; font-size: 11px;">This link will expire in 1 hour. If you did not request this, please ignore this email.</p>
        </div>
    `
});

        res.json({ success: true, message: "Email sent!" });

    } catch (error) {
        console.error('Password reset email failed:', error.code || 'RESET_EMAIL_FAILED');
        res.status(500).json({ message: "Unable to send the password reset email. Please try again later." });
    }
});

router.post('/reset-password', async (req, res) => {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) ||
        typeof password !== 'string' || password.length < 8 || password.length > 128 ||
        !/[a-zA-Z]/.test(password) || !/\d/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return res.status(400).json({ message: 'Provide a valid reset token and a password with 8–128 characters, a letter, number and special character.' });
    }
    try {
        const hash = await require('bcryptjs').hash(password, 10);
        const result = await db.query(
            'UPDATE users SET password_hash = $1, reset_token = NULL, reset_expires = NULL WHERE reset_token = $2 AND reset_expires > $3',
            [hash, token, Date.now()]
        );
        if (!result.rowCount) return res.status(400).json({ message: 'Reset link is invalid or expired.' });
        res.json({ success: true, message: 'Password reset successfully.' });
    } catch (error) {
        console.error('Password reset failed:', error.message);
        res.status(500).json({ message: 'Password reset failed.' });
    }
});

module.exports = router;
