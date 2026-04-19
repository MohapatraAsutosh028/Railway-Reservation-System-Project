const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

router.use(authMiddleware, adminMiddleware);

// Dashboard stats
router.get('/stats', (req, res) => {
  try {
    const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'user'").get();
    const totalTrains = db.prepare("SELECT COUNT(*) as count FROM trains WHERE status = 'active'").get();
    const totalBookings = db.prepare("SELECT COUNT(*) as count FROM bookings").get();
    const confirmedBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'confirmed'").get();
    const cancelledBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'cancelled'").get();
    const totalRevenue = db.prepare("SELECT SUM(total_fare) as total FROM bookings WHERE status = 'confirmed'").get();
    const todayBookings = db.prepare(
      "SELECT COUNT(*) as count FROM bookings WHERE DATE(booked_at) = DATE('now')"
    ).get();
    const recentBookings = db.prepare(`
      SELECT b.*, t.train_name, t.train_number, u.name as user_name, u.email
      FROM bookings b
      JOIN trains t ON b.train_id = t.id
      JOIN users u ON b.user_id = u.id
      ORDER BY b.booked_at DESC LIMIT 10
    `).all();

    res.json({
      success: true,
      stats: {
        total_users: totalUsers.count,
        total_trains: totalTrains.count,
        total_bookings: totalBookings.count,
        confirmed_bookings: confirmedBookings.count,
        cancelled_bookings: cancelledBookings.count,
        total_revenue: totalRevenue.total || 0,
        today_bookings: todayBookings.count,
      },
      recent_bookings: recentBookings
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// All users
router.get('/users', (req, res) => {
  try {
    const users = db.prepare('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC').all();
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// All bookings
router.get('/bookings', (req, res) => {
  try {
    const { status, date } = req.query;
    let query = `
      SELECT b.*, t.train_name, t.train_number, t.source, t.destination, u.name as user_name
      FROM bookings b
      JOIN trains t ON b.train_id = t.id
      JOIN users u ON b.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ' AND b.status = ?'; params.push(status); }
    if (date) { query += ' AND b.journey_date = ?'; params.push(date); }
    query += ' ORDER BY b.booked_at DESC';

    const bookings = db.prepare(query).all(...params);
    res.json({ success: true, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Revenue report by month
router.get('/revenue', (req, res) => {
  try {
    const revenue = db.prepare(`
      SELECT strftime('%Y-%m', booked_at) as month,
             COUNT(*) as bookings,
             SUM(total_fare) as revenue
      FROM bookings WHERE status = 'confirmed'
      GROUP BY month ORDER BY month DESC LIMIT 12
    `).all();
    res.json({ success: true, revenue });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete user
router.delete('/users/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM users WHERE id = ? AND role != ?').run(req.params.id, 'admin');
    res.json({ success: true, message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
