// ====== STATE ======
const state = {
  user: null, token: null, currentPage: 'home',
  searchResults: [], selectedTrain: null, selectedClass: null,
  bookingPassengers: [], allStations: [], currentFare: 0,
};
const API = '/api';

// ====== INIT ======
document.addEventListener('DOMContentLoaded', async () => {
  const saved = localStorage.getItem('rrs_token');
  if (saved) { state.token = saved; state.user = JSON.parse(localStorage.getItem('rrs_user') || 'null'); updateNavUI(); }
  await loadStations();
  navigate('home');
  document.addEventListener('click', e => {
    const dd = document.getElementById('userDropdown');
    if (dd && !dd.classList.contains('hidden') && !e.target.closest('.user-menu')) dd.classList.add('hidden');
  });
});

async function loadStations() {
  const data = await api('GET', '/trains/stations/all');
  if (data.success) state.allStations = data.stations;
}

// ====== API HELPER ======
async function api(method, endpoint, body = null, auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  try {
    const res = await fetch(API + endpoint, opts);
    return res.json();
  } catch (e) { return { success: false, message: 'Network error' }; }
}

// ====== NAVIGATION ======
function navigate(page, params = {}) {
  state.currentPage = page;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const app = document.getElementById('app');
  const pages = {
    home: renderHome, trains: renderTrains, login: renderLogin,
    register: renderRegister, dashboard: renderDashboard, bookings: renderMyBookings,
    profile: renderProfile, pnr: renderPNR, admin: renderAdmin,
    contact: renderContact, live: renderLiveStatus,
    book: () => renderBooking(params),
    booking_confirm: () => renderBookingConfirm(params),
  };
  if (pages[page]) {
    app.innerHTML = '<div class="loading"><div class="spinner"></div> Loading...</div>';
    setTimeout(() => pages[page](), 50);
  }
}

function updateNavUI() {
  const navAuth = document.getElementById('navAuth');
  const navUser = document.getElementById('navUser');
  const userName = document.getElementById('userName');
  const userAvatar = document.getElementById('userAvatar');
  const adminLink = document.getElementById('adminLink');
  if (state.user) {
    navAuth.classList.add('hidden'); navUser.classList.remove('hidden');
    userName.textContent = state.user.name.split(' ')[0];
    userAvatar.textContent = state.user.name.charAt(0).toUpperCase();
    if (state.user.role === 'admin') adminLink.classList.remove('hidden');
    else adminLink.classList.add('hidden');
  } else {
    navAuth.classList.remove('hidden'); navUser.classList.add('hidden');
  }
}

function toggleUserMenu() { document.getElementById('userDropdown').classList.toggle('hidden'); }
function toggleNav() {
  const links = document.getElementById('navLinks');
  links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
  links.style.flexDirection = 'column'; links.style.position = 'absolute';
  links.style.top = '64px'; links.style.left = '0'; links.style.right = '0';
  links.style.background = '#1a1a2e'; links.style.padding = '16px'; links.style.zIndex = '999';
}
function logout() {
  state.user = null; state.token = null;
  localStorage.removeItem('rrs_token'); localStorage.removeItem('rrs_user');
  updateNavUI(); navigate('home'); showToast('Logged out successfully', 'success');
}

// ====== TOAST ======
function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type]}</span> ${msg}`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 4000);
}

// ====== MODAL ======
function openModal(html) { document.getElementById('modalBox').innerHTML = html; document.getElementById('modal').classList.remove('hidden'); }
function closeModal() { document.getElementById('modal').classList.add('hidden'); }

// ====== STATION AUTOCOMPLETE ======
function buildDatalist() {
  return state.allStations.map(s => `<option value="${s.city}">${s.station_name} (${s.station_code})</option>`).join('');
}

// ====== HOME PAGE ======
function renderHome() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('app').innerHTML = `
    <div class="ticker-wrap">
      <div class="ticker">
        <span>🚂 12301 Howrah Rajdhani — Running On Time</span>
        <span>🚆 22435 Vande Bharat Express — Running On Time</span>
        <span>🚂 12951 Mumbai Rajdhani — Running On Time</span>
        <span>⚠️ 12621 Tamil Nadu SF Express — Delayed 15 min</span>
        <span>🚂 12841 Coromandel Express — Running On Time</span>
        <span>🚆 20979 Bengaluru Chennai Vande Bharat — Running On Time</span>
        <span>🚂 12625 Kerala Express — Running On Time</span>
        <span>⚠️ 12723 Telangana Express — Delayed 10 min</span>
        <span>🚂 12301 Howrah Rajdhani — Running On Time</span>
        <span>🚆 22435 Vande Bharat Express — Running On Time</span>
        <span>🚂 12951 Mumbai Rajdhani — Running On Time</span>
        <span>⚠️ 12621 Tamil Nadu SF Express — Delayed 15 min</span>
      </div>
    </div>

    <section class="hero">
      <div class="hero-content">
        <h1>Book Train Tickets <span>Across India</span></h1>
        <p>95+ trains • 108+ stations • Real-time availability • Instant confirmation</p>
        <div class="search-box">
          <div class="search-tabs">
            <button class="stab active" onclick="switchTab('book',this)">🎫 Book Ticket</button>
            <button class="stab" onclick="switchTab('live',this)">📡 Live Status</button>
            <button class="stab" onclick="switchTab('pnr-tab',this)">🔍 PNR Status</button>
          </div>

          <!-- Book Tab -->
          <div id="tab-book">
            <div class="search-grid">
              <div class="form-group" style="margin:0;position:relative">
                <label class="form-label">From Station</label>
                <input class="form-control" id="srch-from" placeholder="City or Station" autocomplete="off" oninput="showSuggestions('from',this.value)"/>
                <div class="autocomplete-list" id="suggest-from"></div>
              </div>
              <div style="display:flex;align-items:flex-end;justify-content:center;padding-bottom:4px">
                <button onclick="swapStations()" style="background:var(--primary);border:none;color:white;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:1.1rem">⇄</button>
              </div>
              <div class="form-group" style="margin:0;position:relative">
                <label class="form-label">To Station</label>
                <input class="form-control" id="srch-to" placeholder="City or Station" autocomplete="off" oninput="showSuggestions('to',this.value)"/>
                <div class="autocomplete-list" id="suggest-to"></div>
              </div>
              <div class="form-group" style="margin:0">
                <label class="form-label">Journey Date</label>
                <input class="form-control" id="srch-date" type="date" min="${today}" value="${today}"/>
              </div>
              <div class="form-group" style="margin:0">
                <label class="form-label">Class</label>
                <select class="form-control" id="srch-class">
                  <option value="">All Classes</option>
                  <option value="Sleeper">Sleeper (SL)</option>
                  <option value="AC 3-Tier">AC 3-Tier (3A)</option>
                  <option value="AC 2-Tier">AC 2-Tier (2A)</option>
                  <option value="AC 1st Class">AC 1st Class (1A)</option>
                </select>
              </div>
              <div style="display:flex;align-items:flex-end">
                <button class="btn btn-primary btn-lg btn-block" onclick="searchTrains()">🔍 Search Trains</button>
              </div>
            </div>
          </div>

          <!-- Live Tab -->
          <div id="tab-live" class="hidden">
            <div style="display:flex;gap:12px;align-items:flex-end">
              <div class="form-group" style="flex:1;margin:0">
                <label class="form-label">Train Number</label>
                <input class="form-control" id="live-train-num" placeholder="e.g. 12301" style="font-size:1.1rem;letter-spacing:2px"/>
              </div>
              <div class="form-group" style="flex:1;margin:0">
                <label class="form-label">Date</label>
                <input class="form-control" id="live-date" type="date" value="${today}"/>
              </div>
              <button class="btn btn-primary btn-lg" onclick="checkLiveStatus()">📡 Track</button>
            </div>
          </div>

          <!-- PNR Tab -->
          <div id="tab-pnr-tab" class="hidden">
            <div style="display:flex;gap:12px;align-items:flex-end">
              <div class="form-group" style="flex:1;margin:0">
                <label class="form-label">PNR Number</label>
                <input class="form-control" id="home-pnr" placeholder="10-digit PNR number" style="font-size:1.1rem;letter-spacing:3px;text-transform:uppercase"/>
              </div>
              <button class="btn btn-primary btn-lg" onclick="quickPNR()">🔍 Check</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Quick Links -->
    <div style="background:white;border-bottom:1px solid var(--border)">
      <div style="max-width:1200px;margin:0 auto;padding:16px 20px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
        ${[
          ['🚂','Rajdhani Express'],['🚆','Vande Bharat'],['⚡','Shatabdi'],
          ['🎯','Duronto'],['💰','Garib Rath'],['🚃','Humsafar'],
        ].map(([icon, name]) => `<button class="quick-chip" onclick="searchByType('${name}')">${icon} ${name}</button>`).join('')}
      </div>
    </div>

    <!-- Search Results -->
    <div id="search-results" class="section" style="display:none"></div>

    <!-- Stats Banner -->
    <div style="background:linear-gradient(135deg,var(--secondary),#16213e);padding:40px 20px;margin:0">
      <div style="max-width:1200px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:24px;text-align:center">
        ${[['95+','Real Trains'],['108+','Stations'],['28','States Covered'],['4','Train Classes']].map(([n,l])=>`
          <div><div style="font-size:2.5rem;font-weight:800;color:var(--accent)">${n}</div><div style="color:rgba(255,255,255,0.7);font-size:0.9rem;margin-top:4px">${l}</div></div>
        `).join('')}
      </div>
    </div>

    <!-- Popular Routes -->
    <section class="section">
      <h2 class="section-title">Popular Routes</h2>
      <p class="section-sub">Most booked train routes across India</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">
        ${[
          ['New Delhi','Mumbai Central','₹980+','16h','Daily'],
          ['New Delhi','Chennai Central','₹665+','28h','Daily'],
          ['New Delhi','Howrah Junction','₹405+','17h','Daily'],
          ['KSR Bengaluru','Chennai Central','₹200+','5h','Daily'],
          ['Mumbai Central','Ahmedabad Junction','₹0+','6h','Daily'],
          ['New Delhi','Lucknow Charbagh','₹320+','7h','Daily'],
          ['New Delhi','Varanasi Junction','₹0+','8h','Daily'],
          ['Howrah Junction','Chennai Central','₹490+','26h','Daily'],
          ['KSR Bengaluru','New Delhi','₹600+','33h','Daily'],
          ['New Delhi','Amritsar Junction','₹325+','6h','Daily'],
          ['New Delhi','Patna Junction','₹440+','12h','Daily'],
          ['Mumbai CST','Howrah Junction','₹620+','32h','Daily'],
        ].map(([from, to, fare, dur, freq]) => `
          <div class="route-card" onclick="quickSearch('${from}','${to}')">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span style="font-weight:700;font-size:0.9rem">${from.split(' ')[0]}</span>
              <span style="color:var(--primary);font-size:1.1rem">→</span>
              <span style="font-weight:700;font-size:0.9rem">${to.split(' ')[0]}</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted)">
              <span>From <strong style="color:var(--success)">${fare}</strong></span>
              <span>⏱ ${dur}</span>
              <span>📅 ${freq}</span>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- Features -->
    <section class="section" style="background:var(--bg);padding:40px 20px">
      <div style="max-width:1200px;margin:0 auto">
        <h2 class="section-title" style="text-align:center">Why IndiaRail Express?</h2>
        <p class="section-sub" style="text-align:center">Everything for a seamless journey</p>
        <div class="features-grid">
          ${[
            ['⚡','Instant Booking','Book tickets in under 2 minutes'],
            ['📡','Live Train Status','Real-time train running status'],
            ['🪑','Seat Availability','Check class-wise seat availability'],
            ['🔍','PNR Tracking','Track your booking status instantly'],
            ['💰','Easy Cancellation','Cancel & get refund as per policy'],
            ['📱','E-Ticket','Digital ticket — no printout needed'],
          ].map(([icon,title,desc])=>`
            <div class="feature-card">
              <div class="feature-icon">${icon}</div>
              <div class="feature-title">${title}</div>
              <div class="feature-desc">${desc}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <footer>
      <p>&copy; 2026 <span>IndiaRail Express</span> — Capstone Project | Data: Indian Railways</p>
    </footer>
  `;
}

function switchTab(tab, el) {
  document.querySelectorAll('.stab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  ['book','live','pnr-tab'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    if (el) el.classList.add('hidden');
  });
  document.getElementById(`tab-${tab}`).classList.remove('hidden');
}

function swapStations() {
  const from = document.getElementById('srch-from');
  const to = document.getElementById('srch-to');
  const tmp = from.value; from.value = to.value; to.value = tmp;
}

function showSuggestions(side, val) {
  const list = document.getElementById(`suggest-${side}`);
  if (!val || val.length < 2) { list.innerHTML = ''; list.style.display = 'none'; return; }
  const q = val.toLowerCase();
  const matches = state.allStations.filter(s =>
    s.city.toLowerCase().includes(q) || s.station_name.toLowerCase().includes(q) || s.station_code.toLowerCase().includes(q)
  ).slice(0, 8);
  if (!matches.length) { list.innerHTML = ''; list.style.display = 'none'; return; }
  list.innerHTML = matches.map(s => `
    <div class="autocomplete-item" onclick="selectStation('${side}','${s.city}','${s.station_name}','${s.station_code}')">
      <strong>${s.city}</strong> <span style="color:var(--text-muted);font-size:0.8rem">${s.station_name} · ${s.station_code}</span>
    </div>
  `).join('');
  list.style.display = 'block';
}

function selectStation(side, city, name, code) {
  document.getElementById(`srch-${side}`).value = city;
  document.getElementById(`suggest-${side}`).style.display = 'none';
}

function quickSearch(from, to) {
  document.getElementById('srch-from') && (document.getElementById('srch-from').value = from);
  document.getElementById('srch-to') && (document.getElementById('srch-to').value = to);
  searchTrains();
}

function searchByType(type) {
  navigate('trains');
  setTimeout(() => {
    const input = document.getElementById('type-search');
    if (input) { input.value = type; filterTrains(type); }
  }, 200);
}

function quickPNR() {
  const pnr = document.getElementById('home-pnr').value.trim().toUpperCase();
  if (!pnr) { showToast('Enter PNR number', 'error'); return; }
  navigate('pnr');
  setTimeout(() => {
    const inp = document.getElementById('pnr-input');
    if (inp) { inp.value = pnr; checkPNR(); }
  }, 200);
}

// ====== SEARCH ======
async function searchTrains() {
  const from = (document.getElementById('srch-from') || {}).value?.trim();
  const to = (document.getElementById('srch-to') || {}).value?.trim();
  const date = (document.getElementById('srch-date') || {}).value;
  const cls = (document.getElementById('srch-class') || {}).value;
  if (!from || !to) { showToast('Please enter source and destination', 'error'); return; }

  const resultsDiv = document.getElementById('search-results') || document.getElementById('app');
  if (resultsDiv.id === 'search-results') { resultsDiv.style.display = 'block'; }
  resultsDiv.innerHTML = `
    <div style="max-width:1200px;margin:0 auto">
      <div class="loading"><div class="spinner"></div> Searching trains from <strong>${from}</strong> to <strong>${to}</strong>...</div>
    </div>
  `;

  const data = await api('GET', `/trains/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`);

  let trains = data.trains || [];
  if (cls) trains = trains.filter(t => {
    if (cls === 'Sleeper') return t.fare_sleeper > 0;
    if (cls === 'AC 3-Tier') return t.fare_ac3 > 0;
    if (cls === 'AC 2-Tier') return t.fare_ac2 > 0;
    if (cls === 'AC 1st Class') return t.fare_ac1 > 0;
    return true;
  });

  state.searchResults = trains;

  const html = trains.length === 0
    ? `<div class="empty-state"><div class="empty-icon">🔍</div><h3>No trains found</h3><p>No trains between <strong>${from}</strong> and <strong>${to}</strong> on this date.</p><p class="text-muted text-sm mt-3">Try nearby cities or different dates</p></div>`
    : `
      <div class="section-header">
        <div>
          <h2 class="section-title">${trains.length} Train(s) Found</h2>
          <p class="section-sub"><strong>${from}</strong> → <strong>${to}</strong>${date ? ` · ${formatDate(date)}` : ''}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <select class="form-control" style="width:auto" onchange="sortResults(this.value)">
            <option value="dep">Sort: Departure</option>
            <option value="dur">Sort: Duration</option>
            <option value="fare">Sort: Fare</option>
          </select>
        </div>
      </div>
      ${trains.map(train => renderTrainCard(train, date)).join('')}
    `;

  if (resultsDiv.id === 'search-results') {
    resultsDiv.innerHTML = `<div style="max-width:1200px;margin:0 auto">${html}</div>`;
    resultsDiv.scrollIntoView({ behavior: 'smooth' });
  } else {
    document.getElementById('app').innerHTML = `<section style="max-width:1200px;margin:0 auto;padding:24px 20px">${html}</section><footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>`;
  }
}

function sortResults(by) {
  let trains = [...state.searchResults];
  if (by === 'dep') trains.sort((a,b) => a.departure_time.localeCompare(b.departure_time));
  if (by === 'dur') trains.sort((a,b) => calcMins(a.departure_time,a.arrival_time) - calcMins(b.departure_time,b.arrival_time));
  if (by === 'fare') trains.sort((a,b) => Math.min(a.fare_sleeper||9999,a.fare_ac3||9999) - Math.min(b.fare_sleeper||9999,b.fare_ac3||9999));
  const container = document.querySelector('#search-results > div') || document.querySelector('#app section');
  if (container) {
    const cards = container.querySelectorAll('.train-card');
    cards.forEach(c => c.remove());
    trains.forEach(t => container.insertAdjacentHTML('beforeend', renderTrainCard(t)));
  }
}

function renderTrainCard(train, date = '') {
  const dur = calcDuration(train.departure_time, train.arrival_time);
  const delayBadge = train.delay_minutes > 0
    ? `<span class="badge badge-danger">Delayed ${train.delay_minutes}m</span>`
    : `<span class="badge badge-success">On Time</span>`;
  const typeIcon = train.train_name.includes('Rajdhani') ? '👑' :
                   train.train_name.includes('Vande Bharat') ? '🚆' :
                   train.train_name.includes('Shatabdi') ? '⚡' :
                   train.train_name.includes('Duronto') ? '🎯' :
                   train.train_name.includes('Garib Rath') ? '💰' : '🚂';

  const classes = [
    { key:'fare_sleeper', label:'SL', name:'Sleeper' },
    { key:'fare_ac3',     label:'3A', name:'AC 3-Tier' },
    { key:'fare_ac2',     label:'2A', name:'AC 2-Tier' },
    { key:'fare_ac1',     label:'1A', name:'AC 1st Class' },
  ];

  return `
    <div class="train-card">
      <div class="train-card-header">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-size:1.4rem">${typeIcon}</span>
          <div>
            <div class="train-number">${train.train_number}</div>
            <div class="train-name">${train.train_name}</div>
          </div>
        </div>
        <div style="text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:4px">
          ${delayBadge}
          <span style="color:rgba(255,255,255,0.6);font-size:0.75rem">${train.days_of_run}</span>
        </div>
      </div>
      <div class="train-card-body">
        <div class="train-route">
          <div class="route-station">
            <div class="route-time">${train.departure_time}</div>
            <div class="route-name">${train.source}</div>
          </div>
          <div class="route-line">
            <hr/>
            <div style="text-align:center">
              <div class="route-duration">⏱ ${dur}</div>
              <div style="font-size:0.7rem;color:var(--text-muted)">${train.distance_km} km</div>
            </div>
            <hr/>
            <span style="color:var(--primary);font-size:1.2rem">→</span>
          </div>
          <div class="route-station">
            <div class="route-time">${train.arrival_time}</div>
            <div class="route-name">${train.destination}</div>
          </div>
        </div>

        <div class="fare-grid">
          ${classes.map(c => train[c.key] > 0 ? `
            <div class="fare-card" onclick="selectFareAndBook(${train.id},'${c.name}',${train[c.key]},'${date}')">
              <div class="fare-class">${c.label}</div>
              <div class="fare-amount">₹${train[c.key].toLocaleString()}</div>
              <div class="fare-seats" style="color:${train.available_seats>50?'var(--success)':train.available_seats>10?'var(--warning)':'var(--danger)'}">
                ${train.available_seats > 50 ? `${train.available_seats} Avail` : train.available_seats > 0 ? `Only ${train.available_seats}!` : 'Waitlist'}
              </div>
            </div>
          ` : `<div class="fare-card" style="opacity:0.35;cursor:default"><div class="fare-class">${c.label}</div><div style="font-size:0.75rem;color:var(--text-muted)">N/A</div></div>`).join('')}
        </div>

        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn btn-sm btn-secondary" onclick="viewTrainDetails(${train.id})">ℹ️ Details</button>
          <button class="btn btn-sm" style="background:var(--bg);border:1px solid var(--border)" onclick="checkAvailability('${train.train_number}','${date}')">🪑 Check Availability</button>
          <button class="btn btn-sm" style="background:var(--bg);border:1px solid var(--border)" onclick="navigate('live');setTimeout(()=>{document.getElementById('live-train-num').value='${train.train_number}';checkLiveStatus();},200)">📡 Live Status</button>
        </div>
      </div>
    </div>
  `;
}

function selectFareAndBook(trainId, className, fare, date) {
  if (!state.user) { showToast('Please login to book tickets', 'error'); navigate('login'); return; }
  navigate('book', { trainId, className, fare, date });
}

// ====== ALL TRAINS PAGE ======
async function renderTrains() {
  const data = await api('GET', '/trains');
  const trains = data.trains || [];
  document.getElementById('app').innerHTML = `
    <section class="section">
      <div class="section-header">
        <div>
          <h2 class="section-title">All Trains</h2>
          <p class="section-sub">${trains.length} trains across India</p>
        </div>
        <input class="form-control" id="type-search" placeholder="Search by train name, number..." style="max-width:300px" oninput="filterTrains(this.value)"/>
      </div>
      <div id="trains-list">
        ${trains.map(t => renderTrainCard(t)).join('')}
      </div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

function filterTrains(q) {
  const trains = document.querySelectorAll('.train-card');
  trains.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.style.display = text.includes(q.toLowerCase()) ? '' : 'none';
  });
}

// ====== LIVE STATUS PAGE ======
function renderLiveStatus() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('app').innerHTML = `
    <section class="section" style="max-width:800px">
      <h2 class="section-title">📡 Live Train Status</h2>
      <p class="section-sub">Track your train in real-time</p>
      <div class="card mb-4">
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:12px;align-items:flex-end">
            <div class="form-group" style="margin:0">
              <label class="form-label">Train Number</label>
              <input class="form-control" id="live-train-num" placeholder="e.g. 12301" style="letter-spacing:2px;font-size:1rem" onkeydown="if(event.key==='Enter')checkLiveStatus()"/>
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Date of Journey</label>
              <input class="form-control" id="live-date" type="date" value="${today}"/>
            </div>
            <button class="btn btn-primary btn-lg" onclick="checkLiveStatus()">📡 Track Now</button>
          </div>
        </div>
      </div>

      <!-- Popular trains quick select -->
      <div class="mb-4">
        <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:8px">Quick select popular trains:</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${['12301','12951','22435','12621','12841','12625','12627','12301'].map(n =>
            `<button class="quick-chip" onclick="document.getElementById('live-train-num').value='${n}';checkLiveStatus()">${n}</button>`
          ).join('')}
        </div>
      </div>

      <div id="live-result"></div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

async function checkLiveStatus() {
  const num = (document.getElementById('live-train-num')||{}).value?.trim();
  const date = (document.getElementById('live-date')||{}).value;
  const result = document.getElementById('live-result');
  if (!num) { showToast('Enter train number', 'error'); return; }
  if (result) result.innerHTML = '<div class="loading"><div class="spinner"></div> Fetching live status...</div>';

  const data = await api('GET', `/trains/live/${num}?date=${date}`);
  if (!data.success) {
    if (result) result.innerHTML = `<div class="empty-state"><div class="empty-icon">❌</div><h3>Train Not Found</h3><p>No train found with number <strong>${num}</strong></p></div>`;
    return;
  }
  const t = data.train;
  const live = data.live || {};
  const isDelayed = live.delay_minutes > 0;
  const html = `
    <div class="pnr-result">
      <div class="pnr-header">
        <div class="pnr-badge">📡 Live Running Status</div>
        <div class="pnr-number" style="font-size:1.4rem;letter-spacing:1px">${t.train_number || num} — ${t.train_name || 'Train'}</div>
        <div style="margin-top:8px;display:flex;gap:12px;flex-wrap:wrap;align-items:center">
          <span style="color:rgba(255,255,255,0.8);font-size:0.88rem">🕐 Updated: ${live.last_updated || new Date().toLocaleTimeString('en-IN')}</span>
          <span class="badge ${isDelayed ? 'badge-danger' : 'badge-success'}">${live.status || 'Running On Time'}</span>
        </div>
      </div>
      <div class="card-body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px">
          <div class="info-row"><span class="info-label">From</span><span class="info-value">${t.source || '—'}</span></div>
          <div class="info-row"><span class="info-label">To</span><span class="info-value">${t.destination || '—'}</span></div>
          <div class="info-row"><span class="info-label">Departure</span><span class="info-value">${t.departure_time || '—'}</span></div>
          <div class="info-row"><span class="info-label">Arrival</span><span class="info-value">${t.arrival_time || '—'}</span></div>
          <div class="info-row"><span class="info-label">Distance</span><span class="info-value">${t.distance_km || '—'} km</span></div>
          <div class="info-row"><span class="info-label">Runs On</span><span class="info-value" style="font-size:0.78rem">${t.days_of_run || '—'}</span></div>
        </div>

        <div style="background:${isDelayed?'#fee2e2':'#dcfce7'};border-radius:12px;padding:20px;text-align:center;margin-bottom:16px">
          <div style="font-size:2rem;margin-bottom:6px">${isDelayed ? '⚠️' : '✅'}</div>
          <div style="font-size:1.2rem;font-weight:700;color:${isDelayed?'var(--danger)':'var(--success)'}">${live.status || 'Running On Time'}</div>
          ${live.current_station ? `<div style="color:var(--text-muted);margin-top:6px;font-size:0.9rem">📍 Currently near: <strong>${live.current_station}</strong></div>` : ''}
          ${isDelayed ? `<div style="color:var(--danger);font-size:0.85rem;margin-top:4px">Expected delay: ${live.delay_minutes} minutes</div>` : ''}
        </div>

        <!-- Fake Journey Progress -->
        <div style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-muted);margin-bottom:6px">
            <span>${t.source || 'Source'}</span><span>${t.destination || 'Destination'}</span>
          </div>
          <div style="background:var(--border);border-radius:8px;height:8px;position:relative">
            <div style="background:var(--primary);height:8px;border-radius:8px;width:${Math.floor(Math.random()*60)+20}%;transition:width 1s"></div>
          </div>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;text-align:center">Journey in progress</div>
        </div>

        <div style="display:flex;gap:10px;justify-content:center">
          <button class="btn btn-primary" onclick="selectFareAndBook(${t.id||0},'Sleeper',${t.fare_sleeper||t.fare_ac3||0},'${date}')">🎫 Book This Train</button>
          <button class="btn btn-secondary" onclick="checkAvailability('${t.train_number||num}','${date}')">🪑 Check Availability</button>
        </div>
      </div>
    </div>
  `;
  if (result) result.innerHTML = html;
}

// ====== SEAT AVAILABILITY ======
async function checkAvailability(trainNumber, date) {
  const today = new Date().toISOString().split('T')[0];
  const data = await api('GET', `/trains/availability/${trainNumber}?date=${date || today}`);
  if (!data.success) { showToast('Could not fetch availability', 'error'); return; }

  openModal(`
    <div class="modal-header">
      <h3>🪑 Seat Availability — ${trainNumber}</h3>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <p class="text-muted text-sm mb-3">Date: ${formatDate(date || today)}</p>
      ${data.availability.map(c => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:14px;border:1.5px solid ${c.status==='AVAILABLE'?'var(--success)':c.status==='RAC'?'var(--warning)':'var(--danger)'};border-radius:10px;margin-bottom:10px">
          <div>
            <div style="font-weight:700">${c.name} (${c.code})</div>
            <div style="font-size:0.78rem;color:var(--text-muted)">${c.total_seats} total seats</div>
          </div>
          <div style="text-align:center">
            <div style="font-size:1.3rem;font-weight:800;color:${c.status==='AVAILABLE'?'var(--success)':c.status==='RAC'?'var(--warning)':'var(--danger)'}">
              ${c.status === 'WL' ? `WL ${c.waiting_list}` : c.available_seats}
            </div>
            <div style="font-size:0.72rem;color:var(--text-muted)">${c.status === 'WL' ? 'Waiting List' : c.status === 'RAC' ? 'RAC' : 'Available'}</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:700;color:var(--primary)">₹${c.fare.toLocaleString()}</div>
            <span class="badge ${c.status==='AVAILABLE'?'badge-success':c.status==='RAC'?'badge-warning':'badge-danger'}">${c.status}</span>
          </div>
        </div>
      `).join('')}
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Close</button></div>
  `);
}

// ====== TRAIN DETAILS ======
async function viewTrainDetails(id) {
  const data = await api('GET', `/trains/${id}`);
  if (!data.success) { showToast('Failed to load details', 'error'); return; }
  const t = data.train;
  openModal(`
    <div class="modal-header">
      <h3>🚂 ${t.train_number} — ${t.train_name}</h3>
      <button class="modal-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div style="background:linear-gradient(90deg,var(--secondary),#16213e);color:white;border-radius:10px;padding:20px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><div style="font-size:1.4rem;font-weight:800">${t.departure_time}</div><div style="opacity:0.8;font-size:0.85rem">${t.source}</div></div>
          <div style="text-align:center"><div style="font-size:0.78rem;opacity:0.7">${calcDuration(t.departure_time,t.arrival_time)}</div><div style="color:var(--accent)">——→</div><div style="font-size:0.7rem;opacity:0.7">${t.distance_km} km</div></div>
          <div style="text-align:right"><div style="font-size:1.4rem;font-weight:800">${t.arrival_time}</div><div style="opacity:0.8;font-size:0.85rem">${t.destination}</div></div>
        </div>
      </div>
      <div class="form-row mb-3">
        <div class="info-row"><span class="info-label">Train Type</span><span class="info-value">${getTrainType(t.train_name)}</span></div>
        <div class="info-row"><span class="info-label">Total Seats</span><span class="info-value">${t.total_seats}</span></div>
        <div class="info-row"><span class="info-label">Available</span><span class="info-value text-success">${t.available_seats}</span></div>
        <div class="info-row"><span class="info-label">Runs On</span><span class="info-value" style="font-size:0.8rem">${t.days_of_run}</span></div>
      </div>
      <h4 style="font-size:0.9rem;font-weight:700;margin-bottom:12px">Fare Chart</h4>
      <div class="fare-grid">
        ${[['Sleeper','SL',t.fare_sleeper],['AC 3-Tier','3A',t.fare_ac3],['AC 2-Tier','2A',t.fare_ac2],['AC 1st Class','1A',t.fare_ac1]].map(([name,code,fare])=>fare>0?`
          <div style="background:var(--bg);border-radius:8px;padding:12px;text-align:center;border:1px solid var(--border)">
            <div style="font-size:0.75rem;font-weight:700;color:var(--text-muted)">${name}<br>(${code})</div>
            <div style="font-size:1.2rem;font-weight:800;color:var(--primary);margin:4px 0">₹${fare.toLocaleString()}</div>
          </div>
        `:'').join('')}
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">Close</button>
      <button class="btn btn-primary" onclick="closeModal();selectFareAndBook(${t.id},'Sleeper',${t.fare_sleeper||t.fare_ac3},'${new Date().toISOString().split('T')[0]}')">Book Now</button>
    </div>
  `);
}

function getTrainType(name) {
  if (name.includes('Rajdhani')) return '👑 Rajdhani Express';
  if (name.includes('Vande Bharat')) return '🚆 Vande Bharat Express';
  if (name.includes('Shatabdi')) return '⚡ Shatabdi Express';
  if (name.includes('Duronto')) return '🎯 Duronto Express';
  if (name.includes('Garib Rath')) return '💰 Garib Rath Express';
  if (name.includes('Humsafar')) return '🌙 Humsafar Express';
  if (name.includes('Jan Shatabdi')) return '🌟 Jan Shatabdi Express';
  if (name.includes('Mail')) return '📬 Mail Express';
  return '🚂 Express Train';
}

// ====== LOGIN ======
function renderLogin() {
  document.getElementById('app').innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div style="text-align:center;margin-bottom:20px">
          <svg width="56" height="56" viewBox="0 0 32 32" fill="none" style="margin:0 auto 12px">
            <rect width="32" height="32" rx="8" fill="#E84040"/>
            <rect x="4" y="20" width="24" height="4" rx="2" fill="white"/>
            <rect x="6" y="12" width="20" height="10" rx="3" fill="white" opacity="0.9"/>
            <rect x="8" y="8" width="16" height="6" rx="2" fill="white" opacity="0.7"/>
            <circle cx="10" cy="24" r="2.5" fill="#E84040" stroke="white" stroke-width="1"/>
            <circle cx="22" cy="24" r="2.5" fill="#E84040" stroke="white" stroke-width="1"/>
          </svg>
        </div>
        <h2 class="auth-title">Welcome Back!</h2>
        <p class="auth-sub">Login to your IndiaRail account</p>
        <div id="login-error" class="form-error mb-3" style="display:none"></div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input class="form-control" id="login-email" type="email" placeholder="you@example.com"/>
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-control" id="login-pass" type="password" placeholder="••••••••" onkeydown="if(event.key==='Enter')doLogin()"/>
        </div>
        <button class="btn btn-primary btn-block btn-lg" onclick="doLogin()" id="login-btn">Login</button>
        <div class="auth-link">Don't have an account? <a onclick="navigate('register')">Register here</a></div>
        <div class="auth-link" style="margin-top:8px"><a onclick="fillDemo()" style="color:var(--text-muted);font-size:0.8rem">Demo: admin@railway.com / admin123</a></div>
      </div>
    </div>
  `;
}

function fillDemo() { document.getElementById('login-email').value='admin@railway.com'; document.getElementById('login-pass').value='admin123'; }

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  const errDiv = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');
  if (!email || !pass) { errDiv.textContent='Please fill all fields.'; errDiv.style.display='block'; return; }
  btn.textContent='Logging in...'; btn.disabled=true;
  const data = await api('POST', '/auth/login', { email, password: pass });
  btn.textContent='Login'; btn.disabled=false;
  if (!data.success) { errDiv.textContent=data.message; errDiv.style.display='block'; return; }
  state.token=data.token; state.user=data.user;
  localStorage.setItem('rrs_token',data.token); localStorage.setItem('rrs_user',JSON.stringify(data.user));
  updateNavUI(); showToast(`Welcome, ${data.user.name}!`,'success');
  navigate(data.user.role==='admin'?'admin':'dashboard');
}

// ====== REGISTER ======
function renderRegister() {
  document.getElementById('app').innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <h2 class="auth-title">Create Account</h2>
        <p class="auth-sub">Join IndiaRail Express today</p>
        <div id="reg-error" class="form-error mb-3" style="display:none"></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" id="reg-name" placeholder="Your full name"/></div>
          <div class="form-group"><label class="form-label">Phone</label><input class="form-control" id="reg-phone" type="tel" placeholder="10-digit number"/></div>
        </div>
        <div class="form-group"><label class="form-label">Email</label><input class="form-control" id="reg-email" type="email" placeholder="you@example.com"/></div>
        <div class="form-group"><label class="form-label">Password</label><input class="form-control" id="reg-pass" type="password" placeholder="Min 6 characters"/></div>
        <button class="btn btn-primary btn-block btn-lg" onclick="doRegister()" id="reg-btn">Create Account</button>
        <div class="auth-link">Already have an account? <a onclick="navigate('login')">Login here</a></div>
      </div>
    </div>
  `;
}

async function doRegister() {
  const name=document.getElementById('reg-name').value.trim();
  const email=document.getElementById('reg-email').value.trim();
  const password=document.getElementById('reg-pass').value;
  const phone=document.getElementById('reg-phone').value.trim();
  const errDiv=document.getElementById('reg-error');
  const btn=document.getElementById('reg-btn');
  if(!name||!email||!password){errDiv.textContent='Name, email and password are required.';errDiv.style.display='block';return;}
  if(password.length<6){errDiv.textContent='Password must be at least 6 characters.';errDiv.style.display='block';return;}
  btn.textContent='Creating...'; btn.disabled=true;
  const data=await api('POST','/auth/register',{name,email,password,phone});
  btn.textContent='Create Account'; btn.disabled=false;
  if(!data.success){errDiv.textContent=data.message;errDiv.style.display='block';return;}
  state.token=data.token; state.user=data.user;
  localStorage.setItem('rrs_token',data.token); localStorage.setItem('rrs_user',JSON.stringify(data.user));
  updateNavUI(); showToast('Account created!','success'); navigate('dashboard');
}

// ====== BOOKING FLOW ======
function renderBooking({ trainId, className, fare, date }) {
  const train = state.searchResults.find(t => t.id == trainId) || { id: trainId };
  state.selectedTrain = train; state.selectedClass = className;
  state.bookingPassengers = [{ name: state.user.name, age: '', gender: 'Male' }];
  state.currentFare = fare;
  document.getElementById('app').innerHTML = `
    <section class="section" style="max-width:750px">
      <a class="back-btn" onclick="history.back()">← Back to Results</a>
      <h2 class="section-title">Book Your Ticket</h2>
      <div class="steps mb-4">
        <div class="step active"><div class="step-num">1</div><div class="step-label">Passengers</div></div>
        <div class="step"><div class="step-num">2</div><div class="step-label">Review</div></div>
        <div class="step"><div class="step-num">3</div><div class="step-label">Confirm</div></div>
      </div>
      <div class="card mb-3">
        <div class="card-body">
          <div class="flex-between mb-2">
            <span class="badge badge-info">${train.train_number || ''}</span>
            <span class="badge badge-secondary">${className}</span>
          </div>
          <div class="fw-bold" style="font-size:1.1rem">${train.train_name || 'Selected Train'}</div>
          <div class="text-muted text-sm mt-1">${train.source || ''} → ${train.destination || ''}</div>
          <div class="mt-3" style="display:flex;gap:16px;font-size:0.88rem;flex-wrap:wrap">
            <span>Dep: <strong>${train.departure_time || ''}</strong></span>
            <span>Arr: <strong>${train.arrival_time || ''}</strong></span>
            <span>Fare: <strong style="color:var(--primary)">₹${fare}/person</strong></span>
          </div>
        </div>
      </div>
      <div class="card mb-3"><div class="card-body">
        <label class="form-label">Journey Date</label>
        <input class="form-control" id="journey-date" type="date" value="${date}" min="${new Date().toISOString().split('T')[0]}"/>
      </div></div>
      <div class="card mb-3"><div class="card-body">
        <div class="flex-between mb-3">
          <h3 style="font-size:1rem;font-weight:700">Passenger Details</h3>
          <button class="btn btn-sm" style="color:var(--primary);border:1.5px solid var(--primary);background:transparent" onclick="addPassenger()">+ Add Passenger</button>
        </div>
        <div id="passengers-form"></div>
      </div></div>
      <div class="card mb-3"><div class="card-body">
        <h3 style="font-size:1rem;font-weight:700;margin-bottom:12px">Fare Summary</h3>
        <div class="info-row"><span class="info-label">Base fare (×<span id="pax-count">1</span>)</span><span class="info-value" id="base-fare">₹${fare}</span></div>
        <div class="info-row"><span class="info-label">Reservation charge</span><span class="info-value">₹20</span></div>
        <div class="info-row"><span class="info-label" style="font-weight:700">Total Payable</span><span class="info-value text-primary fw-bold" id="total-fare">₹${fare + 20}</span></div>
      </div></div>
      <button class="btn btn-primary btn-block btn-lg" id="book-btn" onclick="submitBooking(${trainId},'${className}',${fare})">🎫 Confirm Booking</button>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
  renderPassengerForms(fare);
}

function renderPassengerForms(fare) {
  document.getElementById('passengers-form').innerHTML = state.bookingPassengers.map((p, i) => `
    <div style="background:var(--bg);border-radius:10px;padding:16px;margin-bottom:12px;border:1px solid var(--border)">
      <div class="flex-between mb-2">
        <strong style="font-size:0.9rem">Passenger ${i + 1}</strong>
        ${i > 0 ? `<button class="btn btn-sm" style="color:var(--danger)" onclick="removePassenger(${i})">Remove</button>` : ''}
      </div>
      <div class="form-row">
        <div class="form-group" style="margin:0"><label class="form-label">Full Name</label>
          <input class="form-control" value="${p.name}" oninput="updatePassenger(${i},'name',this.value)" placeholder="As per ID proof"/></div>
        <div class="form-group" style="margin:0"><label class="form-label">Age</label>
          <input class="form-control" type="number" value="${p.age}" min="1" max="120" oninput="updatePassenger(${i},'age',this.value)"/></div>
      </div>
      <div class="form-group mt-3" style="margin-bottom:0"><label class="form-label">Gender</label>
        <select class="form-control" onchange="updatePassenger(${i},'gender',this.value)">
          <option ${p.gender==='Male'?'selected':''}>Male</option>
          <option ${p.gender==='Female'?'selected':''}>Female</option>
          <option ${p.gender==='Other'?'selected':''}>Other</option>
        </select></div>
    </div>
  `).join('');
  updateFareSummary(fare);
}

function addPassenger() { if(state.bookingPassengers.length>=6){showToast('Max 6 passengers','error');return;} state.bookingPassengers.push({name:'',age:'',gender:'Male'}); renderPassengerForms(state.currentFare); }
function removePassenger(i) { state.bookingPassengers.splice(i,1); renderPassengerForms(state.currentFare); }
function updatePassenger(i,f,v) { state.bookingPassengers[i][f]=v; }
function updateFareSummary(fare) {
  state.currentFare=fare;
  const count=state.bookingPassengers.length;
  const pEl=document.getElementById('pax-count'); if(pEl) pEl.textContent=count;
  const bEl=document.getElementById('base-fare'); if(bEl) bEl.textContent=`₹${(fare*count).toLocaleString()}`;
  const tEl=document.getElementById('total-fare'); if(tEl) tEl.textContent=`₹${(fare*count+20).toLocaleString()}`;
}

async function submitBooking(trainId, className, fare) {
  const journeyDate=document.getElementById('journey-date').value;
  if(!journeyDate){showToast('Select journey date','error');return;}
  for(const p of state.bookingPassengers){if(!p.name||!p.age){showToast('Fill all passenger details','error');return;}}
  const btn=document.getElementById('book-btn');
  btn.textContent='⏳ Booking...'; btn.disabled=true;
  const data=await api('POST','/bookings',{train_id:trainId,journey_date:journeyDate,class_type:className,passengers:state.bookingPassengers},true);
  btn.textContent='🎫 Confirm Booking'; btn.disabled=false;
  if(!data.success){showToast(data.message,'error');return;}
  navigate('booking_confirm',{pnr:data.pnr,fare:data.total_fare});
}

function renderBookingConfirm({ pnr, fare }) {
  document.getElementById('app').innerHTML = `
    <section class="section" style="max-width:600px;text-align:center">
      <div style="font-size:5rem;margin-bottom:16px">🎉</div>
      <h2 style="font-size:1.8rem;font-weight:800;color:var(--success);margin-bottom:8px">Booking Confirmed!</h2>
      <p class="text-muted mb-4">Your ticket has been successfully booked.</p>
      <div class="card mb-4">
        <div class="card-body">
          <div class="text-muted text-sm mb-2">Your PNR Number</div>
          <div style="font-size:2.5rem;font-weight:800;letter-spacing:5px;color:var(--primary)">${pnr}</div>
          <div class="text-muted text-sm mt-2">Save this PNR to check booking status anytime</div>
          <hr class="divider"/>
          <div class="info-row"><span class="info-label">Amount Paid</span><span class="info-value text-success fw-bold">₹${fare.toLocaleString()}</span></div>
          <div class="info-row"><span class="info-label">Payment</span><span class="badge badge-success">Confirmed ✓</span></div>
        </div>
      </div>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-primary btn-lg" onclick="navigate('bookings')">📋 View Bookings</button>
        <button class="btn btn-secondary btn-lg" onclick="navigate('pnr')">🔍 PNR Status</button>
        <button class="btn btn-secondary btn-lg" onclick="navigate('home')">🏠 Home</button>
      </div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

// ====== PNR STATUS ======
function renderPNR() {
  document.getElementById('app').innerHTML = `
    <section class="section" style="max-width:750px">
      <h2 class="section-title">🔍 PNR Status</h2>
      <p class="section-sub">Enter your PNR number to check booking status</p>
      <div class="card mb-4"><div class="card-body">
        <div style="display:flex;gap:12px">
          <input class="form-control" id="pnr-input" placeholder="Enter 10-character PNR" style="text-transform:uppercase;font-size:1.1rem;letter-spacing:3px" onkeydown="if(event.key==='Enter')checkPNR()"/>
          <button class="btn btn-primary btn-lg" onclick="checkPNR()">Check</button>
        </div>
      </div></div>
      <div id="pnr-result"></div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

async function checkPNR() {
  const pnr=(document.getElementById('pnr-input')||{}).value?.trim().toUpperCase();
  if(!pnr||pnr.length<5){showToast('Enter valid PNR','error');return;}
  const res=document.getElementById('pnr-result');
  if(res) res.innerHTML='<div class="loading"><div class="spinner"></div> Checking PNR...</div>';
  const data=await api('GET',`/bookings/pnr/${pnr}`);
  if(!data.success){if(res)res.innerHTML=`<div class="empty-state"><div class="empty-icon">❌</div><h3>PNR Not Found</h3><p>No booking found for PNR: <strong>${pnr}</strong></p></div>`;return;}
  const b=data.booking;
  const statusColor=b.status==='confirmed'?'success':'danger';
  if(res) res.innerHTML=`
    <div class="pnr-result">
      <div class="pnr-header">
        <div class="pnr-badge">🎫 Booking Status</div>
        <div class="pnr-number">${b.pnr}</div>
        <div style="margin-top:8px;display:flex;gap:12px;flex-wrap:wrap;align-items:center">
          <span style="color:rgba(255,255,255,0.8);font-size:0.88rem">${b.train_number} — ${b.train_name}</span>
          <span class="badge badge-${statusColor}">${b.status.toUpperCase()}</span>
        </div>
      </div>
      <div class="card-body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">
          <div class="info-row"><span class="info-label">From</span><span class="info-value">${b.source}</span></div>
          <div class="info-row"><span class="info-label">To</span><span class="info-value">${b.destination}</span></div>
          <div class="info-row"><span class="info-label">Date</span><span class="info-value">${formatDate(b.journey_date)}</span></div>
          <div class="info-row"><span class="info-label">Class</span><span class="info-value">${b.class_type}</span></div>
          <div class="info-row"><span class="info-label">Departure</span><span class="info-value">${b.departure_time}</span></div>
          <div class="info-row"><span class="info-label">Total Fare</span><span class="info-value text-primary fw-bold">₹${b.total_fare}</span></div>
        </div>
        <h4 style="font-size:0.9rem;font-weight:700;margin-bottom:10px">Passenger Details</h4>
        <div class="table-container"><table>
          <thead><tr><th>#</th><th>Name</th><th>Age</th><th>Gender</th><th>Seat No.</th><th>Status</th></tr></thead>
          <tbody>${b.passengers.map((p,i)=>`<tr><td>${i+1}</td><td>${p.name}</td><td>${p.age}</td><td>${p.gender}</td><td><strong>${p.seat_number}</strong></td><td><span class="badge badge-${statusColor}">${b.status}</span></td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>
  `;
}

// ====== DASHBOARD ======
async function renderDashboard() {
  if(!state.user){navigate('login');return;}
  const data=await api('GET','/bookings/my-bookings',null,true);
  const bookings=data.bookings||[];
  const confirmed=bookings.filter(b=>b.status==='confirmed').length;
  const totalSpent=bookings.filter(b=>b.status==='confirmed').reduce((s,b)=>s+b.total_fare,0);
  document.getElementById('app').innerHTML=`
    <section class="section">
      <h2 class="section-title">Welcome, ${state.user.name}! 👋</h2>
      <p class="section-sub">Your travel dashboard</p>
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon red">🎫</div><div><div class="stat-value">${confirmed}</div><div class="stat-label">Active Bookings</div></div></div>
        <div class="stat-card"><div class="stat-icon blue">📋</div><div><div class="stat-value">${bookings.length}</div><div class="stat-label">Total Bookings</div></div></div>
        <div class="stat-card"><div class="stat-icon green">💰</div><div><div class="stat-value">₹${totalSpent.toLocaleString()}</div><div class="stat-label">Total Spent</div></div></div>
        <div class="stat-card"><div class="stat-icon amber">❌</div><div><div class="stat-value">${bookings.filter(b=>b.status==='cancelled').length}</div><div class="stat-label">Cancelled</div></div></div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:32px">
        <button class="btn btn-primary btn-lg" onclick="navigate('home')">🔍 Search Trains</button>
        <button class="btn btn-secondary btn-lg" onclick="navigate('bookings')">📋 My Bookings</button>
        <button class="btn btn-secondary btn-lg" onclick="navigate('live')">📡 Live Status</button>
        <button class="btn btn-secondary btn-lg" onclick="navigate('pnr')">🔍 PNR Status</button>
      </div>
      <h3 style="font-weight:700;margin-bottom:16px">Recent Bookings</h3>
      ${bookings.slice(0,5).length>0?`
        <div class="card"><div class="table-container"><table>
          <thead><tr><th>PNR</th><th>Train</th><th>Journey Date</th><th>Class</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody>${bookings.slice(0,5).map(b=>`
            <tr>
              <td><strong>${b.pnr}</strong></td>
              <td>${b.train_name}<br><small class="text-muted">${b.train_number}</small></td>
              <td>${formatDate(b.journey_date)}</td>
              <td><span class="badge badge-secondary">${b.class_type}</span></td>
              <td>₹${b.total_fare}</td>
              <td><span class="badge badge-${b.status==='confirmed'?'success':'danger'}">${b.status}</span></td>
              <td><button class="btn btn-sm btn-secondary" onclick="viewBookingDetails(${b.id})">View</button></td>
            </tr>
          `).join('')}</tbody>
        </table></div></div>
      `:`<div class="empty-state"><div class="empty-icon">🚂</div><h3>No bookings yet</h3><button class="btn btn-primary mt-3" onclick="navigate('home')">Book Now</button></div>`}
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

// ====== MY BOOKINGS ======
async function renderMyBookings() {
  if(!state.user){navigate('login');return;}
  const data=await api('GET','/bookings/my-bookings',null,true);
  const bookings=data.bookings||[];
  document.getElementById('app').innerHTML=`
    <section class="section">
      <div class="section-header">
        <div><h2 class="section-title">My Bookings</h2><p class="section-sub">${bookings.length} booking(s)</p></div>
      </div>
      ${bookings.length===0?`<div class="empty-state"><div class="empty-icon">🎫</div><h3>No bookings yet</h3><button class="btn btn-primary mt-3" onclick="navigate('home')">Book Now</button></div>`:
        bookings.map(b=>`
          <div class="train-card mb-3">
            <div class="train-card-header">
              <div><div class="train-number">${b.pnr}</div><div class="train-name">${b.train_name}</div></div>
              <span class="badge badge-${b.status==='confirmed'?'success':'danger'}">${b.status.toUpperCase()}</span>
            </div>
            <div class="train-card-body">
              <div class="train-route mb-2">
                <div class="route-station"><div class="route-time">${b.departure_time}</div><div class="route-name">${b.source}</div></div>
                <div class="route-line"><hr/><div class="route-duration">→</div><hr/></div>
                <div class="route-station"><div class="route-time">${b.arrival_time}</div><div class="route-name">${b.destination}</div></div>
              </div>
              <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px;font-size:0.88rem">
                <span>📅 ${formatDate(b.journey_date)}</span>
                <span>🪑 ${b.class_type}</span>
                <span>👥 ${b.total_passengers} pax</span>
                <span>💰 ₹${b.total_fare}</span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn btn-sm btn-secondary" onclick="viewBookingDetails(${b.id})">📋 Details</button>
                ${b.status==='confirmed'&&new Date(b.journey_date)>=new Date()?`<button class="btn btn-sm btn-danger" onclick="cancelBooking(${b.id})">❌ Cancel</button>`:''}
                <button class="btn btn-sm" style="background:var(--bg);border:1px solid var(--border)" onclick="navigate('live');setTimeout(()=>{document.getElementById('live-train-num').value='${b.train_number}';checkLiveStatus();},200)">📡 Live</button>
              </div>
            </div>
          </div>
        `).join('')}
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

async function viewBookingDetails(id) {
  const data=await api('GET',`/bookings/${id}`,null,true);
  if(!data.success){showToast('Failed to load','error');return;}
  const b=data.booking;
  openModal(`
    <div class="modal-header"><h3>Booking Details — ${b.pnr}</h3><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div class="modal-body">
      <div style="background:var(--secondary);color:white;padding:16px;border-radius:8px;margin-bottom:16px">
        <div style="font-size:0.78rem;opacity:0.7">PNR</div>
        <div style="font-size:1.5rem;font-weight:800;letter-spacing:3px">${b.pnr}</div>
        <div style="font-size:0.88rem;opacity:0.8;margin-top:4px">${b.train_number} — ${b.train_name}</div>
      </div>
      <div class="info-row"><span class="info-label">From</span><span class="info-value">${b.source}</span></div>
      <div class="info-row"><span class="info-label">To</span><span class="info-value">${b.destination}</span></div>
      <div class="info-row"><span class="info-label">Journey Date</span><span class="info-value">${formatDate(b.journey_date)}</span></div>
      <div class="info-row"><span class="info-label">Class</span><span class="info-value">${b.class_type}</span></div>
      <div class="info-row"><span class="info-label">Total Fare</span><span class="info-value text-primary fw-bold">₹${b.total_fare}</span></div>
      <div class="info-row"><span class="info-label">Status</span><span class="badge badge-${b.status==='confirmed'?'success':'danger'}">${b.status}</span></div>
      <h4 style="margin:16px 0 10px;font-size:0.9rem">Passengers</h4>
      <table style="width:100%;font-size:0.85rem;border-collapse:collapse">
        <thead><tr>${['Name','Age','Gender','Seat'].map(h=>`<th style="text-align:left;padding:6px;border-bottom:1px solid var(--border)">${h}</th>`).join('')}</tr></thead>
        <tbody>${b.passengers.map(p=>`<tr><td style="padding:6px">${p.name}</td><td>${p.age}</td><td>${p.gender}</td><td><strong>${p.seat_number}</strong></td></tr>`).join('')}</tbody>
      </table>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Close</button></div>
  `);
}

async function cancelBooking(id) {
  if(!confirm('Cancel this booking? Refund will be as per railway policy.'))return;
  const data=await api('PUT',`/bookings/cancel/${id}`,{},true);
  if(data.success){showToast(`Cancelled. Refund ₹${data.refund_amount} will be processed.`,'success');renderMyBookings();}
  else showToast(data.message,'error');
}

// ====== PROFILE ======
async function renderProfile() {
  if(!state.user){navigate('login');return;}
  const data=await api('GET','/auth/profile',null,true);
  const user=data.user||state.user;
  document.getElementById('app').innerHTML=`
    <section class="section" style="max-width:600px">
      <h2 class="section-title">My Profile</h2>
      <div class="card mb-3"><div class="card-body">
        <div style="display:flex;align-items:center;gap:20px;margin-bottom:24px">
          <div style="width:72px;height:72px;background:var(--primary);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2rem;font-weight:800;color:white">${user.name.charAt(0)}</div>
          <div><div style="font-size:1.3rem;font-weight:700">${user.name}</div><div class="text-muted">${user.email}</div><span class="badge ${user.role==='admin'?'badge-warning':'badge-info'} mt-1">${user.role}</span></div>
        </div>
        <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" id="p-name" value="${user.name}"/></div>
        <div class="form-group"><label class="form-label">Phone</label><input class="form-control" id="p-phone" value="${user.phone||''}"/></div>
        <div class="form-group"><label class="form-label">Email</label><input class="form-control" value="${user.email}" disabled/></div>
        <button class="btn btn-primary" onclick="saveProfile()">Save Changes</button>
      </div></div>
      <div class="card"><div class="card-body">
        <h3 style="font-size:1rem;font-weight:700;margin-bottom:16px">Change Password</h3>
        <div class="form-group"><label class="form-label">Current Password</label><input class="form-control" id="old-pass" type="password"/></div>
        <div class="form-group"><label class="form-label">New Password</label><input class="form-control" id="new-pass" type="password"/></div>
        <button class="btn btn-secondary" onclick="changePassword()">Update Password</button>
      </div></div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

async function saveProfile() {
  const name=document.getElementById('p-name').value;
  const phone=document.getElementById('p-phone').value;
  const data=await api('PUT','/auth/profile',{name,phone},true);
  if(data.success){showToast('Profile updated!','success');state.user.name=name;localStorage.setItem('rrs_user',JSON.stringify(state.user));updateNavUI();}
  else showToast(data.message,'error');
}

async function changePassword() {
  const oldPassword=document.getElementById('old-pass').value;
  const newPassword=document.getElementById('new-pass').value;
  if(!oldPassword||!newPassword){showToast('Fill both fields','error');return;}
  const data=await api('PUT','/auth/change-password',{oldPassword,newPassword},true);
  showToast(data.message,data.success?'success':'error');
}

// ====== ADMIN ======
async function renderAdmin() {
  if(!state.user||state.user.role!=='admin'){navigate('home');return;}
  const data=await api('GET','/admin/stats',null,true);
  const s=data.stats||{};
  const recent=data.recent_bookings||[];
  document.getElementById('app').innerHTML=`
    <section class="section">
      <h2 class="section-title">⚙️ Admin Dashboard</h2>
      <p class="section-sub">System overview & management</p>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon blue">👥</div><div><div class="stat-value">${s.total_users||0}</div><div class="stat-label">Total Users</div></div></div>
        <div class="stat-card"><div class="stat-icon red">🚂</div><div><div class="stat-value">${s.total_trains||0}</div><div class="stat-label">Active Trains</div></div></div>
        <div class="stat-card"><div class="stat-icon green">✅</div><div><div class="stat-value">${s.confirmed_bookings||0}</div><div class="stat-label">Confirmed</div></div></div>
        <div class="stat-card"><div class="stat-icon amber">💰</div><div><div class="stat-value">₹${(s.total_revenue||0).toLocaleString()}</div><div class="stat-label">Revenue</div></div></div>
        <div class="stat-card"><div class="stat-icon red">📅</div><div><div class="stat-value">${s.today_bookings||0}</div><div class="stat-label">Today's Bookings</div></div></div>
        <div class="stat-card"><div class="stat-icon blue">❌</div><div><div class="stat-value">${s.cancelled_bookings||0}</div><div class="stat-label">Cancellations</div></div></div>
      </div>
      <div class="tabs">
        <div class="tab active" onclick="adminTab(this,'admin-bookings')">Recent Bookings</div>
        <div class="tab" onclick="adminTab(this,'admin-users')">Users</div>
        <div class="tab" onclick="adminTab(this,'admin-trains-tab')">Trains</div>
      </div>
      <div id="admin-bookings">
        <div class="card"><div class="table-container"><table>
          <thead><tr><th>PNR</th><th>User</th><th>Train</th><th>Date</th><th>Fare</th><th>Status</th></tr></thead>
          <tbody>${recent.map(b=>`<tr><td><strong>${b.pnr}</strong></td><td>${b.user_name}</td><td>${b.train_number}<br><small>${b.train_name}</small></td><td>${formatDate(b.journey_date)}</td><td>₹${b.total_fare}</td><td><span class="badge badge-${b.status==='confirmed'?'success':'danger'}">${b.status}</span></td></tr>`).join('')}</tbody>
        </table></div></div>
      </div>
      <div id="admin-users" class="hidden"></div>
      <div id="admin-trains-tab" class="hidden"></div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

function adminTab(el,target) {
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active')); el.classList.add('active');
  ['admin-bookings','admin-users','admin-trains-tab'].forEach(t=>document.getElementById(t).classList.add('hidden'));
  document.getElementById(target).classList.remove('hidden');
  if(target==='admin-users') loadAdminUsers();
  if(target==='admin-trains-tab') loadAdminTrains();
}

async function loadAdminUsers() {
  const data=await api('GET','/admin/users',null,true);
  const users=data.users||[];
  document.getElementById('admin-users').innerHTML=`
    <div class="card"><div class="table-container"><table>
      <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
      <tbody>${users.map(u=>`<tr><td>${u.id}</td><td>${u.name}</td><td>${u.email}</td><td>${u.phone||'—'}</td><td><span class="badge ${u.role==='admin'?'badge-warning':'badge-info'}">${u.role}</span></td><td>${formatDate(u.created_at)}</td><td>${u.role!=='admin'?`<button class="btn btn-sm btn-danger" onclick="deleteUser(${u.id})">Delete</button>`:''}</td></tr>`).join('')}</tbody>
    </table></div></div>
  `;
}

async function loadAdminTrains() {
  const data=await api('GET','/trains');
  const trains=data.trains||[];
  document.getElementById('admin-trains-tab').innerHTML=`
    <div class="mb-3" style="text-align:right"><button class="btn btn-primary" onclick="showAddTrainModal()">+ Add Train</button></div>
    <div class="card"><div class="table-container"><table>
      <thead><tr><th>Number</th><th>Name</th><th>Route</th><th>Timings</th><th>Avail Seats</th><th>Min Fare</th><th>Actions</th></tr></thead>
      <tbody>${trains.map(t=>`
        <tr>
          <td><strong>${t.train_number}</strong></td>
          <td>${t.train_name}</td>
          <td>${t.source}<br><small class="text-muted">→ ${t.destination}</small></td>
          <td>${t.departure_time} – ${t.arrival_time}</td>
          <td><span class="badge ${t.available_seats>100?'badge-success':t.available_seats>20?'badge-warning':'badge-danger'}">${t.available_seats}</span></td>
          <td>₹${Math.min(...[t.fare_sleeper,t.fare_ac3,t.fare_ac2,t.fare_ac1].filter(f=>f>0)).toLocaleString()}</td>
          <td><button class="btn btn-sm btn-danger" onclick="removeTrain(${t.id})">Remove</button></td>
        </tr>
      `).join('')}</tbody>
    </table></div></div>
  `;
}

async function deleteUser(id) { if(!confirm('Delete user?'))return; const data=await api('DELETE',`/admin/users/${id}`,null,true); showToast(data.message,data.success?'success':'error'); loadAdminUsers(); }
async function removeTrain(id) { if(!confirm('Remove train?'))return; const data=await api('DELETE',`/trains/${id}`,null,true); showToast(data.message,data.success?'success':'error'); loadAdminTrains(); }

function showAddTrainModal() {
  openModal(`
    <div class="modal-header"><h3>Add New Train</h3><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div class="modal-body">
      <div class="form-row"><div class="form-group"><label class="form-label">Train Number</label><input class="form-control" id="nt-num" placeholder="e.g. 12345"/></div><div class="form-group"><label class="form-label">Train Name</label><input class="form-control" id="nt-name"/></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">From</label><input class="form-control" id="nt-src"/></div><div class="form-group"><label class="form-label">To</label><input class="form-control" id="nt-dst"/></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">Departure</label><input class="form-control" id="nt-dep" type="time"/></div><div class="form-group"><label class="form-label">Arrival</label><input class="form-control" id="nt-arr" type="time"/></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">Total Seats</label><input class="form-control" id="nt-seats" type="number" placeholder="600"/></div><div class="form-group"><label class="form-label">Distance (km)</label><input class="form-control" id="nt-dist" type="number"/></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">Sleeper Fare</label><input class="form-control" id="nt-sl" type="number"/></div><div class="form-group"><label class="form-label">3AC Fare</label><input class="form-control" id="nt-3a" type="number"/></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">2AC Fare</label><input class="form-control" id="nt-2a" type="number"/></div><div class="form-group"><label class="form-label">1AC Fare</label><input class="form-control" id="nt-1a" type="number"/></div></div>
      <div class="form-group"><label class="form-label">Days (e.g. Mon,Tue,Wed)</label><input class="form-control" id="nt-days" placeholder="Mon,Tue,Wed,Thu,Fri,Sat,Sun"/></div>
    </div>
    <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="addTrain()">Add Train</button></div>
  `);
}

async function addTrain() {
  const body={train_number:document.getElementById('nt-num').value,train_name:document.getElementById('nt-name').value,source:document.getElementById('nt-src').value,destination:document.getElementById('nt-dst').value,departure_time:document.getElementById('nt-dep').value,arrival_time:document.getElementById('nt-arr').value,total_seats:+document.getElementById('nt-seats').value,distance_km:+document.getElementById('nt-dist').value,fare_sleeper:+document.getElementById('nt-sl').value,fare_ac3:+document.getElementById('nt-3a').value,fare_ac2:+document.getElementById('nt-2a').value,fare_ac1:+document.getElementById('nt-1a').value,days_of_run:document.getElementById('nt-days').value};
  const data=await api('POST','/trains',body,true);
  closeModal(); showToast(data.message,data.success?'success':'error');
  if(data.success) loadAdminTrains();
}

// ====== CONTACT ======
function renderContact() {
  document.getElementById('app').innerHTML=`
    <section class="section" style="max-width:700px">
      <h2 class="section-title">Contact Us</h2>
      <div class="features-grid mb-4">
        <div class="feature-card"><div class="feature-icon">📞</div><div class="feature-title">Phone</div><div class="feature-desc">1800-889-1111 (Toll-free)<br>Available 24/7</div></div>
        <div class="feature-card"><div class="feature-icon">📧</div><div class="feature-title">Email</div><div class="feature-desc">support@indiarail.com</div></div>
        <div class="feature-card"><div class="feature-icon">💬</div><div class="feature-title">Live Chat</div><div class="feature-desc">Mon–Sat, 8AM–10PM</div></div>
      </div>
      <div class="card"><div class="card-body">
        <h3 style="font-size:1rem;font-weight:700;margin-bottom:16px">Send a Message</h3>
        <div class="form-row"><div class="form-group"><label class="form-label">Name</label><input class="form-control" placeholder="Your name"/></div><div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email"/></div></div>
        <div class="form-group"><label class="form-label">Message</label><textarea class="form-control" rows="4"></textarea></div>
        <button class="btn btn-primary" onclick="showToast('Message sent!','success')">Send Message</button>
      </div></div>
    </section>
    <footer><p>&copy; 2026 <span>IndiaRail Express</span></p></footer>
  `;
}

// ====== HELPERS ======
function formatDate(d) { if(!d)return''; return new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }
function calcDuration(dep,arr) {
  const [dh,dm]=dep.split(':').map(Number);
  let [ah,am]=arr.split(':').map(Number);
  let diff=(ah*60+am)-(dh*60+dm);
  if(diff<0)diff+=24*60;
  return `${Math.floor(diff/60)}h ${diff%60}m`;
}
function calcMins(dep,arr) {
  const [dh,dm]=dep.split(':').map(Number);
  let [ah,am]=arr.split(':').map(Number);
  let diff=(ah*60+am)-(dh*60+dm);
  if(diff<0)diff+=24*60; return diff;
}
