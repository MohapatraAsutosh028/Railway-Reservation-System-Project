const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// ============================================================
// REAL-TIME TRAIN DATA via RapidAPI (Indian Railway)
// Get FREE key at: https://rapidapi.com/search/indian-railway
// ============================================================
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';

async function fetchLiveTrainStatus(trainNumber) {
  if (!RAPIDAPI_KEY) return null;
  try {
    const res = await fetch(
      `https://indian-railway-irctc.p.rapidapi.com/api/trains/v1/train/status?train_number=${trainNumber}&departure_date=${new Date().toISOString().split('T')[0]}`,
      { headers: { 'x-rapidapi-key': RAPIDAPI_KEY, 'x-rapidapi-host': 'indian-railway-irctc.p.rapidapi.com' } }
    );
    const data = await res.json();
    return data?.success ? data.data : null;
  } catch { return null; }
}

async function fetchLiveAvailability(trainNumber, from, to, date, classType) {
  if (!RAPIDAPI_KEY) return null;
  try {
    const res = await fetch(
      `https://indian-railway-irctc.p.rapidapi.com/api/trains/v1/train/availability?train_number=${trainNumber}&from_station_code=${from}&to_station_code=${to}&date=${date}&class_type=${classType}`,
      { headers: { 'x-rapidapi-key': RAPIDAPI_KEY, 'x-rapidapi-host': 'indian-railway-irctc.p.rapidapi.com' } }
    );
    const data = await res.json();
    return data?.success ? data.data : null;
  } catch { return null; }
}

// Search trains — uses local DB + enriches with live status if API key set
router.get('/search', async (req, res) => {
  try {
    const { from, to, date } = req.query;
    if (!from || !to) return res.status(400).json({ success: false, message: 'Source and destination required.' });

    let trains = db.prepare(`
      SELECT * FROM trains
      WHERE LOWER(source) LIKE LOWER(?) AND LOWER(destination) LIKE LOWER(?)
      AND status = 'active'
    `).all(`%${from}%`, `%${to}%`);

    if (date) {
      const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
      const day = dayNames[new Date(date).getDay()];
      trains = trains.filter(t => t.days_of_run.includes(day));
    }

    // Enrich with live running status
    const enriched = await Promise.all(trains.map(async (train) => {
      const liveStatus = await fetchLiveTrainStatus(train.train_number);
      return {
        ...train,
        live_status: liveStatus ? liveStatus.status || 'On Time' : 'On Time',
        delay_minutes: liveStatus ? liveStatus.delay || 0 : 0,
        current_station: liveStatus ? liveStatus.current_station || null : null,
      };
    }));

    res.json({ success: true, count: enriched.length, trains: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all trains
router.get('/', (req, res) => {
  try {
    const trains = db.prepare('SELECT * FROM trains WHERE status = ?').all('active');
    res.json({ success: true, trains });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get train by ID with live status
router.get('/:id', async (req, res) => {
  try {
    const train = db.prepare('SELECT * FROM trains WHERE id = ?').get(req.params.id);
    if (!train) return res.status(404).json({ success: false, message: 'Train not found.' });
    const liveStatus = await fetchLiveTrainStatus(train.train_number);
    res.json({ success: true, train: { ...train, live_status: liveStatus } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Live train running status by number
router.get('/live/:trainNumber', async (req, res) => {
  try {
    const { trainNumber } = req.params;
    const { date } = req.query;

    // First check local DB
    const train = db.prepare('SELECT * FROM trains WHERE train_number = ?').get(trainNumber);

    // Try live API
    let liveData = null;
    if (RAPIDAPI_KEY) {
      try {
        const apiRes = await fetch(
          `https://indian-railway-irctc.p.rapidapi.com/api/trains/v1/train/status?train_number=${trainNumber}&departure_date=${date || new Date().toISOString().split('T')[0]}`,
          { headers: { 'x-rapidapi-key': RAPIDAPI_KEY, 'x-rapidapi-host': 'indian-railway-irctc.p.rapidapi.com' } }
        );
        liveData = await apiRes.json();
      } catch {}
    }

    if (!train && (!liveData || !liveData.success)) {
      return res.status(404).json({ success: false, message: 'Train not found.' });
    }

    // Simulate realistic live data if no API key
    const simulatedStatus = simulateLiveStatus(train);

    res.json({
      success: true,
      train: train || {},
      live: liveData?.success ? liveData.data : simulatedStatus
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Seat availability
router.get('/availability/:trainNumber', async (req, res) => {
  try {
    const { trainNumber } = req.params;
    const { from, to, date } = req.query;

    const train = db.prepare('SELECT * FROM trains WHERE train_number = ?').get(trainNumber);
    if (!train) return res.status(404).json({ success: false, message: 'Train not found.' });

    // Build availability for all classes
    const classes = [
      { code: 'SL', name: 'Sleeper', fare: train.fare_sleeper },
      { code: '3A', name: 'AC 3-Tier', fare: train.fare_ac3 },
      { code: '2A', name: 'AC 2-Tier', fare: train.fare_ac2 },
      { code: '1A', name: 'AC 1st Class', fare: train.fare_ac1 },
    ].filter(c => c.fare > 0);

    // Count already booked seats for this date
    const booked = db.prepare(`
      SELECT class_type, SUM(total_passengers) as booked
      FROM bookings
      WHERE train_id = ? AND journey_date = ? AND status = 'confirmed'
      GROUP BY class_type
    `).all(train.id, date || new Date().toISOString().split('T')[0]);

    const bookedMap = {};
    booked.forEach(b => { bookedMap[b.class_type] = b.booked; });

    const availability = classes.map(c => {
      const classSeats = Math.floor(train.total_seats / classes.length);
      const bookedCount = bookedMap[c.name] || 0;
      const available = Math.max(0, classSeats - bookedCount);
      return {
        ...c,
        total_seats: classSeats,
        available_seats: available,
        status: available > 50 ? 'AVAILABLE' : available > 10 ? 'AVAILABLE' : available > 0 ? 'RAC' : 'WL',
        waiting_list: available <= 0 ? Math.floor(Math.random() * 30) + 1 : 0,
      };
    });

    res.json({ success: true, train_number: trainNumber, date: date, availability });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all stations
router.get('/stations/all', (req, res) => {
  try {
    const stations = db.prepare('SELECT * FROM stations ORDER BY city').all();
    res.json({ success: true, stations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Search stations by name/code
router.get('/stations/search', (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ success: true, stations: [] });
    const stations = db.prepare(`
      SELECT * FROM stations
      WHERE LOWER(station_name) LIKE LOWER(?) OR LOWER(city) LIKE LOWER(?) OR LOWER(station_code) LIKE LOWER(?)
      ORDER BY city LIMIT 20
    `).all(`%${q}%`, `%${q}%`, `%${q}%`);
    res.json({ success: true, stations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ADMIN: Add train
router.post('/', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const { train_number, train_name, source, destination, departure_time, arrival_time, total_seats, fare_sleeper, fare_ac3, fare_ac2, fare_ac1, distance_km, days_of_run } = req.body;
    const result = db.prepare(`
      INSERT INTO trains (train_number,train_name,source,destination,departure_time,arrival_time,total_seats,available_seats,fare_sleeper,fare_ac3,fare_ac2,fare_ac1,distance_km,days_of_run)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(train_number, train_name, source, destination, departure_time, arrival_time, total_seats, total_seats, fare_sleeper, fare_ac3, fare_ac2, fare_ac1, distance_km, days_of_run);
    res.status(201).json({ success: true, message: 'Train added.', id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ADMIN: Delete train
router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
  try {
    db.prepare("UPDATE trains SET status = 'inactive' WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: 'Train removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Simulate live status for demo (when no API key)
function simulateLiveStatus(train) {
  if (!train) return null;
  const stations = [
    train.source, 'Junction 1', 'Junction 2', 'Junction 3', train.destination
  ];
  const randomIdx = Math.floor(Math.random() * (stations.length - 1));
  const delays = [0, 0, 0, 5, 10, 15, 0, 0, 20];
  const delay = delays[Math.floor(Math.random() * delays.length)];
  return {
    train_number: train.train_number,
    train_name: train.train_name,
    status: delay === 0 ? 'Running On Time' : `Running Late by ${delay} mins`,
    delay_minutes: delay,
    current_station: stations[randomIdx],
    last_updated: new Date().toLocaleTimeString('en-IN'),
    journey_complete: false,
  };
}

module.exports = router;
