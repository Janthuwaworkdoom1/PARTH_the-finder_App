const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/auth.middleware');


router.use(authMiddleware);
console.log("Expo Token Routes Loaded");


router.post('/save-token', async (req, res) => {
  const { expoPushToken } = req.body;
  if (typeof expoPushToken !== 'string' || !/^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/.test(expoPushToken)) {
    return res.status(400).json({ message: 'A valid Expo push token is required.' });
  }

  try {
    await db.query(
      `UPDATE users SET expo_push_token = CASE WHEN user_id = $2 THEN $1 ELSE NULL END WHERE user_id = $2 OR expo_push_token = $1`,
      [expoPushToken, req.user.user_id]
    );

    res.send({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


router.delete('/push-token', async (req, res) => {
  const { expoPushToken } = req.body || {};
  if (typeof expoPushToken !== 'string') return res.status(400).json({ message: 'Device token is required.' });
  try {
    await db.query('UPDATE users SET expo_push_token=NULL WHERE user_id=$1 AND expo_push_token=$2', [req.user.user_id, expoPushToken]);
    res.json({ success: true });
  } catch (error) {
    console.error('Could not remove push token:', error.message);
    res.status(500).json({ message: 'Could not remove device token.' });
  }
});

module.exports = router;
