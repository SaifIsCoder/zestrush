/* ================================
   ZESTRUSH — LOGIN-EXTRA.JS
   Nav Search + Login Page Logic
   Full validation + reCAPTCHA
   ================================ */

// ── NAV SEARCH OVERLAY ────────────────────────────────────────────
function openNavSearch() {
  const overlay = document.getElementById('navSearchOverlay');
  if (!overlay) return;
  overlay.classList.add('open');
  setTimeout(() => { const i = document.getElementById('navSearchInput'); if (i) i.focus(); }, 200);
  showDefaultSuggestions();
  ensureNavSearchClear();
}
function closeNavSearch() {
  const overlay = document.getElementById('navSearchOverlay');
  if (overlay) overlay.classList.remove('open');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNavSearch(); });

function ensureNavSearchClear() {
  const bar   = document.querySelector('.nav-search-bar');
  const input = document.getElementById('navSearchInput');
  if (!bar || !input || bar.querySelector('.nav-search-clear')) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'nav-search-clear'; btn.title = 'Clear';
  btn.setAttribute('aria-label', 'Clear search');
  btn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  btn.addEventListener('click', () => {
    input.value = ''; input.focus();
    btn.classList.remove('show'); showDefaultSuggestions();
  });
  const goBtn = bar.querySelector('.nav-search-go');
  if (goBtn) bar.insertBefore(btn, goBtn); else bar.appendChild(btn);
  input.addEventListener('input', () => {
    if (input.value.length > 0) btn.classList.add('show'); else btn.classList.remove('show');
  });
}

const popularSearches = [
  'Smash Burger','Margherita Pizza','Chicken Biryani','Shawarma Roll',
  'Crispy Broast','Nihari','Mango Lassi','Gulab Jamun','Karahi Gosht','Chow Mein',
];
let suggestTimer = null, lastReq = 0;

function showDefaultSuggestions() {
  fetch('/api/menu/suggest?q=')
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      const box = document.getElementById('navSearchSuggestions'); if (!box) return;
      const items = (data && data.suggestions) || popularSearches.map(n => ({ name: n }));
      box.innerHTML = renderSuggestionList(items, '');
    }).catch(() => {
      const box = document.getElementById('navSearchSuggestions'); if (!box) return;
      box.innerHTML = renderSuggestionList(popularSearches.map(n => ({ name: n })), '');
    });
}
function renderSuggestionList(items, q) {
  if (!items || !items.length)
    return `<div class="nav-sugg-empty"><i class="fa-solid fa-utensils"></i><p>No matches for <strong>${escapeHtml(q)}</strong></p><button class="nav-sugg-chip" onclick="goSearch()"><i class="fa-solid fa-magnifying-glass"></i> Search anyway</button></div>`;
  return (!q ? '<p class="nav-sugg-label">Popular right now</p>' :
          '<p class="nav-sugg-label">' + items.length + ' result' + (items.length === 1 ? '' : 's') + '</p>') +
    items.slice(0, 8).map(it => suggestionRow(it)).join('');
}
function suggestionRow(it) {
  const name  = escapeHtml(it.name), cat = it.category ? escapeHtml(it.category) : '';
  const img   = it.image ? `<img src="${escapeAttr(it.image)}" alt=""/>` : '<i class="fa-solid fa-utensils"></i>';
  const price = typeof it.price === 'number' ? `<span class="nav-sugg-price">Rs. ${it.price}</span>` : '';
  return `<button class="nav-sugg-row" onclick="useSuggestion('${escapeAttr(it.name)}','${escapeAttr(it.category || 'all')}')"><span class="nav-sugg-thumb">${img}</span><span class="nav-sugg-text"><strong>${name}</strong>${cat ? `<small>${cat}</small>` : ''}</span>${price}</button>`;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function escapeAttr(s) { return String(s).replace(/'/g, "\\'"); }

function useSuggestion(name, cat) {
  const input = document.getElementById('navSearchInput');
  const sel   = document.getElementById('navSearchCat');
  if (input) input.value = name;
  if (sel && cat && cat !== 'all') sel.value = cat;
  goSearch();
}
function liveSearch() {
  const input = document.getElementById('navSearchInput'); if (!input) return;
  const q = input.value, cat = (document.getElementById('navSearchCat') || {}).value || 'all';
  const cb = document.querySelector('.nav-search-clear');
  if (cb) { if (q.length > 0) cb.classList.add('show'); else cb.classList.remove('show'); }
  if (!q.trim()) { showDefaultSuggestions(); return; }
  clearTimeout(suggestTimer);
  const reqId = ++lastReq;
  suggestTimer = setTimeout(() => {
    fetch('/api/menu/suggest?q=' + encodeURIComponent(q) + '&cat=' + encodeURIComponent(cat))
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (reqId !== lastReq) return;
        const box = document.getElementById('navSearchSuggestions'); if (!box) return;
        box.innerHTML = renderSuggestionList((data && data.suggestions) || [], q);
      }).catch(() => {});
  }, 150);
}
function goSearch() {
  const q = (document.getElementById('navSearchInput') || {}).value || '';
  const cat = (document.getElementById('navSearchCat') || {}).value || 'all';
  if (q.trim() || cat !== 'all')
    window.location.href = `menu.html?q=${encodeURIComponent(q)}&cat=${encodeURIComponent(cat)}`;
}
document.addEventListener('keydown', e => {
  const input = document.getElementById('navSearchInput');
  const overlay = document.getElementById('navSearchOverlay');
  if (e.key === 'Enter' && overlay && overlay.classList.contains('open') && document.activeElement === input) goSearch();
});

// ── LOGIN PAGE ────────────────────────────────────────────────────

function switchTab(tab) {
  const indicator = document.getElementById('ltabIndicator');
  if (!indicator) return;
  const tabLogin = document.getElementById('tabLogin'), tabSignup = document.getElementById('tabSignup');
  const formLogin = document.getElementById('formLogin'), formSignup = document.getElementById('formSignup');
  if (tab === 'login') {
    tabLogin && tabLogin.classList.add('active');
    tabSignup && tabSignup.classList.remove('active');
    indicator.classList.remove('right');
    if (formLogin)  formLogin.style.display  = 'flex';
    if (formSignup) formSignup.style.display = 'none';
  } else {
    tabSignup && tabSignup.classList.add('active');
    tabLogin && tabLogin.classList.remove('active');
    indicator.classList.add('right');
    if (formSignup) formSignup.style.display = 'flex';
    if (formLogin)  formLogin.style.display  = 'none';
  }
}

function togglePass(id, btn) {
  const input = document.getElementById(id); if (!input) return;
  const isPass = input.type === 'password';
  input.type = isPass ? 'text' : 'password';
  const icon = btn.querySelector('i');
  if (icon) icon.className = isPass ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
}

function showLoginError(formId, message) {
  let box = document.querySelector('#' + formId + ' .lf-error');
  if (!box) {
    box = document.createElement('div');
    box.className = 'lf-error';
    const submit = document.querySelector('#' + formId + ' .lf-submit');
    if (submit) submit.parentElement.insertBefore(box, submit);
  }
  box.textContent = message;
  box.style.display = 'block';
}

// ── Validation helpers ────────────────────────────────────────────

function isValidName(name) {
  // 2–50 chars, letters (including Urdu-safe Latin), spaces, hyphens, apostrophes only
  return /^[A-Za-z\-' ]{2,50}$/.test(name.trim());
}
function isValidPassword(pass) {
  if (pass.length < 8 || pass.length > 32) return false;
  if (!/[A-Z]/.test(pass)) return false;
  if (!/[a-z]/.test(pass)) return false;
  if (!/[0-9]/.test(pass)) return false;
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(pass)) return false;
  return true;
}

// Password strength indicator
function checkPassStrength(pass) {
  const fill  = document.getElementById('passStrengthFill');
  const label = document.getElementById('passStrengthLabel');
  if (!fill || !label) return;
  let score = 0;
  if (pass.length >= 8)  score++;
  if (pass.length >= 12) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[a-z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;
  const levels = [
    { pct:'16%', bg:'#E63946', text:'Too short' },
    { pct:'33%', bg:'#E63946', text:'Weak' },
    { pct:'50%', bg:'#FFD166', text:'Fair' },
    { pct:'66%', bg:'#FFD166', text:'Good' },
    { pct:'83%', bg:'#06d6a0', text:'Strong' },
    { pct:'100%',bg:'#06d6a0', text:'Very strong' },
  ];
  const lv = levels[Math.min(score, levels.length - 1)];
  fill.style.width = lv.pct;
  fill.style.background = lv.bg;
  label.textContent = pass ? lv.text : '';
  label.style.color = lv.bg;
}

function setFieldHint(id, msg, ok) {
  const el = document.getElementById(id); if (!el) return;
  el.textContent = msg;
  el.style.color = ok ? 'var(--green,#06d6a0)' : '#ff8888';
  el.style.fontSize = '.75rem';
  el.style.marginTop = '3px';
}

// ── Real-time name validation ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  ['suFirstName','suLastName'].forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('input', () => {
      const v = el.value.trim();
      const hintId = id === 'suFirstName' ? 'hintFirstName' : 'hintLastName';
      if (!v) { setFieldHint(hintId,'',true); return; }
      if (v.length < 2) { setFieldHint(hintId, 'At least 2 characters', false); return; }
      if (!isValidName(v)) { setFieldHint(hintId, 'Letters, hyphens & spaces only', false); return; }
      setFieldHint(hintId, '✓', true);
    });
  });
  ensureNavSearchClear();

  // Apply URL params on menu page
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q'), cat = params.get('cat');
  if (q) {
    const si = document.getElementById('searchInput');
    if (si) { si.value = q; if (typeof filterMenu === 'function') filterMenu(); }
    const ni = document.getElementById('navSearchInput'); if (ni) ni.value = q;
  }
  if (cat && cat !== 'all') {
    const catBtn = document.querySelector(`.ftag[onclick*="'${cat}'"]`);
    if (catBtn && typeof filterTag === 'function') filterTag(catBtn, cat);
  }
});

// ── Handle login ──────────────────────────────────────────────────
async function handleLogin() {
  const form = document.getElementById('formLogin');
  const btn  = form ? form.querySelector('.lf-submit') : null;
  if (!form || !btn) return;
  const email = form.querySelector('input[type="email"]').value.trim();
  const pass  = (document.getElementById('loginPass') || {}).value || '';
  const errEl = form.querySelector('.lf-error');
  if (errEl) errEl.style.display = 'none';
  if (!email) { showLoginError('formLogin', 'Please enter your email address.'); return; }
  if (!pass)  { showLoginError('formLogin', 'Please enter your password.'); return; }
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';
  btn.disabled  = true;
  try {
    const data = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass }),
    }).then(async r => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Login failed');
      return j;
    });
    localStorage.setItem('zr_user', JSON.stringify(data.user));
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Welcome back!';
    btn.style.background = 'var(--green, #06d6a0)';
    setTimeout(() => window.location.href = 'index.html', 900);
  } catch (e) {
    btn.disabled  = false;
    btn.innerHTML = 'Sign In <i class="fa-solid fa-arrow-right"></i>';
    showLoginError('formLogin', e.message);
  }
}

// ── Handle signup with full validation ───────────────────────────
async function handleSignup() {
  const form = document.getElementById('formSignup');
  const btn  = form ? form.querySelector('.lf-submit') : null;
  if (!form || !btn) return;

  const firstName = (document.getElementById('suFirstName') || {}).value?.trim() || '';
  const lastName  = (document.getElementById('suLastName')  || {}).value?.trim() || '';
  const phone     = (document.getElementById('suPhone')     || {}).value?.trim() || '';
  const email     = (document.getElementById('suEmail')     || {}).value?.trim() || '';
  const pass      = (document.getElementById('signupPass')  || {}).value || '';
  const terms     = document.getElementById('suTerms');

  const errEl = form.querySelector('.lf-error');
  if (errEl) errEl.style.display = 'none';

  // ── Validation ────────────────────────────────────────────────
  if (!firstName) { showLoginError('formSignup', 'First name is required.'); return; }
  if (!isValidName(firstName)) {
    showLoginError('formSignup', 'First name must be 2–50 characters, letters only (hyphens & spaces allowed).');
    setFieldHint('hintFirstName', 'Letters, hyphens & spaces only', false); return;
  }
  if (!lastName) { showLoginError('formSignup', 'Last name is required.'); return; }
  if (!isValidName(lastName)) {
    showLoginError('formSignup', 'Last name must be 2–50 characters, letters only (hyphens & spaces allowed).');
    setFieldHint('hintLastName', 'Letters, hyphens & spaces only', false); return;
  }
  if (!email) { showLoginError('formSignup', 'Email address is required.'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showLoginError('formSignup', 'Please enter a valid email address.'); return;
  }
  if (!pass) { showLoginError('formSignup', 'Password is required.'); return; }
  if (!isValidPassword(pass)) {
    showLoginError('formSignup',
      'Password must be 8–32 characters and include at least one uppercase letter, lowercase letter, number, and special character (!@#$%…).');
    return;
  }
  if (terms && !terms.checked) {
    showLoginError('formSignup', 'Please agree to the Terms & Privacy Policy.'); return;
  }

  // ── reCAPTCHA check ───────────────────────────────────────────
  let captchaToken = '';
  if (typeof grecaptcha !== 'undefined') {
    captchaToken = grecaptcha.getResponse();
    if (!captchaToken) {
      showLoginError('formSignup', 'Please complete the reCAPTCHA verification.'); return;
    }
  }

  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating account...';
  btn.disabled  = true;
  try {
    const data = await fetch('/api/auth/signup', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass, firstName, lastName, phone }),
    }).then(async r => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Sign up failed');
      return j;
    });
    localStorage.setItem('zr_user', JSON.stringify(data.user));
    btn.innerHTML  = '<i class="fa-solid fa-check"></i> Account Created!';
    btn.style.background = 'var(--green, #06d6a0)';
    setTimeout(() => window.location.href = 'index.html', 900);
  } catch (e) {
    btn.disabled  = false;
    btn.innerHTML = 'Create Account <i class="fa-solid fa-arrow-right"></i>';
    showLoginError('formSignup', e.message);
    if (typeof grecaptcha !== 'undefined') grecaptcha.reset();
  }
}

// ── Inject login-extra.css if needed ─────────────────────────────
(function() {
  if (!document.querySelector('link[href="login-extra.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = 'login-extra.css';
    document.head.appendChild(link);
  }
})();
