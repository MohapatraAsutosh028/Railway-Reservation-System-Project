const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

// Generate PNR
function generatePNR() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let pnr = '';
  for (let i = 0; i < 10; i++) pnr += chars[Math.floor(Math.random() * chars.length)];
  return pnr;
}

// Generate seat number
function generateSeat(classType, index) {
  const prefix = { 'Sleeper': 'SL', 'AC 3-Tier': '3A', 'AC 2-Tier': '2A', 'AC 1st Class': '1A' };
  const coachNum = Math.ceil(index / 72);
  const seatNum = ((index - 1) % 72) + 1;
  return `${prefix[classType] || 'SL'}-${coachNum}/${seatNum}`;
}

// Book ticket
router.post('/', authMiddleware, (req, res) => {
  try {
    const { train_id, journey_date, class_type, passengers } = req.body;

    if (!train_id || !journey_date || !class_type || !passengers || passengers.length === 0) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const train = db.prepare('SELECT * FROM trains WHERE id = ?').get(train_id);
    if (!train) return res.status(404).json({ success: false, message: 'Train not found.' });
    if (train.available_seats < passengers.length) {
      return res.status(400).json({ success: false, message: 'Not enough seats available.' });
    }

    // Calculate fare
    const fareMap = {
      'Sleeper': train.fare_sleeper,
      'AC 3-Tier': train.fare_ac3,
      'AC 2-Tier': train.fare_ac2,
      'AC 1st Class': train.fare_ac1
    };
    const farePerPerson = fareMap[class_type] || train.fare_sleeper;
    const totalFare = farePerPerson * passengers.length;

    // Check past date
    const today = new Date();
    today.setHours(0,0,0,0);
    if (new Date(journey_date) < today) {
      return res.status(400).json({ success: false, message: 'Cannot book for past dates.' });
    }

    // Transaction
    const bookTicket = db.transaction(() => {
      let pnr = generatePNR();
      // Ensure unique PNR
      while (db.prepare('SELECT id FROM bookings WHERE pnr = ?').get(pnr)) {
        pnr = generatePNR();
      }

      const booking = db.prepare(`
        INSERT INTO bookings (pnr, user_id, train_id, journey_date, class_type, total_passengers, total_fare)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(pnr, req.user.id, train_id, journey_date, class_type, passengers.length, totalFare);

      // Get current booking count for seat assignment
      const bookedCount = db.prepare(
        'SELECT COUNT(*) as cnt FROM passengers p JOIN bookings b ON p.booking_id = b.id WHERE b.train_id = ? AND b.journey_date = ? AND b.status != ?'
      ).get(train_id, journey_date, 'cancelled');
      let seatStart = (bookedCount.cnt || 0) + 1;

      const insertPassenger = db.prepare(
        'INSERT INTO passengers (booking_id, name, age, gender, seat_number) VALUES (?, ?, ?, ?, ?)'
      );
      passengers.forEach((p, i) => {
        insertPassenger.run(
          booking.lastInsertRowid, p.name, p.age, p.gender,
          generateSeat(class_type, seatStart + i)
        );
      });

      db.prepare('UPDATE trains SET available_seats = available_seats - ? WHERE id = ?')
        .run(passengers.length, train_id);

      return { pnr, bookingId: booking.lastInsertRowid, totalFare };
    });

    const result = bookTicket();
    res.status(201).json({
      success: true,
      message: 'Booking confirmed!',
      pnr: result.pnr,
      booking_id: result.bookingId,
      total_fare: result.totalFare
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PNR Status Check (public)
router.get('/pnr/:pnr', (req, res) => {
  try {
    const booking = db.prepare(`
      SELECT b.*, t.train_number, t.train_name, t.source, t.destination,
             t.departure_time, t.arrival_time, u.name as passenger_name, u.email
      FROM bookings b
      JOIN trains t ON b.train_id = t.id
      JOIN users u ON b.user_id = u.id
      WHERE b.pnr = ?
    `).get(req.params.pnr.toUpperCase());

    if (!booking) return res.status(404).json({ success: false, message: 'PNR not found.' });

    const passengers = db.prepare('SELECT * FROM passengers WHERE booking_id = ?').all(booking.id);
    res.json({ success: true, booking: { ...booking, passengers } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// My bookings
router.get('/my-bookings', authMiddleware, (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT b.*, t.train_number, t.train_name, t.source, t.destination,
             t.departure_time, t.arrival_time
      FROM bookings b
      JOIN trains t ON b.train_id = t.id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC
    `).all(req.user.id);

    const bookingsWithPassengers = bookings.map(b => ({
      ...b,
      passengers: db.prepare('SELECT * FROM passengers WHERE booking_id = ?').all(b.id)
    }));

    res.json({ success: true, bookings: bookingsWithPassengers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Cancel booking
router.put('/cancel/:id', authMiddleware, (req, res) => {
  try {
    const booking = db.prepare(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.user.id);

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (booking.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Booking already cancelled.' });
    }

    // Check if journey date has passed
    const journeyDate = new Date(booking.journey_date);
    const today = new Date();
    today.setHours(0,0,0,0);
    if (journeyDate < today) {
      return res.status(400).json({ success: false, message: 'Cannot cancel past journey.' });
    }

    const cancelBooking = db.transaction(() => {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(booking.id);
      db.prepare('UPDATE trains SET available_seats = available_seats + ? WHERE id = ?')
        .run(booking.total_passengers, booking.train_id);
    });
    cancelBooking();

    // Refund calculation (75% refund if >24hrs, 50% if <24hrs)
    const hoursToJourney = (journeyDate - new Date()) / (1000 * 60 * 60);
    const refund = hoursToJourney > 24
      ? (booking.total_fare * 0.75).toFixed(2)
      : (booking.total_fare * 0.50).toFixed(2);

    res.json({ success: true, message: 'Booking cancelled successfully.', refund_amount: refund });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get booking by ID
router.get('/:id', authMiddleware, (req, res) => {
  try {
    const booking = db.prepare(`
      SELECT b.*, t.train_number, t.train_name, t.source, t.destination,
             t.departure_time, t.arrival_time
      FROM bookings b JOIN trains t ON b.train_id = t.id
      WHERE b.id = ? AND b.user_id = ?
    `).get(req.params.id, req.user.id);

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    const passengers = db.prepare('SELECT * FROM passengers WHERE booking_id = ?').all(booking.id);
    res.json({ success: true, booking: { ...booking, passengers } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
