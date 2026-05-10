/* ===========================
   ZESTRUSH — MAIN.JS (ENHANCED)
   =========================== */

// ── API base ──────────────────────────────────────────────────────
const API = '/api';

async function apiFetch(path, opts) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json', ...(opts && opts.headers) },
    ...opts,
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) {
    const err = (data && data.error) || ('Request failed (' + res.status + ')');
    throw new Error(err);
  }
  return data;
}

// CUSTOM CURSOR
const cursor = document.getElementById('cursor');
const follower = document.getElementById('cursorFollower');
let mx = 0, my = 0, fx = 0, fy = 0;
document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  if (cursor) { cursor.style.left = mx + 'px'; cursor.style.top = my + 'px'; }
});
function animateFollower() {
  fx += (mx - fx) * 0.12;
  fy += (my - fy) * 0.12;
  if (follower) { follower.style.left = fx + 'px'; follower.style.top = fy + 'px'; }
  requestAnimationFrame(animateFollower);
}
animateFollower();

// NAVBAR SCROLL
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (navbar) {
    if (window.scrollY > 50) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  }
  handleScrollBtns();
  revealOnScroll();
});

// HAMBURGER MENU
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', String(isOpen));
    const spans = hamburger.querySelectorAll('span');
    if (isOpen) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });
}

// SCROLL BUTTONS
const scrollTopBtn = document.getElementById('scrollTop');
const scrollBottomBtn = document.getElementById('scrollBottom');

function handleScrollBtns() {
  const scrollY = window.scrollY;
  const maxScroll = document.body.scrollHeight - window.innerHeight;
  if (scrollTopBtn) {
    if (scrollY > 300) scrollTopBtn.classList.add('show');
    else scrollTopBtn.classList.remove('show');
  }
  if (scrollBottomBtn) {
    if (scrollY < maxScroll - 100) scrollBottomBtn.classList.add('show');
    else scrollBottomBtn.classList.remove('show');
  }
}

if (scrollTopBtn) scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
if (scrollBottomBtn) scrollBottomBtn.addEventListener('click', () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
handleScrollBtns();

// ═══════════════════════════════════════════════════════════
//  AI-POWERED CHATBOT (Claude API via Anthropic)
// ═══════════════════════════════════════════════════════════

const CHAT_SYSTEM_PROMPT = `You are ZestRush's friendly AI support assistant for a food delivery service in Lahore, Pakistan.

ZestRush delivers food from 500+ restaurants in 30 minutes or less. Menu includes pizza, burgers, biryani, desi, shawarma, chinese, drinks, and desserts. Prices are in Pakistani Rupees (Rs.). Support phone: +92 42 111 937 837. Email: support@zestrush.pk.

Be helpful, warm, and concise (2-3 sentences max). Answer questions about:
- Menu items and recommendations
- Order tracking (direct to track.html)
- Delivery times and areas
- Payment methods (cash, card, JazzCash, EasyPaisa)
- Promotions and discounts
- Account and order issues

If you don't know something specific, ask the user for their order ID or redirect to support@zestrush.pk.

Respond in the same language the user writes in (Urdu or English).`;

let chatHistory = [];
let chatIsTyping = false;

function toggleChat() {
  const box = document.getElementById('chatBox');
  const bubble = document.getElementById('chatBubble');
  if (!box) return;
  const isOpen = box.classList.toggle('open');
  box.setAttribute('aria-hidden', String(!isOpen));
  if (bubble) bubble.setAttribute('aria-expanded', String(isOpen));
}

function appendMessage(text, role, isTyping) {
  const messages = document.getElementById('chatMessages');
  if (!messages) return null;
  const div = document.createElement('div');
  div.className = 'msg ' + (role === 'user' ? 'user' : 'bot') + (isTyping ? ' typing' : '');
  if (isTyping) {
    div.innerHTML = '<span></span><span></span><span></span>';
  } else {
    div.textContent = text;
  }
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

async function sendChat() {
  if (chatIsTyping) return;
  const input = document.getElementById('chatInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  appendMessage(text, 'user');
  chatHistory.push({ role: 'user', content: text });

  chatIsTyping = true;
  const typingEl = appendMessage('', 'bot', true);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        system: CHAT_SYSTEM_PROMPT,
        messages: chatHistory.slice(-10), // last 10 messages for context
      })
    });
    const data = await response.json();
    const reply = data.content && data.content[0] && data.content[0].text
      ? data.content[0].text
      : getFallbackReply(text);

    if (typingEl) typingEl.remove();
    appendMessage(reply, 'bot');
    chatHistory.push({ role: 'assistant', content: reply });
  } catch (_) {
    if (typingEl) typingEl.remove();
    const fallback = getFallbackReply(text);
    appendMessage(fallback, 'bot');
    chatHistory.push({ role: 'assistant', content: fallback });
  }
  chatIsTyping = false;
}

// Fallback replies when API unavailable
const chatBotReplies = {
  'track': "Go to our Track page and enter your order ID. You'll see your rider's live location on the map!",
  'delivery time': "Average delivery is 25–30 minutes. During peak hours it can be up to 45 minutes.",
  'late': "We apologize for the delay! Our team is monitoring your order. You'll get an update shortly.",
  'special': "Today's specials: BBQ Chicken Pizza (20% off!) and Dum Biryani. Order now!",
  'vegetarian': "Yes! We have Veg Biryani, Falafel wraps, salads and more. Check the Menu page!",
  'refund': "For refunds, please email support@zestrush.pk with your order ID. We process within 24 hours.",
  'partner': "To partner with us, email partners@zestrush.pk — we respond within 48 hours.",
  'promo': "Use code ZESTFIRST for 30% off your first order! Also check the app for daily deals.",
  'payment': "We accept Cash on Delivery, Card, JazzCash, and EasyPaisa.",
  'menu': "We have 200+ dishes including Pizza, Burgers, Biryani, Desi, Shawarma, Chinese, Drinks and Desserts!",
};

function getFallbackReply(msg) {
  const lower = msg.toLowerCase();
  for (const [key, reply] of Object.entries(chatBotReplies)) {
    if (lower.includes(key)) return reply;
  }
  return "Thanks for reaching out! For immediate help, call +92 42 111 937 837 or email support@zestrush.pk. We're here to help! 😊";
}

function quickReply(text) {
  const input = document.getElementById('chatInput');
  if (input) { input.value = text; }
  const box = document.getElementById('chatBox');
  if (box) box.classList.add('open');
  sendChat();
}

function chatEnter(event) {
  if (event.key === 'Enter') sendChat();
}

// ── CART (persisted in localStorage) ──────────────────────────────
function readCart() {
  try { return JSON.parse(localStorage.getItem('zr_cart') || '[]'); }
  catch (_) { return []; }
}
function writeCart(items) {
  localStorage.setItem('zr_cart', JSON.stringify(items));
  renderCartCount();
}
function renderCartCount() {
  const items = readCart();
  const count = items.reduce((s, it) => s + it.qty, 0);
  document.querySelectorAll('.cart-count, #cartCount').forEach(el => {
    el.textContent = count;
    el.closest('[aria-label*="Cart"]')?.setAttribute('aria-label', 'Cart, ' + count + ' items');
  });
}

function addToCart(name, price) {
  const items = readCart();
  const found = items.find(it => it.name === name);
  if (found) found.qty += 1;
  else items.push({ name, price, qty: 1 });
  writeCart(items);
  const total = items.reduce((s, it) => s + it.price * it.qty, 0);
  const toast = document.getElementById('cartToast');
  const toastText = document.getElementById('cartToastText');
  if (toast && toastText) {
    toastText.textContent = name + ' added! Total: Rs. ' + total.toLocaleString();
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
  }
  renderCheckoutBar();
}

function renderCheckoutBar() {
  const bar = document.getElementById('checkoutBar');
  if (!bar) return;
  const items = readCart();
  if (items.length === 0) { bar.classList.remove('show'); return; }
  const total = items.reduce((s, it) => s + it.price * it.qty, 0);
  const count = items.reduce((s, it) => s + it.qty, 0);
  const itemsLabel = bar.querySelector('.cob-items');
  const totalLabel = bar.querySelector('.cob-total');
  if (itemsLabel) itemsLabel.textContent = count + (count === 1 ? ' item' : ' items');
  if (totalLabel) totalLabel.textContent = 'Rs. ' + total.toLocaleString();
  bar.classList.add('show');
}

async function placeOrder() {
  const items = readCart();
  if (items.length === 0) return;
  const btn = document.getElementById('placeOrderBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Placing order...'; }
  try {
    const data = await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items,
        address: localStorage.getItem('zr_address') || 'Model Town, Lahore',
        paymentMethod: 'cash',
      }),
    });
    localStorage.removeItem('zr_cart');
    localStorage.setItem('zr_last_order', data.order.id);
    window.location.href = 'track.html?order=' + encodeURIComponent(data.order.id);
  } catch (e) {
    if (btn) { btn.disabled = false; btn.innerHTML = 'Checkout <i class="fa-solid fa-arrow-right"></i>'; }
    alert('Could not place order: ' + e.message);
  }
}

// ── MENU PAGE FILTERS ──────────────────────────────────────────────
let activeCategory = 'all';

function filterTag(btn, cat) {
  document.querySelectorAll('.ftag').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true');
  document.querySelectorAll('.ftag').forEach(b => { if (b !== btn) b.setAttribute('aria-pressed', 'false'); });
  activeCategory = cat;
  applyFilters();
}

function filterMenu() {
  applyFilters();
  toggleSearchClear('searchInput', 'searchClear');
}

function clearMenuSearch() {
  const input = document.getElementById('searchInput');
  if (input) { input.value = ''; input.focus(); }
  filterMenu();
}

function applyFilters() {
  const query = (document.getElementById('searchInput') || {}).value || '';
  const cards = document.querySelectorAll('.menu-card');
  let visible = 0;
  cards.forEach(card => {
    const cat = card.dataset.cat || '';
    const name = card.querySelector('h3') ? card.querySelector('h3').textContent.toLowerCase() : '';
    const desc = card.querySelector('p') ? card.querySelector('p').textContent.toLowerCase() : '';
    const q = query.toLowerCase();
    const catMatch = activeCategory === 'all' || cat === activeCategory;
    const searchMatch = !q || name.includes(q) || desc.includes(q) || cat.includes(q);
    const show = catMatch && searchMatch;
    card.style.display = show ? '' : 'none';
    if (show) visible++;
  });
  const empty = document.getElementById('menuEmpty');
  if (empty) empty.style.display = visible === 0 ? '' : 'none';
}

function toggleSearchClear(inputId, btnId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  if (!input || !btn) return;
  if (input.value && input.value.length > 0) btn.classList.add('show');
  else btn.classList.remove('show');
}

// AUTO-APPLY CATEGORY FROM URL
(function applyCatFromURL() {
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('cat');
  if (cat) {
    activeCategory = cat;
    const btn = document.querySelector('.ftag[onclick*="' + cat + '"]');
    if (btn) {
      document.querySelectorAll('.ftag').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    applyFilters();
  }
})();

// ── HERO SEARCH ────────────────────────────────────────────────────
function setupHeroSearch() {
  const heroBtn = document.querySelector('.hero-search button');
  const heroInput = document.querySelector('.hero-search input');
  if (!heroBtn || !heroInput) return;
  function go() {
    const v = heroInput.value.trim();
    if (v) localStorage.setItem('zr_address', v);
    window.location.href = 'menu.html';
  }
  heroBtn.addEventListener('click', go);
  heroInput.addEventListener('keypress', e => { if (e.key === 'Enter') go(); });
}

// ── TRACK ORDER ────────────────────────────────────────────────────
// trackOrder() stub — track.html overrides this with full SSE version
if (typeof loadOrder === 'undefined') {
  window.trackOrder = function() {
    const panel = document.getElementById('trackPanel');
    if (panel) {
      panel.style.display = 'grid';
      setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  };
} else {
  // track.html has loadOrder() — its inline script defines trackOrder() after main.js loads
  window.trackOrder = window.trackOrder || function(){};
}

// ── SCROLL REVEAL (FADE-UP) ─────────────────────────────────────────
// ★ ENHANCED: smoother fade-up with staggered delay support
function revealOnScroll() {
  document.querySelectorAll('.reveal:not(.revealed)').forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight - 60) {
      el.classList.add('revealed');
    }
  });
}

// ── ACCESSIBILITY PANEL ────────────────────────────────────────────
function toggleA11y() {
  const panel = document.getElementById('a11yPanel');
  const toggle = document.getElementById('a11yToggle');
  if (!panel) return;
  const isOpen = panel.classList.toggle('open');
  if (toggle) toggle.setAttribute('aria-expanded', String(isOpen));
}

let baseFontSize = parseInt(localStorage.getItem('zr_fontsize') || '16');
function changeFont(delta) {
  baseFontSize = Math.max(12, Math.min(24, baseFontSize + delta));
  document.documentElement.style.fontSize = baseFontSize + 'px';
  localStorage.setItem('zr_fontsize', baseFontSize);
}

function toggleContrast() {
  const sw = document.getElementById('contrastSwitch');
  const isOn = document.body.classList.toggle('high-contrast');
  if (sw) { sw.classList.toggle('on', isOn); sw.setAttribute('aria-checked', String(isOn)); }
  localStorage.setItem('zr_hc', isOn ? '1' : '0');
}

function toggleDyslexia() {
  const sw = document.getElementById('dyslexiaSwitch');
  const isOn = document.body.classList.toggle('dyslexic-font');
  if (sw) { sw.classList.toggle('on', isOn); sw.setAttribute('aria-checked', String(isOn)); }
  localStorage.setItem('zr_dyslexia', isOn ? '1' : '0');
}

function toggleCursorSize() {
  const sw = document.getElementById('cursorSwitch');
  const isOn = document.body.classList.toggle('large-cursor');
  if (sw) { sw.classList.toggle('on', isOn); sw.setAttribute('aria-checked', String(isOn)); }
  if (cursor) { cursor.style.width = isOn ? '18px' : ''; cursor.style.height = isOn ? '18px' : ''; }
}

// Restore accessibility preferences
(function restoreA11y() {
  if (localStorage.getItem('zr_hc') === '1') {
    document.body.classList.add('high-contrast');
    const sw = document.getElementById('contrastSwitch');
    if (sw) { sw.classList.add('on'); sw.setAttribute('aria-checked', 'true'); }
  }
  if (localStorage.getItem('zr_dyslexia') === '1') {
    document.body.classList.add('dyslexic-font');
    const sw = document.getElementById('dyslexiaSwitch');
    if (sw) { sw.classList.add('on'); sw.setAttribute('aria-checked', 'true'); }
  }
  const fs = localStorage.getItem('zr_fontsize');
  if (fs) document.documentElement.style.fontSize = fs + 'px';
})();

// ════════════════════════════════════════════════════════════════════
// ★ NEW FEATURE 1: PAGE LOAD FADE-IN ANIMATION
// ════════════════════════════════════════════════════════════════════
// Body starts invisible (opacity:0 set in CSS) and fades in after load
window.addEventListener('load', () => {
  document.body.classList.add('page-loaded');
});

// ════════════════════════════════════════════════════════════════════
// ★ NEW FEATURE 4: DARK / LIGHT MODE TOGGLE
// ════════════════════════════════════════════════════════════════════
function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  localStorage.setItem('zr_theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const btn = document.getElementById('themeToggleBtn');
  if (!btn) return;
  if (theme === 'light') {
    btn.setAttribute('title', 'Switch to Dark Mode');
    btn.setAttribute('aria-label', 'Switch to Dark Mode');
  } else {
    btn.setAttribute('title', 'Switch to Light Mode');
    btn.setAttribute('aria-label', 'Switch to Light Mode');
  }
}

// Restore saved theme preference on page load (runs immediately)
(function restoreTheme() {
  const saved = localStorage.getItem('zr_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
})();

// ── INIT ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  revealOnScroll();
  handleScrollBtns();
  renderCartCount();
  renderCheckoutBar();
  setupHeroSearch();
  toggleSearchClear('searchInput', 'searchClear');

  // ARIA button roles for filter tags
  document.querySelectorAll('.ftag').forEach(btn => {
    btn.setAttribute('role', 'button');
    btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false');
  });

  // Images without alt
  document.querySelectorAll('img:not([alt])').forEach(img => { img.alt = ''; });

  // Close a11y panel on outside click
  document.addEventListener('click', (e) => {
    const panel = document.getElementById('a11yPanel');
    const toggle = document.getElementById('a11yToggle');
    if (panel && panel.classList.contains('open') && !panel.contains(e.target) && e.target !== toggle && !toggle?.contains(e.target)) {
      panel.classList.remove('open');
    }
  });
});

// Close mobile menu on link click
document.querySelectorAll('.mobile-menu a').forEach(a => {
  a.addEventListener('click', () => {
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
  });
});

// ══════════════════════════════════════════════════════════
// NAV SEARCH WITH CATEGORY SUPPORT + MENU_DATA
// ══════════════════════════════════════════════════════════

const MENU_DATA = [
  { name: 'Wood-fired Margherita', cat: 'pizza', price: 850, img: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=80&h=80&fit=crop' },
  { name: 'BBQ Chicken Pizza', cat: 'pizza', price: 1100, img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=80&h=80&fit=crop' },
  { name: 'Smash Double Burger', cat: 'burger', price: 950, img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=80&h=80&fit=crop' },
  { name: 'Spicy Zinger', cat: 'burger', price: 550, img: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=80&h=80&fit=crop' },
  { name: 'Dum Chicken Biryani', cat: 'biryani', price: 450, img: 'images/biryani.jpg' },
  { name: 'Karahi Gosht', cat: 'desi', price: 680, img: 'images/karahi.jpg' },
  { name: 'Mango Lassi', cat: 'drinks', price: 180, img: 'images/lassi.jpg' },
  { name: 'Gulab Jamun Box', cat: 'dessert', price: 250, img: 'images/gulabjamun.jpg' },
  { name: 'Nihari + Naan', cat: 'desi', price: 380, img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=80&h=80&fit=crop' },
  { name: 'Shawarma Roll', cat: 'shawarma', price: 320, img: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=80&h=80&fit=crop' },
];

function openNavSearch() {
  const ov = document.getElementById('navSearchOverlay');
  if (ov) { ov.style.display = 'flex'; setTimeout(() => { ov.classList.add('open'); document.getElementById('navSearchInput')?.focus(); }, 10); }
  document.addEventListener('keydown', escapeSearch);
}
function closeNavSearch() {
  const ov = document.getElementById('navSearchOverlay');
  if (ov) { ov.classList.remove('open'); setTimeout(() => ov.style.display = 'none', 300); }
  document.removeEventListener('keydown', escapeSearch);
}
function escapeSearch(e) { if (e.key === 'Escape') closeNavSearch(); }

function liveSearch() {
  const input = document.getElementById('navSearchInput');
  const cat = (document.getElementById('navSearchCat') || {}).value || 'all';
  const q = (input ? input.value : '').toLowerCase().trim();
  const box = document.getElementById('navSearchSuggestions');
  if (!box) return;
  if (!q) { box.innerHTML = ''; return; }
  const results = MENU_DATA.filter(item => {
    const catMatch = cat === 'all' || item.cat === cat;
    const textMatch = item.name.toLowerCase().includes(q) || item.cat.includes(q);
    return catMatch && textMatch;
  });
  if (!results.length) {
    box.innerHTML = `<div class="nav-sugg-empty"><i class="fa-solid fa-bowl-food"></i><p>No results for "<strong>${q}</strong>"</p><button class="cta-btn" onclick="goSearch()" style="font-size:13px;padding:10px 20px">Browse Full Menu</button></div>`;
    return;
  }
  box.innerHTML = `<div class="nav-sugg-label">Results (${results.length})</div>` + results.map(item => `
    <button class="nav-sugg-row" onclick="window.location.href='menu.html'">
      <div class="nav-sugg-thumb"><img src="${item.img}" alt="${item.name}"/></div>
      <div class="nav-sugg-text"><strong>${item.name}</strong><small>${item.cat}</small></div>
      <div class="nav-sugg-price">Rs. ${item.price.toLocaleString()}</div>
    </button>`).join('');
}

function goSearch() {
  const q = document.getElementById('navSearchInput')?.value || '';
  const cat = document.getElementById('navSearchCat')?.value || 'all';
  if (q) localStorage.setItem('zr_search', q);
  if (cat !== 'all') localStorage.setItem('zr_cat', cat);
  window.location.href = 'menu.html';
  closeNavSearch();
}
