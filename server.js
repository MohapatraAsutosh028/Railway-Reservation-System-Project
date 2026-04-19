require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Init DB first, then start server
initDB().then(() => {
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/trains', require('./routes/trains'));
  app.use('/api/bookings', require('./routes/booking'));
  app.use('/api/admin', require('./routes/admin'));

  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
  });

  app.listen(PORT, () => {
    console.log(`\n🚂 Railway Reservation System running at http://localhost:${PORT}`);
    console.log(`   Admin: admin@railway.com / admin123\n`);
  });
}).catch(err => {
  console.error('Failed to init DB:', err);
});
