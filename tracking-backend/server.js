const express = require('express');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const http = require('http');
const db = require('./config/db');
const path = require('path');
require('dotenv').config();

const { startTrackerServer } = require('./tcp/tracker.tcp');
const { initializeSocketServer } = require('./socket.manager');

// Routes
const authRoutes = require('./routes/auth.routes');
const vehicleRoutes = require('./routes/vehicle.routes');
const registerdVehicles = require('./routes/vehicle.registerd.Routes');
const alertsRoutes = require('./routes/alerts.routes');
const usersRoutes = require('./routes/user.routes');
const expoTokenRoutes = require('./routes/expo_token.routes');
const frogortPasswordRoutes = require('./routes/user.frogotpassword.routes');


const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 8080;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Browser password recovery page and its script.
app.get(['/reset-password', '/reset-password.js'], (req, res) => {
    res.set({
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    });
    res.sendFile(path.join(__dirname, 'public', req.path.endsWith('.js') ? 'reset-password.js' : 'reset-password.html'));
});
// API Routes

//PUBLIC TOKEN NOT REQUIRED
app.use('/api/auth', frogortPasswordRoutes); //http://172.20.10.3:5000/api/auth/forgot-password
//PROTECTED TOKEN REQUIRED
app.use('/api/auth', authRoutes);      // http://172.20.10.3:5000/api/auth/login  //http://172.20.10.3:5000/api/auth/register
app.use('/api/vehicles', vehicleRoutes);  //http://172.20.10.3:5000/api/vehicles/register      http://172.20.10.3:5000/api/vehicles/id
app.use('/api/v1',registerdVehicles);     //http://172.20.10.3:5000/api/v1/vehicles
app.use('/api/v1',alertsRoutes);  //http://172.20.10.3:5000/api/v1/alerts
app.use('/api/users', usersRoutes);  //http://172.20.10.3:5000/api/users/update-profile   //http://172.20.10.3:5000/api/users/profile  //http://172.20.10.30:5000/api/users/change-password  //http://172.20.10.30:5000/api/users/settings/notification
app.use('/api/users', expoTokenRoutes); //http://172.20.10.3:5000/api/users/save-token




// Test route
app.get('/', (req, res) => {
    res.json({ message: 'Tracking Backend is online.' });
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : (error.status || 500);
    res.status(status).json({ success: false, message: status === 413 ? 'Image must be 8 MB or smaller.' : status < 500 ? error.message : 'Server error.' });
});

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    console.error('Set DATABASE_URL and JWT_SECRET in tracking-backend/.env before starting.');
    process.exit(1);
}

// Connect DB then start server
db.connect()
    .then((connection) => {
        connection.release();
        console.log('✅ Supabase PostgreSQL connected successfully.');

        server.listen(PORT, '0.0.0.0', () => {
            console.log(`🚀 Server running on port ${PORT}`);

            // Start socket.io and TCP server
            initializeSocketServer(server);
            startTrackerServer();
        });
    })
    .catch(err => {
        console.error('❌ Database connection failed:', err);
        process.exit(1);
    });
