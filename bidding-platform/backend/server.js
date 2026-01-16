const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const socketIo = require('socket.io');
const cors = require('cors');
const connectDB = require('./config/db');

// Crash handling
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION! 💥');
    console.error(err);
});

process.on('unhandledRejection', (err) => {
    console.error('UNHANDLED REJECTION! 💥');
    console.error(err);
});

process.on('exit', (code) => {
    console.log(`Process exiting with code: ${code}`);
});

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });
global.io = io; // Make io globally available for controllers

// Connect to Database
mongoose.set('debug', true);
mongoose.connection.on('disconnected', () => {
    console.log('Testing: Mongoose disconnected');
});
mongoose.connection.on('error', (err) => {
    console.error('Testing: Mongoose connection error:', err);
});

connectDB();

// Force Event Loop to stay alive
// setInterval(() => {
//     // console.log('Server Heartbeat...');
// }, 30000);

// Middleware
app.use(cors());
app.use(express.json());

// Serve Frontend Static Files
app.use(express.static(path.join(__dirname, '../frontend')));

// Page Routes (Professional Design)
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/home-new.html')));
app.get('/home', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/home-new.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/login-new.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/register-new.html')));
app.get('/forgot-password', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/forgot-password.html')));
app.get('/buyer-dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/buyer-dashboard.html')));
app.get('/seller-dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/seller-dashboard.html')));
app.get('/admin-dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/admin-dashboard-new.html')));
app.get('/admin-dashboard-old', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/admin-dashboard.html')));
app.get('/admin-secure', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/admin-secure.html')));
app.get('/system-stats', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/system-stats.html')));
app.get('/categories', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/categories.html')));
app.get('/search', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/search-results.html')));
app.get('/auction', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/live-auction-monitor.html')));
app.get('/product', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/product-new.html')));
app.get('/sell-quick', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/sell-quick.html')));
app.get('/how-it-works', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/how-it-works.html')));
app.get('/pricing', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/pricing.html')));
app.get('/blog', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/blog.html')));
app.get('/help', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/help-center.html')));
app.get('/contact', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/contact.html')));
app.get('/faqs', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/faqs.html')));
app.get('/report-issue', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/report-issue.html')));
app.get('/terms', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/terms.html')));
app.get('/privacy', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/privacy.html')));
app.get('/cookies', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/cookies.html')));
app.get('/disclaimer', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/disclaimer.html')));
app.get('/checkout', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/checkout-new.html')));
app.get('/checkout-success', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/checkout-success.html')));
app.get('/post-delivery', (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages/post-delivery.html')));

// Routes Structure
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/products', require('./routes/product.routes'));
app.use('/api/auctions', require('./routes/auction.routes'));
app.use('/api/bids', require('./routes/bid.routes'));
app.use('/api/checkout', require('./routes/checkout.routes'));
app.use('/api/orders', require('./routes/order.routes'));
app.use('/api/ratings', require('./routes/rating.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/status', require('./routes/status.routes'));
app.use('/api/reputation', require('./routes/reputation.routes'));
app.use('/api/features', require('./routes/features.routes')); // Trust & Safety + Auction Features + Business Features
app.use('/api/extended', require('./routes/extended.routes')); // Escrow, Strikes, Intelligence, Notifications

// Socket Initialization
require('./sockets/index')(io); 
require('./sockets/auction.socket')(io);
require('./sockets/chat.socket')(io);

const PORT = process.env.PORT || 5000;
const httpServer = server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
httpServer.keepAliveTimeout = 61 * 1000;
httpServer.headersTimeout = 65 * 1000;

// 404 Fallback
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, '../frontend/pages/404.html'));
});