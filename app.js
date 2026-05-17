/* ── PrintIt — app.js ──────────────────────────────────────────────────────── */
'use strict';

// ── LocalStorage helpers ──────────────────────────────────────────────────────
const LS = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  del: k => localStorage.removeItem(k),
};

// ── Theme ─────────────────────────────────────────────────────────────────────
function initTheme() {
  const t = LS.get('printit_theme') || 'light';
  document.documentElement.setAttribute('data-theme', t);
  updateThemeIcon(t);
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  LS.set('printit_theme', next);
  updateThemeIcon(next);
}
function updateThemeIcon(t) {
  document.querySelectorAll('.theme-toggle').forEach(b => b.textContent = t === 'dark' ? '☀️' : '🌙');
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info', duration = 3500) {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => {
    t.classList.add('hide');
    setTimeout(() => t.remove(), 350);
  }, duration);
}

// ── Auth ──────────────────────────────────────────────────────────────────────
function getUsers() { return LS.get('printit_users') || []; }
function saveUsers(u) { LS.set('printit_users', u); }
function getSession() { return LS.get('printit_session'); }
function setSession(u) { LS.set('printit_session', u); }
function clearSession() { LS.del('printit_session'); }
function isLoggedIn() { return !!getSession(); }

function requireAuth(page) {
  const open = ['landing', 'login', 'register'];
  if (!open.includes(page) && !isLoggedIn()) { showPage('login'); return false; }
  return true;
}

// ── Router ────────────────────────────────────────────────────────────────────
const PAGES = ['landing', 'login', 'register', 'home', 'order', 'shop', 'tracker', 'printbot', 'profile'];

function showPage(name) {
  if (!requireAuth(name)) return;
  PAGES.forEach(p => {
    const el = document.getElementById(`page-${p}`);
    if (el) el.classList.toggle('hidden', p !== name);
  });
  updateNav(name);
  if (name === 'landing') renderLandingNav();
  else renderAppNav();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateNav(active) {
  document.querySelectorAll('.navbar-link[data-page]').forEach(el => {
    el.classList.toggle('active', el.dataset.page === active);
  });
}

// ── Nav render ────────────────────────────────────────────────────────────────
function renderLandingNav() {
  const r = document.getElementById('nav-right');
  if (!r) return;
  r.innerHTML = `
    <button class="theme-toggle" onclick="toggleTheme()" title="Toggle theme">🌙</button>
    <button class="btn btn-secondary btn-sm" onclick="showPage('login')">Login</button>
    <button class="btn btn-primary btn-sm" onclick="showPage('register')">Register</button>`;
  updateThemeIcon(LS.get('printit_theme') || 'light');
}

function renderAppNav() {
  const sess = getSession();
  if (!sess) return;
  const initials = sess.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const cart = LS.get('printit_cart') || {};
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const r = document.getElementById('nav-right');
  if (!r) return;
  r.innerHTML = `
    <button class="theme-toggle" onclick="toggleTheme()" title="Toggle theme">🌙</button>
    <button class="cart-btn" onclick="toggleCartDrawer()" title="Cart">
      🛒${count > 0 ? `<span class="cart-badge">${count}</span>` : ''}
    </button>
    <button class="btn btn-primary btn-sm" onclick="showPage('order')">New Order</button>
    <div class="avatar-wrap" id="avatar-wrap">
      <button class="avatar-btn" onclick="toggleDropdown()" title="${sess.name}">${initials}</button>
    </div>`;
  updateThemeIcon(LS.get('printit_theme') || 'light');
}

function toggleDropdown() {
  const wrap = document.getElementById('avatar-wrap');
  if (!wrap) return;
  const existing = wrap.querySelector('.dropdown');
  if (existing) { existing.remove(); return; }
  const sess = getSession();
  const d = document.createElement('div');
  d.className = 'dropdown';
  d.innerHTML = `
    <div style="padding:.6rem .9rem .3rem;font-size:.78rem;color:var(--text2);font-weight:600">${sess.name}</div>
    <div style="padding:.2rem .9rem .6rem;font-size:.78rem;color:var(--text2)">${sess.email}</div>
    <div class="dropdown-divider"></div>
    <button class="dropdown-item" onclick="showPage('profile');closeDropdown()">👤 My Profile</button>
    <button class="dropdown-item" onclick="showPage('tracker');closeDropdown()">📦 My Orders</button>
    <button class="dropdown-item" onclick="toggleWishlistDrawer();closeDropdown()">❤️ Wishlist</button>
    <div class="dropdown-divider"></div>
    <button class="dropdown-item danger" onclick="logout()">🚪 Logout</button>`;
  wrap.appendChild(d);
  setTimeout(() => document.addEventListener('click', closeDropdownOutside), 10);
}

function closeDropdown() {
  const d = document.querySelector('.dropdown');
  if (d) d.remove();
  document.removeEventListener('click', closeDropdownOutside);
}

function closeDropdownOutside(e) {
  if (!e.target.closest('#avatar-wrap')) closeDropdown();
}

function logout() {
  clearSession();
  showToast('Logged out. Come back soon! 👋', 'info');
  showPage('landing');
}

// ── Validation helpers ────────────────────────────────────────────────────────
const validators = {
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  studentId: v => /^[a-zA-Z0-9]+$/.test(v) && v.length >= 4,
  phone: v => /^[6-9]\d{9}$/.test(v),
  password: v => v.length >= 6,
};

function setFieldError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('error');
  let err = el.parentElement.querySelector('.form-error');
  if (!err) { err = document.createElement('div'); err.className = 'form-error'; el.parentElement.appendChild(err); }
  err.textContent = msg;
}

function clearFieldError(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('error');
  const err = el.parentElement.querySelector('.form-error');
  if (err) err.textContent = '';
}

function clearAllErrors(ids) { ids.forEach(clearFieldError); }

// ── Register ──────────────────────────────────────────────────────────────────
function handleRegister(e) {
  e.preventDefault();
  const fields = ['reg-name', 'reg-email', 'reg-sid', 'reg-phone', 'reg-pw', 'reg-cpw'];
  clearAllErrors(fields);
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const sid = document.getElementById('reg-sid').value.trim();
  const hostel = document.getElementById('reg-hostel').value;
  const phone = document.getElementById('reg-phone').value.trim();
  const pw = document.getElementById('reg-pw').value;
  const cpw = document.getElementById('reg-cpw').value;
  let valid = true;
  if (!name) { setFieldError('reg-name', 'Full name is required'); valid = false; }
  if (!validators.email(email)) { setFieldError('reg-email', 'Enter a valid email address'); valid = false; }
  if (!validators.studentId(sid)) { setFieldError('reg-sid', 'Student ID must be alphanumeric, min 4 chars'); valid = false; }
  if (!validators.phone(phone)) { setFieldError('reg-phone', 'Enter a valid 10-digit Indian mobile number'); valid = false; }
  if (!validators.password(pw)) { setFieldError('reg-pw', 'Password must be at least 6 characters'); valid = false; }
  if (pw !== cpw) { setFieldError('reg-cpw', 'Passwords do not match'); valid = false; }
  if (!valid) return;
  const users = getUsers();
  if (users.find(u => u.email === email)) { setFieldError('reg-email', 'Email already registered'); return; }
  if (users.find(u => u.studentId === sid)) { setFieldError('reg-sid', 'Student ID already registered'); return; }
  users.push({ id: Date.now().toString(), name, email, studentId: sid, hostel, phone, password: pw });
  saveUsers(users);
  showToast('Registration successful! Welcome aboard 🎉', 'success');
  setTimeout(() => showPage('login'), 800);
}

// ── Login ─────────────────────────────────────────────────────────────────────
function handleLogin(e) {
  e.preventDefault();
  clearAllErrors(['login-email', 'login-pw']);
  const email = document.getElementById('login-email').value.trim();
  const pw = document.getElementById('login-pw').value;
  const remember = document.getElementById('login-remember')?.checked;
  if (!email || !pw) { setFieldError('login-email', 'Please enter your email'); return; }
  const users = getUsers();
  const user = users.find(u => u.email === email && u.password === pw);
  if (!user) {
    ['login-email', 'login-pw'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.add('error'); el.style.animation = 'none'; requestAnimationFrame(() => { el.style.animation = 'shake .4s'; }); }
    });
    setFieldError('login-pw', 'Invalid email or password. Try again!');
    return;
  }
  if (remember) LS.set('printit_remember_email', email);
  setSession({ userId: user.id, name: user.name, email: user.email, hostel: user.hostel });
  showToast(`Welcome back, ${user.name.split(' ')[0]}! 🎉`, 'success');
  setTimeout(() => showPage('home'), 600);
}

// ── Password strength ─────────────────────────────────────────────────────────
function checkPwStrength(val) {
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
  if (/\d/.test(val) && /[^a-zA-Z0-9]/.test(val)) score++;
  const bar = document.getElementById('pw-strength-bar');
  const lbl = document.getElementById('pw-strength-lbl');
  if (!bar || !lbl || !val) { if (bar) bar.removeAttribute('data-level'); if (lbl) lbl.removeAttribute('data-level'); return; }
  const level = Math.min(score + 1, 3);
  const labels = ['', 'Weak', 'Medium', 'Strong'];
  bar.setAttribute('data-level', level);
  lbl.setAttribute('data-level', level);
  lbl.textContent = labels[level];
}

// ── Forgot password ───────────────────────────────────────────────────────────
function forgotPassword() {
  showToast('Reset link sent! Check your college email 📩', 'info', 4000);
}

// ── Mobile nav ────────────────────────────────────────────────────────────────
function openMobileNav() {
  const nav = document.getElementById('mobile-nav');
  if (nav) nav.classList.remove('hidden');
}
function closeMobileNav() {
  const nav = document.getElementById('mobile-nav');
  if (nav) nav.classList.add('hidden');
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  const remembered = LS.get('printit_remember_email');
  if (remembered) {
    const el = document.getElementById('login-email');
    if (el) { el.value = remembered; const cb = document.getElementById('login-remember'); if (cb) cb.checked = true; }
  }
  if (isLoggedIn()) showPage('home');
  else showPage('landing');

  // pw strength listener
  const pwEl = document.getElementById('reg-pw');
  if (pwEl) pwEl.addEventListener('input', e => checkPwStrength(e.target.value));

  // close mobile nav on outside click
  const mobileNav = document.getElementById('mobile-nav');
  if (mobileNav) mobileNav.addEventListener('click', e => { if (e.target === mobileNav) closeMobileNav(); });
});


// ── DATA & STATE ──────────────────────────────────────────────────────────────
const STATIONERY_ITEMS = [
  { id: 's1', emoji: '📓', name: 'Spiral Notebook 200pg', price: 55, cat: 'paper', desc: 'Premium 70GSM paper', stock: 'in' },
  { id: 's2', emoji: '📒', name: 'A4 Ruled Notepad 100pg', price: 30, cat: 'paper', desc: 'Perfect for lectures', stock: 'in' },
  { id: 's3', emoji: '🖊️', name: 'Ballpoint Pens ×5', price: 25, cat: 'writing', desc: 'Smooth blue ink', stock: 'in' },
  { id: 's4', emoji: '✏️', name: 'Pencil Set ×12', price: 40, cat: 'writing', desc: 'HB lead with erasers', stock: 'low' },
  { id: 's5', emoji: '📐', name: 'Geometry Box', price: 85, cat: 'geom', desc: 'Complete mathematical set', stock: 'in' },
  { id: 's6', emoji: '🖍️', name: 'Highlighters ×4', price: 60, cat: 'writing', desc: 'Neon assorted colors', stock: 'in' },
  { id: 's7', emoji: '📎', name: 'Binder Clips ×12', price: 20, cat: 'org', desc: 'Assorted sizes', stock: 'in' },
  { id: 's8', emoji: '🗂️', name: 'Index Dividers', price: 35, cat: 'org', desc: '5-tab colored dividers', stock: 'in' },
  { id: 's9', emoji: '📏', name: '30cm Ruler', price: 15, cat: 'geom', desc: 'Clear plastic ruler', stock: 'in' },
  { id: 's10', emoji: '🔵', name: 'Correction Pen', price: 18, cat: 'writing', desc: 'Quick dry fluid', stock: 'low' },
  { id: 's11', emoji: '🗒️', name: 'Sticky Notes 3 pads', price: 45, cat: 'org', desc: '3x3 inch, yellow', stock: 'in' },
  { id: 's12', emoji: '📌', name: 'Pushpin Set 50pc', price: 22, cat: 'org', desc: 'Corkboard ready', stock: 'in' }
];

const BINDING_PRICES = { none: 0, staple: 5, spiral: 30, hardcover: 80 };
const PRINT_RATES = { bw: 1.5, color: 8 };

let orderState = {
  step: 1,
  files: [],
  printOptions: { type: 'bw', sides: 'single', copies: 1, size: 'A4', binding: 'none' },
  stationery: {}, // id: qty
  delivery: { mode: '', slot: '', hostel: '', room: '', note: '' },
  promo: { code: '', discount: 0, type: '' },
  totals: { print: 0, bind: 0, stat: 0, delivery: 0, sub: 0, final: 0 }
};

// Override showPage to handle dashboard init
const originalShowPage = showPage;
showPage = function(name) {
  originalShowPage(name);
  if (name === 'home') renderHomeDashboard();
  if (name === 'order') initOrderFlow();
};

// ── HOME DASHBOARD ────────────────────────────────────────────────────────────
function renderHomeDashboard() {
  const sess = getSession();
  if (!sess) return;
  const welcome = document.getElementById('dash-welcome');
  if (welcome) welcome.textContent = `Hey ${sess.name.split(' ')[0]} 👋 Ready to print?`;
  renderRecentOrders();
}


async function renderRecentOrders() {
  const list = document.getElementById('recent-orders-list');
  if (!list) return;
  const sess = getSession();
  
  try {
    const orders = LS.get('my_orders') || [];
    
    if (orders.length === 0) {
      list.innerHTML = `
        <div class="card text-center" style="padding: 3rem 1rem">
          <p class="text-muted mb-2">No orders yet. Let's fix that! 🖨️</p>
          <button class="btn btn-primary" onclick="showPage('order')">Place First Order →</button>
        </div>`;
      return;
    }
    
    const recent = orders.slice(0, 3);
    list.innerHTML = recent.map(o => `
      <div class="order-row">
        <div class="order-row-info">
          <h4>${o.orderId}</h4>
          <p>${new Date(o.createdAt).toLocaleDateString()} • ₹${o.payment ? o.payment.total : 0}</p>
        </div>
        <div style="display:flex; align-items:center; gap: 1rem;">
          <span class="status-badge ${o.status}">${o.status.toUpperCase()}</span>
          <button class="btn btn-ghost btn-sm hidden sm:inline-flex" onclick="document.getElementById('track-id-input').value='${o.orderId}'; showPage('tracker');">Track</button>
          <button class="btn btn-secondary btn-sm" onclick="reorder('${o.orderId}')">Reorder ⚡</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<div class="text-error">no recent orders</div>';
  }
}

// ── ORDER FLOW INIT ───────────────────────────────────────────────────────────
function initOrderFlow() {
  const overlay = document.getElementById('order-success-overlay');
  if (overlay) overlay.classList.add('hidden');

  const payBtn = document.getElementById('btn-pay');
  if (payBtn) {
    payBtn.disabled = false;
    payBtn.innerHTML = 'Pay <span id="pay-btn-amt">₹0</span>';
  }
  
  const saved = LS.get('printit_current_order');
  if (saved) {
    orderState = saved;
    // Don't save files in localStorage, they need to be re-uploaded
    orderState.files = []; 
  } else {
    orderState = {
      step: 1,
      files: [],
      printOptions: { type: 'bw', sides: 'single', copies: 1, size: 'A4', binding: 'none' },
      stationery: {}, // id: qty
      delivery: { mode: '', slot: '', hostel: '', note: '' },
      promo: { code: '', discount: 0, type: '' },
      totals: { print: 0, bind: 0, stat: 0, delivery: 0, sub: 0, final: 0 }
    };
  }
  
  // Render views based on state
  renderFileList();
  document.querySelectorAll('.toggle-card').forEach(c => c.classList.toggle('active', c.dataset.type === orderState.printOptions.type));
  document.querySelectorAll('.pill-selector .pill').forEach(p => {
    if (p.dataset.side) p.classList.toggle('active', p.dataset.side === orderState.printOptions.sides);
    if (p.dataset.size) p.classList.toggle('active', p.dataset.size === orderState.printOptions.size);
  });
  document.getElementById('copies-input').value = orderState.printOptions.copies;
  document.querySelectorAll('.binding-card').forEach(c => c.classList.toggle('active', c.dataset.bind === orderState.printOptions.binding));
  
  renderStationeryGrid();
  updateLiveCost();
  
  if(orderState.delivery.mode) {
    selectDeliveryMode(orderState.delivery.mode, true);
  }
  renderSlots();
  
  goToStep(orderState.step || 1);
}

function saveOrderState() {
  const stateToSave = { ...orderState, files: [] }; // don't serialize files
  LS.set('printit_current_order', stateToSave);
}

// ── STEPPER LOGIC ─────────────────────────────────────────────────────────────
function goToStep(s) {
  if (s > 1 && orderState.files.length === 0) {
    showToast('Please upload a file first', 'error');
    return;
  }
  orderState.step = s;
  saveOrderState();
  
  // Update stepper UI
  document.querySelectorAll('.step').forEach((el, idx) => {
    const stepNum = idx + 1;
    el.classList.remove('active', 'completed');
    if (stepNum < s) el.classList.add('completed');
    if (stepNum === s) el.classList.add('active');
  });
  document.querySelectorAll('.step-line').forEach((el, idx) => {
    el.classList.toggle('completed', idx < s - 1);
  });
  
  // Update views
  document.querySelectorAll('.order-step').forEach(el => el.classList.add('hidden'));
  document.getElementById(`step-${s}`).classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  if (s === 5) renderSummary();
}

function nextStep(current) {
  if (current === 1 && orderState.files.length === 0) {
    showToast('Upload at least one file', 'error');
    return;
  }
  if (current === 4) {
    if (!orderState.delivery.mode) {
      showToast('Select a delivery mode', 'error'); return;
    }
    if (orderState.delivery.mode === 'pickup' && !orderState.delivery.slot) {
      showToast('Select a pickup slot', 'error'); return;
    }
    if (orderState.delivery.mode === 'hostel') {
      const h = document.getElementById('order-hostel').value;
      if (!h) { showToast('Hostel name required', 'error'); return; }
      if (!orderState.delivery.slot) { showToast('Select a delivery window', 'error'); return; }
      orderState.delivery.hostel = h;
      orderState.delivery.note = document.getElementById('order-note').value;
    }
  }
  goToStep(current + 1);
}

// ── STEP 1: UPLOAD ────────────────────────────────────────────────────────────
function handleDragOver(e) { e.preventDefault(); document.getElementById('upload-zone').classList.add('dragover'); }
function handleDragLeave(e) { e.preventDefault(); document.getElementById('upload-zone').classList.remove('dragover'); }
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.remove('dragover');
  processFiles(e.dataTransfer.files);
}
function handleFileSelect(e) { processFiles(e.target.files); }

function processFiles(files) {
  const validExts = ['pdf', 'doc', 'docx'];
  for (let f of files) {
    const ext = f.name.split('.').pop().toLowerCase();
    if (!validExts.includes(ext)) {
      showToast(`Invalid file type: ${f.name}`, 'error');
      continue;
    }
    orderState.files.push({
      name: f.name,
      size: (f.size / 1024 / 1024).toFixed(2) + ' MB',
      pages: Math.floor(Math.random() * 36) + 5 // mock pages 5-40
    });
  }
  renderFileList();
  updateLiveCost();
}

function renderFileList() {
  const list = document.getElementById('file-list');
  list.innerHTML = orderState.files.map((f, idx) => `
    <div class="file-card">
      <div class="file-card-info">
        <span class="file-card-name">📄 ${f.name}</span>
        <span class="file-card-meta">${f.pages} pages • ${f.size}</span>
      </div>
      <button class="file-remove" onclick="removeFile(${idx})">✕</button>
    </div>
  `).join('');
}
function removeFile(idx) {
  orderState.files.splice(idx, 1);
  renderFileList();
  updateLiveCost();
}

// ── STEP 2: PRINT OPTIONS ─────────────────────────────────────────────────────
function selectPrintType(t) {
  orderState.printOptions.type = t;
  document.querySelectorAll('.toggle-card').forEach(c => c.classList.toggle('active', c.dataset.type === t));
  updateLiveCost();
}
function selectSides(s) {
  orderState.printOptions.sides = s;
  document.querySelectorAll('.pill-selector .pill[data-side]').forEach(p => p.classList.toggle('active', p.dataset.side === s));
  updateLiveCost();
}
function selectPaperSize(s) {
  orderState.printOptions.size = s;
  document.querySelectorAll('.pill-selector .pill[data-size]').forEach(p => p.classList.toggle('active', p.dataset.size === s));
}
function updateCopies(d) {
  let c = orderState.printOptions.copies + d;
  if (c >= 1 && c <= 10) {
    orderState.printOptions.copies = c;
    document.getElementById('copies-input').value = c;
    updateLiveCost();
  }
}
function selectBinding(b) {
  orderState.printOptions.binding = b;
  document.querySelectorAll('.binding-card').forEach(c => c.classList.toggle('active', c.dataset.bind === b));
  updateLiveCost();
}

function updateLiveCost() {
  let totalPages = orderState.files.reduce((sum, f) => sum + f.pages, 0);
  if (orderState.printOptions.sides === 'double') totalPages = Math.ceil(totalPages / 2);
  const printCost = totalPages * PRINT_RATES[orderState.printOptions.type] * orderState.printOptions.copies;
  const bindCost = BINDING_PRICES[orderState.printOptions.binding] * orderState.printOptions.copies;
  
  orderState.totals.print = printCost;
  orderState.totals.bind = bindCost;
  
  const total = printCost + bindCost;
  
  // animate counter
  const el = document.getElementById('print-subtotal');
  if (el) {
    el.style.transform = 'scale(1.1)';
    el.textContent = `₹${total.toFixed(2)}`;
    setTimeout(() => el.style.transform = 'scale(1)', 200);
  }
  saveOrderState();
}

// ── STEP 3: STATIONERY ────────────────────────────────────────────────────────
function renderStationeryGrid() {
  const grid = document.getElementById('stationery-grid');
  if (!grid) return;
  grid.innerHTML = STATIONERY_ITEMS.map(i => {
    const qty = orderState.stationery[i.id] || 0;
    return `
    <div class="stat-card">
      <div class="stat-icon">${i.emoji}</div>
      <div class="stat-name">${i.name}</div>
      <div class="stat-price">₹${i.price}</div>
      <div class="stat-actions">
        <button class="stat-btn" onclick="updateStatQty('${i.id}', -1)">-</button>
        <div class="stat-qty" id="qty-${i.id}">${qty}</div>
        <button class="stat-btn" onclick="updateStatQty('${i.id}', 1)">+</button>
      </div>
    </div>
  `}).join('');
  updateStatCost();
}

function updateStatQty(id, delta) {
  let q = (orderState.stationery[id] || 0) + delta;
  if (q < 0) q = 0;
  orderState.stationery[id] = q;
  document.getElementById(`qty-${id}`).textContent = q;
  updateStatCost();
}

function updateStatCost() {
  let cost = 0;
  Object.keys(orderState.stationery).forEach(id => {
    const item = STATIONERY_ITEMS.find(i => i.id === id);
    if (item) cost += item.price * orderState.stationery[id];
  });
  orderState.totals.stat = cost;
  
  const el = document.getElementById('stat-subtotal');
  if (el) {
    el.style.transform = 'scale(1.1)';
    el.textContent = `₹${cost}`;
    setTimeout(() => el.style.transform = 'scale(1)', 200);
  }
  saveOrderState();
}

// ── STEP 4: DELIVERY ──────────────────────────────────────────────────────────
function selectDeliveryMode(m, skipSave=false) {
  orderState.delivery.mode = m;
  if(!skipSave) { orderState.delivery.slot = ''; }
  
  document.querySelectorAll('.delivery-mode-card').forEach(c => c.classList.toggle('active', c.dataset.mode === m));
  document.getElementById('pickup-options').classList.toggle('hidden', m !== 'pickup');
  document.getElementById('hostel-options').classList.toggle('hidden', m !== 'hostel');
  
  if (m === 'hostel' && !document.getElementById('order-hostel').value) {
    const sess = getSession();
    if (sess && sess.hostel) document.getElementById('order-hostel').value = sess.hostel;
  }
  
  renderSlots();
  if(!skipSave) saveOrderState();
}

function renderSlots() {
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat'];
  const times = ['Morning', 'Afternoon', 'Evening'];
  // Mock full slots
  const full = ['Mon-Morning', 'Wed-Afternoon', 'Fri-Morning', 'Sat-Evening'];
  
  const gridHtml = days.map(d => `
    <div class="slot-col">
      <div class="slot-day">${d}</div>
      ${times.map(t => {
        const id = `${d}-${t}`;
        const isFull = full.includes(id);
        const isActive = orderState.delivery.slot === id;
        return `<button class="slot-btn ${isFull?'disabled':''} ${isActive?'active':''}" 
                  ${isFull?'disabled':''} onclick="selectSlot('${id}')">${t}</button>`;
      }).join('')}
    </div>
  `).join('');
  
  const mode = orderState.delivery.mode;
  if(mode === 'pickup') {
    document.getElementById('pickup-slot-grid').innerHTML = gridHtml;
  } else if (mode === 'hostel') {
    document.getElementById('delivery-slot-grid').innerHTML = gridHtml;
  }
}

function selectSlot(id) {
  orderState.delivery.slot = id;
  renderSlots();
  saveOrderState();
}

// ── STEP 5: SUMMARY ───────────────────────────────────────────────────────────
function renderSummary() {
  const s = orderState;
  
  // Printing
  let tPages = s.files.reduce((sum, f) => sum + f.pages, 0);
  if (s.printOptions.sides === 'double') tPages = Math.ceil(tPages / 2);
  const typeLabel = s.printOptions.type === 'bw' ? 'B/W' : 'Color';
  const pr = PRINT_RATES[s.printOptions.type];
  document.getElementById('sum-printing-lines').innerHTML = `
    <div>${tPages} effective pages × ₹${pr} × ${s.printOptions.copies} copies</div>
    <div class="text-right text-accent fw-700">₹${s.totals.print.toFixed(2)}</div>
    ${BINDING_PRICES[s.printOptions.binding] > 0 ? `
      <div class="mt-1">Binding (${s.printOptions.binding}) × ${s.printOptions.copies}</div>
      <div class="text-right text-accent fw-700">₹${s.totals.bind.toFixed(2)}</div>
    `: ''}
  `;
  
  // Stationery
  let statLines = [];
  Object.keys(s.stationery).forEach(id => {
    if (s.stationery[id] > 0) {
      const item = STATIONERY_ITEMS.find(i => i.id === id);
      statLines.push(`<div class="flex justify-between"><span>${item.name} × ${s.stationery[id]}</span><span class="text-accent fw-700">₹${item.price * s.stationery[id]}</span></div>`);
    }
  });
  document.getElementById('sum-stationery-lines').innerHTML = statLines.length ? statLines.join('') : '<div>No stationery added</div>';
  
  // Delivery
  s.totals.delivery = s.delivery.mode === 'hostel' ? 20 : 0;
  document.getElementById('sum-delivery-lines').innerHTML = `
    <div class="flex justify-between">
      <span>${s.delivery.mode === 'hostel' ? 'Hostel Delivery' : 'Pickup'} (${s.delivery.slot})</span>
      <span class="text-accent fw-700">${s.totals.delivery ? '₹'+s.totals.delivery : 'Free'}</span>
    </div>
  `;
  
  s.totals.sub = s.totals.print + s.totals.bind + s.totals.stat + s.totals.delivery;
  document.getElementById('sum-subtotal').textContent = `₹${s.totals.sub.toFixed(2)}`;
  
  recalcTotal();
}

function applyPromo() {
  const code = document.getElementById('promo-code').value.toUpperCase().trim();
  const msg = document.getElementById('promo-msg');
  msg.className = 'text-sm mt-1';
  
  let discount = 0;
  if (code === 'PRINT10') discount = (orderState.totals.print + orderState.totals.bind) * 0.1;
  else if (code === 'STAT15') discount = orderState.totals.stat * 0.15;
  else if (code === 'HOSTEL5' && orderState.delivery.mode === 'hostel') discount = 5;
  else {
    msg.innerHTML = '<span class="text-error">❌ Invalid or inapplicable code</span>';
    orderState.promo = { code: '', discount: 0 };
    recalcTotal();
    return;
  }
  
  orderState.promo = { code, discount };
  msg.innerHTML = `<span class="text-success">🎉 Code applied! (-₹${discount.toFixed(2)})</span>`;
  recalcTotal();
}

function recalcTotal() {
  orderState.totals.final = orderState.totals.sub - orderState.promo.discount;
  const sumEl = document.getElementById('sum-total');
  if (sumEl) sumEl.textContent = `₹${orderState.totals.final.toFixed(2)}`;
  const payAmtEl = document.getElementById('pay-btn-amt');
  if (payAmtEl) payAmtEl.textContent = `₹${orderState.totals.final.toFixed(2)}`;
}

// ── STEP 6: PAYMENT ───────────────────────────────────────────────────────────
function selectPayMode(m) {
  document.querySelectorAll('.pay-mode-card').forEach(c => c.classList.toggle('active', c.dataset.pay === m));
  document.querySelectorAll('.pay-view').forEach(v => v.classList.add('hidden'));
  document.getElementById(`pay-${m}`).classList.remove('hidden');
}

function updateCCVisual() {
  let num = document.getElementById('pay-cc-num').value.replace(/\D/g, '');
  num = num.replace(/(.{4})/g, '$1 ').trim();
  document.getElementById('pay-cc-num').value = num;
  document.getElementById('cc-v-num').textContent = num || 'XXXX XXXX XXXX XXXX';
  document.getElementById('cc-v-name').textContent = document.getElementById('pay-cc-name').value || 'NAME ON CARD';
  document.getElementById('cc-v-exp').textContent = document.getElementById('pay-cc-exp').value || 'MM/YY';
  document.getElementById('cc-v-cvv').textContent = document.getElementById('pay-cc-cvv').value || 'XXX';
}

function flipCC(flip) {
  const c = document.getElementById('cc-visual');
  if(c) c.classList.toggle('flipped', flip);
}


function processPayment() {
  const btn = document.getElementById('btn-pay');
  const overlay = document.getElementById('order-success-overlay');
  
  const mode = document.querySelector('.pay-mode-card.active').dataset.pay;
  if(mode === 'card') {
    if(document.getElementById('pay-cc-num').value.length < 16) { showToast('Invalid card number', 'error'); return; }
    if(document.getElementById('pay-cc-cvv').value.length < 3) { showToast('Invalid CVV', 'error'); return; }
  }
  
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Contacting bank...';
  
  setTimeout(async () => {
    btn.innerHTML = '<span class="spinner"></span> Almost there...';
    
    // Generate Order format for backend
    const sess = getSession();
    const orderId = `PIT-2024-${Math.floor(1000 + Math.random() * 9000)}`;
    
    // Convert stationery object to array for backend
    const statArr = Object.keys(orderState.stationery).filter(k => orderState.stationery[k] > 0).map(k => {
      const item = STATIONERY_ITEMS.find(i => i.id === k);
      return {
        productId: null, // We don't have MongoDB ObjectId mapping in UI currently, so just pass name
        name: item.name,
        qty: orderState.stationery[k],
        unitPrice: item.price,
        lineTotal: item.price * orderState.stationery[k]
      };
    });

    const finalOrder = {
      orderId: orderId,
      files: orderState.files,
      printOptions: {
        type: orderState.printOptions.type,
        sides: orderState.printOptions.sides,
        copies: orderState.printOptions.copies,
        paperSize: orderState.printOptions.size,
        binding: orderState.printOptions.binding,
        bindingCost: orderState.totals.bind,
        printCost: orderState.totals.print
      },
      stationery: statArr,
      delivery: {
        mode: orderState.delivery.mode,
        hostelName: orderState.delivery.hostel,
        slot: orderState.delivery.slot,
        deliveryNote: orderState.delivery.note,
        fee: orderState.totals.delivery
      },
      payment: {
        method: mode === 'card' ? 'Card' : (mode === 'upi' ? 'UPI' : (mode === 'cod' ? 'COD' : 'NetBanking')),
        total: orderState.totals.final,
        promoCode: orderState.promo.code,
        discount: orderState.promo.discount
      },
      status: 'received'
    };
    
    try {
      finalOrder.createdAt = Date.now();
      const myOrders = LS.get('my_orders') || [];
      myOrders.unshift(finalOrder);
      LS.set('my_orders', myOrders);
      
      btn.innerHTML = 'Payment successful! 🎉';
      
      LS.del('printit_current_order');
      orderState.files = [];
      
      document.getElementById('succ-order-id').textContent = orderId;
      const isCOD = mode === 'cod';
      document.getElementById('succ-details').innerHTML = `
        <p><strong>Print:</strong> ${orderState.printOptions.copies}x ${orderState.printOptions.type.toUpperCase()} (${orderState.printOptions.sides})</p>
        <p><strong>${isCOD ? 'To be paid (COD)' : 'Total Paid'}:</strong> ₹${orderState.totals.final.toFixed(2)}</p>
      `;
      overlay.classList.remove('hidden');
      createConfetti();
    } catch(err) {
      btn.innerHTML = 'Error Processing Payment';
      showToast('Failed to create order', 'error');
      btn.disabled = false;
    }
  }, 800);
}
function createConfetti() {
  for (let i = 0; i < 50; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.backgroundColor = ['#6C63FF', '#FF6B6B', '#43D9AD', '#FDCB6E'][Math.floor(Math.random() * 4)];
    c.style.animationDuration = (Math.random() * 2 + 2) + 's';
    c.style.animationDelay = (Math.random() * 1) + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }
}

// ── REORDER ───────────────────────────────────────────────────────────────────

async function reorder(orderId) {
  try {
    const orders = LS.get('my_orders') || [];
    let o = orders.find(x => x.orderId === orderId || x.id === orderId);
    if (!o && DEMO_ORDERS && DEMO_ORDERS[orderId]) o = DEMO_ORDERS[orderId];
    if (!o) throw new Error('Order not found');
    
    // convert backend order structure to local orderState
    const st = {};
    if (o.stationery) {
      o.stationery.forEach(s => {
        const matching = STATIONERY_ITEMS.find(x => x.name === s.name);
        if (matching) st[matching.id] = s.qty;
      });
    }

    orderState = {
      step: 1,
      files: [],
      printOptions: {
        type: o.printOptions.type,
        sides: o.printOptions.sides,
        copies: o.printOptions.copies,
        size: o.printOptions.paperSize,
        binding: o.printOptions.binding
      },
      stationery: st,
      delivery: {
        mode: o.delivery.mode,
        hostel: o.delivery.hostelName || '',
        room: o.delivery.roomNumber || '',
        slot: '',
        note: o.delivery.deliveryNote || ''
      },
      promo: { code: o.payment.promoCode || '', discount: o.payment.discount || 0 },
      totals: { print: o.printOptions.printCost, bind: o.printOptions.bindingCost, stat: o.payment.total - o.printOptions.printCost - o.printOptions.bindingCost - (o.delivery.fee||0) + (o.payment.discount||0), delivery: o.delivery.fee || 0, sub: o.payment.total + (o.payment.discount||0), final: o.payment.total }
    };
    saveOrderState();
    
    showPage('order');
    showToast('Last order settings loaded! Just upload your file and go. ⚡', 'success', 4000);
  } catch(err) {
    showToast('Error loading order data', 'error');
  }
}

// ── SHOP STATE & LOGIC ───────────────────────────────────────────────────────
let shopState = {
  filter: 'all', // all, writing, paper, org, geom
  sort: 'popular'
};

// Hook into showPage to init shop
const originalShowPageShop = showPage;
showPage = function(name) {
  originalShowPageShop(name);
  if (name === 'shop') renderShop();
};

function renderShop() {
  let items = [...STATIONERY_ITEMS];
  
  // Filter
  if (shopState.filter !== 'all') {
    items = items.filter(i => i.cat === shopState.filter);
  }
  
  // Sort
  if (shopState.sort === 'price-asc') items.sort((a,b) => a.price - b.price);
  else if (shopState.sort === 'price-desc') items.sort((a,b) => b.price - a.price);
  else if (shopState.sort === 'newest') items.reverse(); // mock newest
  // 'popular' keeps default order
  
  const grid = document.getElementById('full-shop-grid');
  if (!grid) return;
  
  document.getElementById('shop-results-count').textContent = `Showing ${items.length} items`;
  
  const wishlist = LS.get('printit_wishlist') || [];
  const cart = LS.get('printit_cart') || {};
  
  grid.innerHTML = items.map(i => {
    const isWished = wishlist.includes(i.id);
    const inCart = cart[i.id] || 0;
    const badgeCls = i.stock === 'in' ? 'badge-instock' : 'badge-lowstock';
    const badgeText = i.stock === 'in' ? 'In Stock' : 'Low Stock';
    
    let actionHtml = '';
    if (inCart > 0) {
      actionHtml = `
        <div class="drawer-qty-controls mx-auto w-full flex justify-center mt-1">
          <button onclick="updateCart('${i.id}', -1)">-</button>
          <span>${inCart}</span>
          <button onclick="updateCart('${i.id}', 1)">+</button>
        </div>
      `;
    } else {
      actionHtml = `<button class="btn btn-primary w-full mt-1" onclick="updateCart('${i.id}', 1)">Add to Cart</button>`;
    }
    
    return `
      <div class="shop-card">
        <div class="shop-card-badge ${badgeCls}">${badgeText}</div>
        <button class="wishlist-btn ${isWished ? 'active' : ''}" onclick="toggleWishlist('${i.id}', this)">
          ${isWished ? '❤️' : '🤍'}
        </button>
        <div class="shop-card-icon">${i.emoji}</div>
        <div class="shop-card-cat">${i.cat}</div>
        <div class="shop-card-title">${i.name}</div>
        <div class="text-xs text-muted mb-1">${i.desc}</div>
        <div class="shop-card-price">₹${i.price}</div>
        ${actionHtml}
      </div>
    `;
  }).join('');
}

function filterShop(cat) {
  shopState.filter = cat;
  document.querySelectorAll('.filter-pills .pill').forEach(p => p.classList.toggle('active', p.dataset.cat === cat));
  renderShop();
}

function sortShop() {
  shopState.sort = document.getElementById('shop-sort').value;
  renderShop();
}

function toggleWishlist(id, btn) {
  let w = LS.get('printit_wishlist') || [];
  if (w.includes(id)) {
    w = w.filter(x => x !== id);
    btn.classList.remove('active');
    btn.innerHTML = '🤍';
    showToast('Removed from wishlist');
  } else {
    w.push(id);
    btn.classList.add('active', 'popped');
    btn.innerHTML = '❤️';
    setTimeout(() => btn.classList.remove('popped'), 300);
    showToast('Added to wishlist! ❤️');
  }
  LS.set('printit_wishlist', w);
  if (document.getElementById('wishlist-drawer').classList.contains('hidden') === false) {
    renderWishlist(); // update if drawer is open
  }
}

// ── CART LOGIC ──────────────────────────────────────────────────────────────
function updateCart(id, delta) {
  let cart = LS.get('printit_cart') || {};
  let current = cart[id] || 0;
  current += delta;
  if (current <= 0) {
    delete cart[id];
  } else {
    cart[id] = current;
  }
  LS.set('printit_cart', cart);
  updateCartBadge();
  renderShop();
  if (document.getElementById('cart-drawer').classList.contains('hidden') === false) {
    renderCart(); // update if drawer is open
  }
}

function updateCartBadge() {
  const cart = LS.get('printit_cart') || {};
  const total = Object.values(cart).reduce((a,b) => a+b, 0);
  
  // Re-render app nav to show/hide badge
  const btn = document.querySelector('.cart-btn');
  if (btn) {
    btn.innerHTML = `🛒${total > 0 ? `<span class="cart-badge">${total}</span>` : ''}`;
    if (total > 0) {
      btn.style.transform = 'scale(1.2)';
      setTimeout(() => btn.style.transform = 'scale(1)', 200);
    }
  }
}

function toggleCartDrawer() {
  const d = document.getElementById('cart-drawer');
  const o = document.getElementById('cart-drawer-overlay');
  if (d.classList.contains('hidden')) {
    d.classList.remove('hidden');
    o.classList.remove('hidden');
    renderCart();
  } else {
    closeCartDrawer();
  }
}

function closeCartDrawer() {
  document.getElementById('cart-drawer').classList.add('hidden');
  document.getElementById('cart-drawer-overlay').classList.add('hidden');
}

function renderCart() {
  const cart = LS.get('printit_cart') || {};
  const container = document.getElementById('cart-items-container');
  const keys = Object.keys(cart);
  
  if (keys.length === 0) {
    container.innerHTML = `
      <div class="text-center mt-3 text-muted">
        <div style="font-size:3rem;margin-bottom:1rem">🎆</div>
        Your cart is as empty as the library during Diwali break.
      </div>
    `;
    document.getElementById('cart-drawer-subtotal').textContent = '₹0';
    return;
  }
  
  let subtotal = 0;
  container.innerHTML = keys.map(id => {
    const item = STATIONERY_ITEMS.find(i => i.id === id);
    if (!item) return '';
    const qty = cart[id];
    subtotal += item.price * qty;
    return `
      <div class="drawer-item">
        <div class="drawer-item-icon">${item.emoji}</div>
        <div class="drawer-item-info">
          <div class="drawer-item-title">${item.name}</div>
          <div class="drawer-item-price">₹${item.price}</div>
          <div class="drawer-qty-controls">
            <button onclick="updateCart('${id}', -1)">-</button>
            <span>${qty}</span>
            <button onclick="updateCart('${id}', 1)">+</button>
          </div>
        </div>
        <button class="drawer-item-remove" onclick="updateCart('${id}', -${qty})">✕</button>
      </div>
    `;
  }).join('');
  
  document.getElementById('cart-drawer-subtotal').textContent = `₹${subtotal}`;
}

function checkoutFromCart() {
  closeCartDrawer();
  const cart = LS.get('printit_cart') || {};
  if (Object.keys(cart).length === 0) {
    showToast('Add something to cart first!', 'error');
    return;
  }
  
  // load into orderState
  let saved = LS.get('printit_current_order') || orderState;
  saved.stationery = { ...saved.stationery, ...cart };
  
  // Also clear the general cart, it's now in the active order
  LS.set('printit_cart', {});
  LS.set('printit_current_order', saved);
  updateCartBadge();
  
  showPage('order');
  showToast('Cart items moved to your order! 🚀');
}

// ── WISHLIST DRAWER ─────────────────────────────────────────────────────────
function toggleWishlistDrawer() {
  const d = document.getElementById('wishlist-drawer');
  const o = document.getElementById('wishlist-drawer-overlay');
  if (d.classList.contains('hidden')) {
    d.classList.remove('hidden');
    o.classList.remove('hidden');
    renderWishlist();
  } else {
    closeWishlistDrawer();
  }
}

function closeWishlistDrawer() {
  document.getElementById('wishlist-drawer').classList.add('hidden');
  document.getElementById('wishlist-drawer-overlay').classList.add('hidden');
}

function renderWishlist() {
  const wishlist = LS.get('printit_wishlist') || [];
  const container = document.getElementById('wishlist-items-container');
  
  if (wishlist.length === 0) {
    container.innerHTML = `
      <div class="text-center mt-3 text-muted">
        <div style="font-size:3rem;margin-bottom:1rem">👀</div>
        Nothing saved yet. Window shopping is free, though.
      </div>
    `;
    return;
  }
  
  container.innerHTML = wishlist.map(id => {
    const item = STATIONERY_ITEMS.find(i => i.id === id);
    if (!item) return '';
    return `
      <div class="drawer-item">
        <div class="drawer-item-icon">${item.emoji}</div>
        <div class="drawer-item-info">
          <div class="drawer-item-title">${item.name}</div>
          <div class="drawer-item-price">₹${item.price}</div>
          <button class="btn btn-primary btn-sm mt-1" onclick="updateCart('${id}', 1); toggleWishlist('${id}', this);">Move to Cart</button>
        </div>
        <button class="drawer-item-remove" onclick="toggleWishlist('${id}', this)">✕</button>
      </div>
    `;
  }).join('');
}

// Add init call to setup badge on load
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(updateCartBadge, 500);
});


// ── TRACKER LOGIC ─────────────────────────────────────────────────────────────
const DEMO_ORDERS = {
  'PIT-2024-0042': { id: 'PIT-2024-0042', status: 'printing', delivery: { mode: 'pickup' }, timestamp: Date.now() - 3600000, totals: { final: 120 } },
  'PIT-2024-0031': { id: 'PIT-2024-0031', status: 'ready', delivery: { mode: 'pickup' }, timestamp: Date.now() - 86400000, totals: { final: 45 } },
  'PIT-2024-0019': { id: 'PIT-2024-0019', status: 'received', delivery: { mode: 'pickup' }, timestamp: Date.now() - 100000, totals: { final: 15 } },
  'PIT-2024-0055': { id: 'PIT-2024-0055', status: 'out', delivery: { mode: 'hostel', hostel: 'BH-1', room: '101' }, timestamp: Date.now() - 7200000, totals: { final: 250 } },
  'PIT-2024-0061': { id: 'PIT-2024-0061', status: 'delivered', delivery: { mode: 'hostel', hostel: 'GH-2', room: '204' }, timestamp: Date.now() - 172800000, totals: { final: 85 } }
};

const STATUS_MAP = {
  'received': { label: 'Order Received', msg: 'We got it! Warming up the printer... 🖨️', color: 'ts-received' },
  'printing': { label: 'Printing', msg: 'Your pages are getting inked up! Almost ready 🎨', color: 'ts-printing' },
  'ready': { label: 'Ready for Pickup', msg: 'Come grab it before it gets lonely 📦', color: 'ts-ready' },
  'out': { label: 'Out for Delivery', msg: 'Our guy is cycling over right now 🚲', color: 'ts-out' },
  'delivered': { label: 'Delivered', msg: 'Check your door! It\'s there 🎉', color: 'ts-delivered' }
};

// Hook into showPage for Tracker and Printbot
const originalShowPageTracker = showPage;
showPage = function(name) {
  originalShowPageTracker(name);
  if (name === 'tracker') {
    renderTrackerOrders();
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('order');
    if (orderId) {
      document.getElementById('track-id-input').value = orderId;
      trackOrderSubmit();
    }
  }
  if (name === 'printbot') initPrintBot();
};


async function renderTrackerOrders() {
  const list = document.getElementById('tracker-orders-list');
  if (!list) return;
  const sess = getSession();
  
  if (!sess) {
    list.innerHTML = '<div class="card text-center"><p class="text-muted">Login to see orders</p></div>';
    return;
  }
  
  try {
    const orders = LS.get('my_orders') || [];
    
    if (orders.length === 0) {
      list.innerHTML = `
        <div class="card text-center" style="padding: 3rem 1rem">
          <p class="text-muted mb-2">No orders yet! Start one and we'll track it here. 🖨️</p>
          <button class="btn btn-primary" onclick="showPage('order')">New Order →</button>
        </div>`;
      return;
    }
    
    const activeOrders = orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled');
    if (activeOrders.length === 0) {
      list.innerHTML = '<div class="card text-center"><p class="text-muted">No active orders tracking.</p></div>';
    } else {
      list.innerHTML = activeOrders.map(o => `
        <div class="card" style="display:flex; justify-content: space-between; align-items: center; padding: 1rem;">
          <div>
            <h4 class="m-0">${o.orderId}</h4>
            <div class="text-sm text-muted mt-1">${new Date(o.createdAt).toLocaleDateString()} • ₹${o.payment ? o.payment.total : 0}</div>
          </div>
          <div style="display:flex; align-items:center; gap: 0.5rem;">
            <span class="status-badge ${o.status}">${(o.status||'').toUpperCase()}</span>
            <button class="btn btn-ghost btn-sm" onclick="document.getElementById('track-id-input').value='${o.orderId}'; trackOrderSubmit();">Track</button>
            <button class="btn btn-secondary btn-sm" onclick="reorder('${o.orderId}')">Reorder ⚡</button>
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
     list.innerHTML = '<div class="text-error">no recent orders</div>';
  }
}

async function trackOrderSubmit() {
  const input = document.getElementById('track-id-input').value.trim().toUpperCase();
  if (!input) { showToast('Enter an Order ID', 'error'); return; }
  const card = document.getElementById('tracker-result-card');
  
  try {
    const orders = LS.get('my_orders') || [];
    const localMatch = orders.find(o => o.orderId === input || o.id === input);
    if (localMatch) {
      renderTrackerCard(localMatch);
      return;
    }
    const res = { ok: false };
    if (!res.ok) {
       // fallback to demo if missing
       if (DEMO_ORDERS && DEMO_ORDERS[input]) {
           renderTrackerCard(DEMO_ORDERS[input]);
           return;
       }
       card.innerHTML = `<div style="padding:2rem;text-align:center;" class="text-error fw-700">Order not found 😢 Check your ID.</div>`;
       card.classList.remove('hidden');
       return;
    }
    const order = await res.json();
    renderTrackerCard(order);
  } catch(err) {
    card.innerHTML = `<div style="padding:2rem;text-align:center;" class="text-error fw-700">Error tracking order</div>`;
    card.classList.remove('hidden');
  }
}

function renderTrackerCard(order) {
  const card = document.getElementById('tracker-result-card');
  const isHostel = order.delivery && order.delivery.mode === 'hostel';
  const steps = isHostel ? ['received', 'printing', 'out_for_delivery', 'delivered'] : ['received', 'printing', 'ready'];
  
  // map legacy "out" to "out_for_delivery" and "ready"
  let orderStatus = order.status;
  if(orderStatus === 'out') orderStatus = 'out_for_delivery';
  
  STATUS_MAP['out_for_delivery'] = { label: 'Out for Delivery', msg: 'Our guy is cycling over right now 🚲', color: 'ts-out' };

  const currentIdx = steps.indexOf(orderStatus) !== -1 ? steps.indexOf(orderStatus) : 0;
  
  const stepperHtml = steps.map((s, idx) => {
    let cls = '';
    let icon = idx + 1;
    if (idx < currentIdx) { cls = 'completed'; icon = '✓'; }
    if (idx === currentIdx) cls = 'current';
    
    return `
      <div class="track-step ${cls}">
        <div class="track-step-circle">${icon}</div>
        <div class="track-step-label mt-1">${STATUS_MAP[s].label}</div>
      </div>
    `;
  }).join('');
  
  const sInfo = STATUS_MAP[orderStatus] || STATUS_MAP['received'];
  
  let detailsHtml = '';
  if (order.printOptions) {
    detailsHtml += `<div class="mb-1"><strong>Print:</strong> ${order.printOptions.copies}x ${(order.printOptions.type||'').toUpperCase()} (${order.printOptions.sides})</div>`;
  }
  if (order.stationery && order.stationery.length > 0) {
    detailsHtml += `<div class="mb-1"><strong>Stationery items:</strong> ${order.stationery.length}</div>`;
  }
  if (order.delivery) {
    detailsHtml += `<div class="mb-1"><strong>Delivery:</strong> ${isHostel ? order.delivery.hostelName : 'Pickup'}</div>`;
  }
  const isCOD = order.payment && order.payment.method === 'COD';
  detailsHtml += `<div class="mt-2 text-accent fw-700 text-lg">${isCOD ? 'To be paid (COD)' : 'Total Paid'}: ₹${order.payment ? order.payment.total : (order.totals?order.totals.final:0)}</div>`;

  card.innerHTML = `
    <div class="tracker-header-bg flex justify-between items-center">
      <div>
        <h3 class="m-0 font-head text-xl">${order.orderId || order.id}</h3>
        <div class="text-sm text-muted mt-1">${new Date(order.createdAt || order.timestamp).toLocaleString()}</div>
      </div>
      <div class="tracker-status-badge ${sInfo.color}">${sInfo.label}</div>
    </div>
    
    <div class="tracker-stepper">
      ${stepperHtml}
    </div>
    
    <div class="tracker-msg text-accent">${sInfo.msg}</div>
    
    ${(order.status !== 'delivered' && order.status !== 'cancelled') ? `
    <div class="mt-2 p-2 rounded" style="background: var(--accent-light); text-align: center;">
      <p class="mb-1 fw-600" style="color: var(--text)">Have you received this order?</p>
      <div class="flex justify-center gap-1">
        <button class="btn btn-primary btn-sm" onclick="markOrderDelivered('${order.orderId || order.id}', true)">Yes</button>
        <button class="btn btn-secondary btn-sm" onclick="markOrderDelivered('${order.orderId || order.id}', false)">No</button>
      </div>
    </div>` : ''}
    
    <button class="tracker-details-toggle" onclick="this.nextElementSibling.classList.toggle('open'); this.querySelector('span').textContent = this.nextElementSibling.classList.contains('open') ? '▲' : '▼';">
      Order Details <span>▼</span>
    </button>
    <div class="tracker-details-content pt-1">
      ${detailsHtml}
    </div>
  `;
  card.classList.remove('hidden');
}

async function markOrderDelivered(orderId, isYes) {
  const newStatus = isYes ? 'delivered' : 'cancelled';
  try {
    const orders = LS.get('my_orders') || [];
    const idx = orders.findIndex(o => o.orderId === orderId || o.id === orderId);
    if (idx !== -1) {
      orders[idx].status = newStatus;
      LS.set('my_orders', orders);
    }
    showToast(isYes ? 'Order marked as delivered! 🎉' : 'Order marked as not received.', 'success');
    document.getElementById('tracker-result-card').classList.add('hidden');
    document.getElementById('track-id-input').value = '';
    renderTrackerOrders();
    renderRecentOrders();
  } catch (err) {
    showToast('Failed to update order status', 'error');
  }
}

// ── PRINTBOT LOGIC ────────────────────────────────────────────────────────────
function initPrintBot() {
  const container = document.getElementById('chat-messages');
  if (!container) return;
  if (container.innerHTML.trim() === '') {
    // try to load history
    const history = LS.get('printit_chat_history') || [];
    if (history.length > 0) {
      history.forEach(m => addChatMessage(m.text, m.isBot, m.time, false));
    } else {
      addChatMessage("Hey! I'm PrintBot 🤖 — your campus print assistant.<br>Ask me anything about printing, stationery, or delivery. I don't sleep, unlike your project partner.", true);
    }
  }
  setTimeout(scrollToBottomChat, 100);
}

function scrollToBottomChat() {
  const c = document.getElementById('chat-messages');
  if(c) c.scrollTop = c.scrollHeight;
}

function addChatMessage(text, isBot, timeOverride = null, save = true) {
  const c = document.getElementById('chat-messages');
  if(!c) return;
  
  const time = timeOverride || new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  const wrap = document.createElement('div');
  wrap.className = `chat-bubble-wrap ${isBot ? 'bot' : 'user'}`;
  wrap.innerHTML = `
    <div class="chat-bubble">${text}</div>
    <div class="chat-time">${time}</div>
  `;
  c.appendChild(wrap);
  scrollToBottomChat();
  
  if (save) {
    const history = LS.get('printit_chat_history') || [];
    history.push({ text, isBot, time });
    LS.set('printit_chat_history', history);
  }
}

function sendQuickReply(text) {
  document.getElementById('chat-input').value = text;
  sendChatMessage();
}

function sendChatMessage() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  
  addChatMessage(text, false);
  input.value = '';
  
  // Show typing indicator
  const c = document.getElementById('chat-messages');
  const typing = document.createElement('div');
  typing.id = 'typing-indicator';
  typing.className = 'chat-bubble-wrap bot';
  typing.innerHTML = `
    <div class="chat-bubble" style="padding: 0.5rem 1rem;">
      <div class="typing-dots"><span></span><span></span><span></span></div>
    </div>
  `;
  c.appendChild(typing);
  scrollToBottomChat();
  
  setTimeout(() => {
    const ti = document.getElementById('typing-indicator');
    if(ti) ti.remove();
    processBotResponse(text.toLowerCase());
  }, 800);
}

function processBotResponse(msg) {
  let reply = "Hmm, that's above my pay grade 😅<br>Try asking about printing costs, stationery, or delivery info!";
  
  if (msg.includes('cost') || msg.includes('price') || msg.includes('how much') || msg.includes('calculate') || msg.includes('pages')) {
    reply = "Sure! Tell me: (1) How many pages? (2) B/W or Color? (3) Single or double-sided? (4) Any binding?<br><br><b>Pricing:</b><br>B/W: ₹1.50/page<br>Color: ₹8/page<br>Binding: ₹5 to ₹80 based on type.";
  } 
  else if (msg.includes('binding') || msg.includes('spiral') || msg.includes('hard cover') || msg.includes('staple')) {
    reply = "<b>Binding Options:</b><br>• Staple (₹5): Good for quick assignments.<br>• Spiral (₹30): Perfect for lab manuals.<br>• Hardcover (₹80): Essential for final year project reports!";
  }
  else if (msg.includes('stationery') || msg.includes('recommend') || msg.includes('need') || msg.includes('supplies') || msg.includes('semester')) {
    reply = "What's your branch and semester?<br><br>• <b>1st/2nd Sem:</b> Notebooks, pens, geometry box.<br>• <b>3rd/4th Sem:</b> Notepads, highlighters, binder clips.<br>• <b>CS/ECE:</b> Sticky notes, correction pens!<br>• <b>Final Year:</b> Hard cover binding, spiral notebooks.";
  }
  else if (msg.includes('delivery') || msg.includes('hostel') || msg.includes('cycle') || msg.includes('how long') || msg.includes('when')) {
    reply = "<b>Delivery Options:</b><br>• <b>Pickup (Free):</b> Grab it from the shop when you get the 'Ready' notification.<br>• <b>Hostel Delivery (₹20):</b> Our guy cycles it directly to your room during Morning, Afternoon, or Evening slots! 🚲";
  }
  else if (msg.includes('promo') || msg.includes('discount') || msg.includes('code') || msg.includes('offer')) {
    reply = "Shh, here are the secret codes 🤫:<br>• <b>PRINT10</b>: 10% off printing<br>• <b>STAT15</b>: 15% off stationery<br>• <b>HOSTEL5</b>: ₹5 off hostel delivery";
  }
  else if (msg.includes('track') || msg.includes('order') || msg.includes('status') || msg.includes('where is')) {
    reply = "Head to the Track Order tab or give me your Order ID right here and I'll look it up!";
    // Basic regex for order ID
    if (msg.match(/pit-\d{4}-\d{4}/)) {
      reply = "Looks like you gave me an Order ID! Tap 'Track Order' in the menu to see its live progress.";
    }
  }

  addChatMessage(reply, true);
}
