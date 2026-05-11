/* ═══════════════════════════════════════════════
   ZESTRUSH ADMIN — admin.js
   ═══════════════════════════════════════════════ */

const LOCAL_API_ORIGIN = (
  window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
) ? `${window.location.protocol}//${window.location.hostname}:3000` : '';
const ADMIN_API_BASE = `${LOCAL_API_ORIGIN}/admin/api/`;
const adminUrl = (path) => ADMIN_API_BASE + path.replace(/^\/+/, '');

const ADMIN = {
  token: localStorage.getItem('zr_admin_token'),
  _charts: {},

  // ── Core API helper ──────────────────────────
  async api(path, opts = {}) {
    const res = await fetch(adminUrl(path), {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + ADMIN.token,
        ...(opts.headers || {}),
      },
      ...opts,
    });
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) throw new Error((data && data.error) || ('Request failed: ' + res.status));
    return data;
  },

  // ── Notifications ────────────────────────────
  showAlert(msg, type = 'ok') {
    const c = document.getElementById('alertContainer');
    const el = document.createElement('div');
    el.className = 'alert' + (type === 'err' ? ' err' : '');
    el.innerHTML = (type === 'err' ? '<i class="fa-solid fa-xmark"></i> ' : '<i class="fa-solid fa-check"></i> ') + msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  },

  // ── Navigation ───────────────────────────────
  nav(section, btn) {
    document.querySelectorAll('.adm-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.sb-link').forEach(b => b.classList.remove('active'));
    const sec = document.getElementById('sec-' + section);
    if (sec) sec.classList.add('active');
    if (btn) btn.classList.add('active');

    const titles = {
      dashboard:'Dashboard', menu:'Menu Items', categories:'Categories',
      users:'Users', inventory:'Inventory', orders:'Transactions',
      messages:'Messages', reports:'Reports & Analytics',
    };
    const tb = document.getElementById('topbarTitle');
    if (tb) tb.textContent = titles[section] || section;

    // Lazy-load section data
    if (section === 'dashboard')  ADMIN.dashboard.load();
    if (section === 'menu')       ADMIN.menu.load();
    if (section === 'categories') ADMIN.cats.load();
    if (section === 'users')      ADMIN.users.load();
    if (section === 'inventory')  ADMIN.inventory.load();
    if (section === 'orders')     ADMIN.orders.load();
    if (section === 'messages')   ADMIN.messages.load();
    if (section === 'reports')    ADMIN.reports.load();

    closeSidebar();
  },

  // ── Logout ───────────────────────────────────
  async logout() {
    try { await ADMIN.api('/logout', { method: 'POST' }); } catch (_) {}
    localStorage.removeItem('zr_admin_token');
    localStorage.removeItem('zr_admin_info');
    window.location.href = 'login.html';
  },

  // ── Auth guard ───────────────────────────────
  async init() {
    if (!ADMIN.token) { window.location.href = 'login.html'; return; }
    try {
      const data = await ADMIN.api('/me');
      if (!data || !data.admin) throw new Error();
      const name = document.getElementById('sbAdminName');
      const role = document.getElementById('sbAdminRole');
      if (name) name.textContent = data.admin.name;
      if (role) role.textContent = data.admin.role;
    } catch (_) {
      localStorage.removeItem('zr_admin_token');
      window.location.href = 'login.html';
      return;
    }
    ADMIN.dashboard.load();
  },

  // ══════════════════════════════════════════════
  // DASHBOARD
  // ══════════════════════════════════════════════
  dashboard: {
    async load() {
      try {
        const [stats, rep] = await Promise.all([ADMIN.api('/stats'), ADMIN.api('/reports')]);
        ADMIN.dashboard._renderStats(stats);
        ADMIN.dashboard._renderRecent(rep);
        ADMIN.dashboard._renderTopItems(rep.topItems || []);
        // Update sidebar badges
        const lsEl = document.getElementById('sbLowStock');
        if (lsEl) { lsEl.style.display = stats.lowStockItems > 0 ? '' : 'none'; }
        const msgEl = document.getElementById('sbMsgBadge');
        if (msgEl) {
          msgEl.textContent = stats.unreadMessages;
          msgEl.style.display = stats.unreadMessages > 0 ? '' : 'none';
        }
      } catch (e) { ADMIN.showAlert('Failed to load dashboard: ' + e.message, 'err'); }
    },
    _renderStats(s) {
      const grid = document.getElementById('statsGrid');
      if (!grid) return;
      grid.innerHTML = `
        <div class="stat-card"><div class="sc-icon red"><i class="fa-solid fa-receipt"></i></div><div class="sc-label">Total Orders</div><div class="sc-value">${s.totalOrders}</div><div class="sc-sub">Today: ${s.todayOrders}</div></div>
        <div class="stat-card"><div class="sc-icon green"><i class="fa-solid fa-coins"></i></div><div class="sc-label">Total Revenue</div><div class="sc-value">Rs.${(s.totalRevenue||0).toLocaleString()}</div><div class="sc-sub">Today: Rs.${(s.todayRevenue||0).toLocaleString()}</div></div>
        <div class="stat-card"><div class="sc-icon blue"><i class="fa-solid fa-users"></i></div><div class="sc-label">Registered Users</div><div class="sc-value">${s.totalUsers}</div></div>
        <div class="stat-card"><div class="sc-icon yellow"><i class="fa-solid fa-utensils"></i></div><div class="sc-label">Active Menu Items</div><div class="sc-value">${s.activeMenuItems}</div><div class="sc-sub">${s.lowStockItems} low stock</div></div>
        <div class="stat-card"><div class="sc-icon red"><i class="fa-solid fa-envelope-open"></i></div><div class="sc-label">Unread Messages</div><div class="sc-value">${s.unreadMessages}</div></div>
      `;
    },
    _renderRecent(rep) {
      const tb = document.getElementById('recentOrdersTbody');
      if (!tb) return;
      ADMIN.api('/orders?limit=6').then(data => {
        if (!data.orders.length) { tb.innerHTML = '<tr><td colspan="4"><div class="empty-state"><i class="fa-solid fa-inbox"></i><p>No orders yet</p></div></td></tr>'; return; }
        tb.innerHTML = data.orders.map(o => `
          <tr>
            <td class="td-name">${o.id}</td>
            <td>Rs. ${o.total.toLocaleString()}</td>
            <td>${statusBadge(o.status)}</td>
            <td class="td-sub">${timeAgo(o.createdAt)}</td>
          </tr>`).join('');
      }).catch(() => {});
    },
    _renderTopItems(items) {
      const tb = document.getElementById('topItemsTbody');
      if (!tb || !items.length) { if(tb) tb.innerHTML = '<tr><td colspan="2" class="td-sub" style="text-align:center;padding:20px">No data</td></tr>'; return; }
      tb.innerHTML = items.map((it, i) => `
        <tr>
          <td class="td-name">${i===0?'🥇':i===1?'🥈':i===2?'🥉':'  '} ${esc(it.name)}</td>
          <td><strong>${it.qty}</strong> sold</td>
        </tr>`).join('');
    },
  },

  // ══════════════════════════════════════════════
  // MENU ITEMS
  // ══════════════════════════════════════════════
  menu: {
    _items: [],
    _cats: [],
    async load() {
      try {
        const [mData, cData] = await Promise.all([ADMIN.api('/menu'), ADMIN.api('/categories')]);
        ADMIN.menu._items = mData.items || [];
        ADMIN.menu._cats  = cData.categories || [];
        ADMIN.menu._populateCatFilter();
        ADMIN.menu._render(ADMIN.menu._items);
      } catch (e) { ADMIN.showAlert('Failed to load menu: ' + e.message, 'err'); }
    },
    _populateCatFilter() {
      const sel = document.getElementById('menuCatFilter');
      if (!sel) return;
      const cur = sel.value;
      sel.innerHTML = '<option value="">All Categories</option>' +
        ADMIN.menu._cats.map(c => `<option value="${esc(c.slug)}">${esc(c.icon)} ${esc(c.name)}</option>`).join('');
      sel.value = cur;
      // Also populate modal category select
      const ms = document.getElementById('miCategory');
      if (ms) ms.innerHTML = '<option value="">— pick one —</option>' +
        ADMIN.menu._cats.map(c => `<option value="${esc(c.slug)}">${esc(c.icon)} ${esc(c.name)}</option>`).join('');
    },
    filter() {
      const q   = (document.getElementById('menuSearch')?.value || '').toLowerCase();
      const cat = document.getElementById('menuCatFilter')?.value || '';
      const filtered = ADMIN.menu._items.filter(it =>
        (!q || it.name.toLowerCase().includes(q) || it.description?.toLowerCase().includes(q)) &&
        (!cat || it.category === cat)
      );
      ADMIN.menu._render(filtered);
    },
    _render(items) {
      const tb = document.getElementById('menuTbody');
      if (!tb) return;
      if (!items.length) {
        tb.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-utensils"></i><p>No items found</p></div></td></tr>'; return;
      }
      tb.innerHTML = items.map(it => `
        <tr>
          <td><div style="display:flex;align-items:center;gap:10px">
            <img class="td-img" src="${esc(it.image)}" alt="${esc(it.name)}" onerror="this.src='https://via.placeholder.com/44'"/>
            <div>
              <div class="td-name">${esc(it.name)}</div>
              ${it.badge ? `<span class="badge badge-red" style="font-size:.7rem">${esc(it.badge)}</span>` : ''}
            </div>
          </div></td>
          <td class="td-sub">${esc(it.category)}</td>
          <td><strong>Rs. ${it.price.toLocaleString()}</strong></td>
          <td>${it.stock < 0 ? '<span class="td-sub">∞</span>' : `<span class="${it.stock < 10 ? 'badge badge-red' : 'badge badge-green'}">${it.stock}</span>`}</td>
          <td>${it.isAvailable ? '<span class="badge badge-green"><i class="fa-solid fa-circle"></i> Live</span>' : '<span class="badge badge-muted">Offline</span>'}</td>
          <td style="text-align:right">
            <button class="btn btn-outline btn-sm btn-icon" title="Edit" onclick="ADMIN.menu.openEdit('${it.id}')"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-sm btn-icon" style="background:rgba(230,57,70,.15);color:var(--accent);border:none" title="Delete" onclick="ADMIN.menu.delete('${it.id}','${esc(it.name)}')"><i class="fa-solid fa-trash"></i></button>
          </td>
        </tr>`).join('');
    },
    openAdd() {
      document.getElementById('menuItemId').value = '';
      document.getElementById('menuModalTitle').textContent = 'Add Menu Item';
      document.getElementById('menuForm').reset();
      document.getElementById('miAvailable').checked = true;
      document.getElementById('miStock').value = '-1';
      document.getElementById('menuFormError').style.display = 'none';
      ADMIN.menu._populateCatFilter();
      document.getElementById('modalMenu').classList.add('open');
    },
    openEdit(id) {
      const it = ADMIN.menu._items.find(i => i.id === id);
      if (!it) return;
      document.getElementById('menuItemId').value = it.id;
      document.getElementById('menuModalTitle').textContent = 'Edit Menu Item';
      document.getElementById('miName').value     = it.name;
      document.getElementById('miCategory').value = it.category;
      document.getElementById('miPrice').value    = it.price;
      document.getElementById('miPrep').value     = it.prepMinutes;
      document.getElementById('miDesc').value     = it.description || '';
      document.getElementById('miImage').value    = it.image || '';
      document.getElementById('miBadge').value    = it.badge || '';
      document.getElementById('miStock').value    = it.stock;
      document.getElementById('miAvailable').checked = it.isAvailable;
      document.getElementById('menuFormError').style.display = 'none';
      document.getElementById('modalMenu').classList.add('open');
    },
    closeModal() { document.getElementById('modalMenu').classList.remove('open'); },
    async save(e) {
      e.preventDefault();
      const id  = document.getElementById('menuItemId').value;
      const btn = document.getElementById('menuSaveBtn');
      const errEl = document.getElementById('menuFormError');
      errEl.style.display = 'none';
      const body = {
        name:        document.getElementById('miName').value.trim(),
        category:    document.getElementById('miCategory').value,
        price:       Number(document.getElementById('miPrice').value),
        prepMinutes: Number(document.getElementById('miPrep').value) || 20,
        description: document.getElementById('miDesc').value.trim(),
        image:       document.getElementById('miImage').value.trim(),
        badge:       document.getElementById('miBadge').value.trim() || undefined,
        stock:       Number(document.getElementById('miStock').value),
        isAvailable: document.getElementById('miAvailable').checked,
      };
      if (!body.name || !body.category || !body.price) {
        errEl.textContent = 'Name, category and price are required.';
        errEl.style.display = 'block'; return;
      }
      btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
      try {
        if (id) {
          await ADMIN.api('/menu/' + id, { method: 'PUT', body: JSON.stringify(body) });
          ADMIN.showAlert('Item updated!');
        } else {
          await ADMIN.api('/menu', { method: 'POST', body: JSON.stringify(body) });
          ADMIN.showAlert('Item added!');
        }
        ADMIN.menu.closeModal();
        ADMIN.menu.load();
      } catch (ex) {
        errEl.textContent = ex.message;
        errEl.style.display = 'block';
      } finally {
        btn.disabled = false; btn.innerHTML = 'Save Item';
      }
    },
    async delete(id, name) {
      if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
      try {
        await ADMIN.api('/menu/' + id, { method: 'DELETE' });
        ADMIN.showAlert(name + ' deleted.');
        ADMIN.menu.load();
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
  },

  // ══════════════════════════════════════════════
  // CATEGORIES
  // ══════════════════════════════════════════════
  cats: {
    _items: [],
    async load() {
      try {
        const data = await ADMIN.api('/categories');
        ADMIN.cats._items = data.categories || [];
        ADMIN.cats._render();
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
    _render() {
      const grid = document.getElementById('catGrid');
      if (!grid) return;
      if (!ADMIN.cats._items.length) {
        grid.innerHTML = '<div class="empty-state"><i class="fa-solid fa-tags"></i><p>No categories</p></div>'; return;
      }
      grid.innerHTML = ADMIN.cats._items.map(c => `
        <div class="cat-card">
          <div class="cat-icon">${c.icon}</div>
          <div class="cat-name">${esc(c.name)}</div>
          <div style="font-size:.75rem;color:var(--muted);margin-top:2px">${c.active ? '<span style="color:var(--green)">●</span> Active' : '<span style="color:var(--muted)">● Inactive</span>'}</div>
          <div class="cat-actions">
            <button class="btn btn-outline btn-sm" onclick="ADMIN.cats.openEdit('${c.id}')"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-sm" style="background:rgba(230,57,70,.15);color:var(--accent);border:none" onclick="ADMIN.cats.delete('${c.id}','${esc(c.name)}')"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>`).join('');
    },
    openAdd() {
      document.getElementById('catId').value = '';
      document.getElementById('catModalTitle').textContent = 'Add Category';
      document.getElementById('catForm').reset();
      document.getElementById('catFormError').style.display = 'none';
      document.getElementById('modalCat').classList.add('open');
    },
    openEdit(id) {
      const c = ADMIN.cats._items.find(x => x.id === id);
      if (!c) return;
      document.getElementById('catId').value   = c.id;
      document.getElementById('catModalTitle').textContent = 'Edit Category';
      document.getElementById('catName').value = c.name;
      document.getElementById('catIcon').value = c.icon;
      document.getElementById('catFormError').style.display = 'none';
      document.getElementById('modalCat').classList.add('open');
    },
    closeModal() { document.getElementById('modalCat').classList.remove('open'); },
    async save(e) {
      e.preventDefault();
      const id   = document.getElementById('catId').value;
      const body = { name: document.getElementById('catName').value.trim(), icon: document.getElementById('catIcon').value.trim() || '🍽' };
      const errEl = document.getElementById('catFormError');
      errEl.style.display = 'none';
      if (!body.name) { errEl.textContent = 'Name is required.'; errEl.style.display = 'block'; return; }
      try {
        if (id) await ADMIN.api('/categories/' + id, { method: 'PUT', body: JSON.stringify(body) });
        else    await ADMIN.api('/categories', { method: 'POST', body: JSON.stringify(body) });
        ADMIN.showAlert(id ? 'Category updated!' : 'Category added!');
        ADMIN.cats.closeModal();
        ADMIN.cats.load();
      } catch (ex) { errEl.textContent = ex.message; errEl.style.display = 'block'; }
    },
    async delete(id, name) {
      if (!confirm(`Delete category "${name}"?`)) return;
      try { await ADMIN.api('/categories/' + id, { method: 'DELETE' }); ADMIN.showAlert(name + ' deleted.'); ADMIN.cats.load(); }
      catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
  },

  // ══════════════════════════════════════════════
  // USERS
  // ══════════════════════════════════════════════
  users: {
    _items: [],
    async load() {
      try {
        const data = await ADMIN.api('/users');
        ADMIN.users._items = data.users || [];
        ADMIN.users._render(ADMIN.users._items);
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
    filter() {
      const q = (document.getElementById('userSearch')?.value || '').toLowerCase();
      ADMIN.users._render(ADMIN.users._items.filter(u =>
        !q || (u.email||'').includes(q) || ((u.firstName||'')+(u.lastName||'')).toLowerCase().includes(q)
      ));
    },
    _render(items) {
      const tb = document.getElementById('usersTbody');
      if (!tb) return;
      if (!items.length) { tb.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-users"></i><p>No users found</p></div></td></tr>'; return; }
      tb.innerHTML = items.map(u => `
        <tr>
          <td class="td-name">${esc((u.firstName||'') + ' ' + (u.lastName||'')).trim() || '—'}</td>
          <td>${esc(u.email)}</td>
          <td class="td-sub">${esc(u.phone||'—')}</td>
          <td class="td-sub">${new Date(u.createdAt).toLocaleDateString()}</td>
          <td>${u.active ? '<span class="badge badge-green">Active</span>' : '<span class="badge badge-red">Disabled</span>'}</td>
          <td style="text-align:right">
            <button class="btn btn-sm btn-outline" onclick="ADMIN.users.toggle('${u.id}')">
              ${u.active ? '<i class="fa-solid fa-ban"></i> Disable' : '<i class="fa-solid fa-check"></i> Enable'}
            </button>
          </td>
        </tr>`).join('');
    },
    async toggle(id) {
      try {
        const data = await ADMIN.api('/users/' + id + '/toggle', { method: 'PUT' });
        ADMIN.showAlert('User ' + (data.active ? 'enabled' : 'disabled') + '.');
        ADMIN.users.load();
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
  },

  // ══════════════════════════════════════════════
  // INVENTORY
  // ══════════════════════════════════════════════
  inventory: {
    async load() {
      try {
        const data = await ADMIN.api('/inventory');
        const items = data.items || [];
        const tb = document.getElementById('inventoryTbody');
        if (!tb) return;
        if (!items.length) { tb.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-boxes-stacked"></i><p>No items</p></div></td></tr>'; return; }
        tb.innerHTML = items.map(it => {
          const pct = it.stock < 0 ? 100 : Math.min(100, (it.stock / 60) * 100);
          const lvl = it.stock < 0 ? 'green' : it.stock < 5 ? 'critical' : it.stock < 15 ? 'low' : 'green';
          return `<tr>
            <td class="td-name">${esc(it.name)}</td>
            <td class="td-sub">${esc(it.category)}</td>
            <td>
              <input class="stock-input" type="number" id="stock_${it.id}"
                value="${it.stock < 0 ? '' : it.stock}" placeholder="∞" min="-1"/>
            </td>
            <td style="min-width:120px">
              <div class="stock-bar"><div class="stock-fill ${lvl}" style="width:${pct}%"></div></div>
              <div style="font-size:.72rem;color:var(--muted);margin-top:2px">
                ${it.stock < 0 ? 'Unlimited' : it.stock < 5 ? 'Critical' : it.stock < 15 ? 'Low stock' : 'In stock'}
              </div>
            </td>
            <td>
              <label class="toggle">
                <input type="checkbox" id="avail_${it.id}" ${it.isAvailable ? 'checked' : ''}
                  onchange="ADMIN.inventory.saveRow('${it.id}')"/>
                <span class="toggle-slider"></span>
              </label>
            </td>
            <td style="text-align:right">
              <button class="btn btn-sm btn-primary" onclick="ADMIN.inventory.saveRow('${it.id}')">
                <i class="fa-solid fa-floppy-disk"></i> Save
              </button>
            </td>
          </tr>`;
        }).join('');
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
    async saveRow(id) {
      const stockEl = document.getElementById('stock_' + id);
      const availEl = document.getElementById('avail_' + id);
      const stock = stockEl && stockEl.value !== '' ? Number(stockEl.value) : -1;
      const isAvailable = availEl ? availEl.checked : true;
      try {
        await ADMIN.api('/inventory/' + id, { method: 'PUT', body: JSON.stringify({ stock, isAvailable }) });
        ADMIN.showAlert('Inventory updated!');
        ADMIN.inventory.load();
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
  },

  // ══════════════════════════════════════════════
  // ORDERS / TRANSACTIONS
  // ══════════════════════════════════════════════
  orders: {
    _items: [],
    async load() {
      try {
        const data = await ADMIN.api('/orders');
        ADMIN.orders._items = data.orders || [];
        ADMIN.orders.filter();
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
    filter() {
      const q      = (document.getElementById('orderSearch')?.value || '').toLowerCase();
      const status = document.getElementById('ordersStatusFilter')?.value || '';
      const items  = ADMIN.orders._items.filter(o =>
        (!q || o.id.toLowerCase().includes(q) || (o.address||'').toLowerCase().includes(q)) &&
        (!status || o.status === status)
      );
      ADMIN.orders._render(items);
    },
    _render(items) {
      const tb = document.getElementById('ordersTbody');
      if (!tb) return;
      if (!items.length) { tb.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-receipt"></i><p>No orders found</p></div></td></tr>'; return; }
      tb.innerHTML = items.map(o => `
        <tr>
          <td class="td-name">${o.id}</td>
          <td class="td-sub" style="max-width:140px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(o.address)}">${esc(o.address)}</td>
          <td class="td-sub">${o.items.length} item${o.items.length!==1?'s':''}</td>
          <td><strong>Rs. ${o.total.toLocaleString()}</strong></td>
          <td>${o.paid ? '<span class="badge badge-green"><i class="fa-solid fa-credit-card"></i> Paid</span>' : '<span class="badge badge-yellow">COD</span>'}</td>
          <td>${statusBadge(o.status)}</td>
          <td class="td-sub">${timeAgo(o.createdAt)}</td>
          <td style="text-align:right">
            <select class="filter-bar" style="font-size:.75rem;padding:4px 8px;margin:0"
              onchange="ADMIN.orders.updateStatus('${o.id}',this.value)">
              ${['confirmed','preparing','on_the_way','delivered'].map(s =>
                `<option value="${s}" ${o.status===s?'selected':''}>${s.replace(/_/g,' ')}</option>`
              ).join('')}
            </select>
          </td>
        </tr>`).join('');
    },
    async updateStatus(id, status) {
      try {
        await ADMIN.api('/orders/' + id + '/status', { method: 'PUT', body: JSON.stringify({ status }) });
        ADMIN.showAlert('Order ' + id + ' → ' + status);
        ADMIN.orders.load();
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
  },

  // ══════════════════════════════════════════════
  // MESSAGES
  // ══════════════════════════════════════════════
  messages: {
    async load() {
      try {
        const data = await ADMIN.api('/messages');
        const msgs = data.messages || [];
        const tb = document.getElementById('msgTbody');
        if (!tb) return;
        if (!msgs.length) { tb.innerHTML = '<tr><td colspan="5"><div class="empty-state"><i class="fa-solid fa-envelope"></i><p>No messages yet</p></div></td></tr>'; return; }
        tb.innerHTML = msgs.map(m => `
          <tr style="${!m.read ? 'background:rgba(230,57,70,0.04)' : ''}">
            <td>
              <div class="td-name">${esc(m.name)}</div>
              <div class="td-sub">${esc(m.email)}</div>
            </td>
            <td><span class="badge badge-blue">${esc(m.subject)}</span></td>
            <td style="max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(m.message)}">${esc(m.message)}</td>
            <td class="td-sub">${new Date(m.createdAt).toLocaleString()}</td>
            <td style="text-align:right">
              ${m.read
                ? '<span class="badge badge-muted"><i class="fa-solid fa-check"></i> Read</span>'
                : `<button class="btn btn-sm btn-primary" onclick="ADMIN.messages.markRead('${m.id}')"><i class="fa-solid fa-envelope-open"></i> Mark Read</button>`
              }
            </td>
          </tr>`).join('');
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
    async markRead(id) {
      try {
        await ADMIN.api('/messages/' + id + '/read', { method: 'PUT' });
        ADMIN.showAlert('Marked as read.');
        ADMIN.messages.load();
        ADMIN.dashboard.load(); // refresh badge
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
  },

  // ══════════════════════════════════════════════
  // REPORTS
  // ══════════════════════════════════════════════
  reports: {
    async load() {
      try {
        const data = await ADMIN.api('/reports');
        ADMIN.reports._renderSummary(data);
        ADMIN.reports._renderCharts(data);
      } catch (e) { ADMIN.showAlert(e.message, 'err'); }
    },
    _renderSummary(data) {
      const el = document.getElementById('reportStats');
      if (!el) return;
      el.innerHTML = `
        <div class="stat-card"><div class="sc-icon green"><i class="fa-solid fa-coins"></i></div><div class="sc-label">Total Revenue</div><div class="sc-value">Rs.${(data.totalRevenue||0).toLocaleString()}</div></div>
        <div class="stat-card"><div class="sc-icon red"><i class="fa-solid fa-receipt"></i></div><div class="sc-label">Total Orders</div><div class="sc-value">${data.totalOrders||0}</div></div>
        <div class="stat-card"><div class="sc-icon blue"><i class="fa-solid fa-truck"></i></div><div class="sc-label">Delivered</div><div class="sc-value">${data.deliveredOrders||0}</div></div>
        <div class="stat-card"><div class="sc-icon yellow"><i class="fa-solid fa-percent"></i></div><div class="sc-label">Delivery Rate</div><div class="sc-value">${data.totalOrders ? Math.round((data.deliveredOrders/data.totalOrders)*100) : 0}%</div></div>
      `;
    },
    _renderCharts(data) {
      const chartDefaults = {
        color: '#7878a0',
        borderColor: 'rgba(255,255,255,0.06)',
      };
      Chart.defaults.color = chartDefaults.color;
      Chart.defaults.borderColor = chartDefaults.borderColor;

      // Revenue line chart
      const revCanvas = document.getElementById('chartRevenue');
      if (revCanvas) {
        if (ADMIN._charts.rev) ADMIN._charts.rev.destroy();
        const days = data.revenueByDay || [];
        ADMIN._charts.rev = new Chart(revCanvas, {
          type: 'line',
          data: {
            labels: days.map(d => d.label),
            datasets: [{
              label: 'Revenue (Rs.)',
              data: days.map(d => d.revenue),
              borderColor: '#E63946',
              backgroundColor: 'rgba(230,57,70,0.12)',
              fill: true, tension: 0.4, pointRadius: 5,
              pointBackgroundColor: '#E63946',
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: true,
            plugins: { legend: { display: false } },
            scales: {
              y: { ticks: { callback: v => 'Rs.' + v.toLocaleString() } },
              x: { grid: { color: 'rgba(255,255,255,0.04)' } },
            },
          },
        });
      }

      // Status doughnut
      const stCanvas = document.getElementById('chartStatus');
      if (stCanvas) {
        if (ADMIN._charts.st) ADMIN._charts.st.destroy();
        const sc = data.statusCounts || {};
        ADMIN._charts.st = new Chart(stCanvas, {
          type: 'doughnut',
          data: {
            labels: ['Confirmed', 'Preparing', 'On The Way', 'Delivered'],
            datasets: [{
              data: [sc.confirmed||0, sc.preparing||0, sc.on_the_way||0, sc.delivered||0],
              backgroundColor: ['#118ab2','#FFD166','#E63946','#06d6a0'],
              borderWidth: 0,
            }],
          },
          options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom' } } },
        });
      }

      // Top items bar
      const itCanvas = document.getElementById('chartItems');
      if (itCanvas) {
        if (ADMIN._charts.it) ADMIN._charts.it.destroy();
        const top = (data.topItems || []).slice(0, 6);
        ADMIN._charts.it = new Chart(itCanvas, {
          type: 'bar',
          data: {
            labels: top.map(t => t.name),
            datasets: [{
              label: 'Units Sold',
              data: top.map(t => t.qty),
              backgroundColor: ['#E63946','#FFD166','#06d6a0','#118ab2','#E63946','#FFD166'],
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: true,
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: { x: { grid: { color: 'rgba(255,255,255,0.04)' } } },
          },
        });
      }
    },
  },
};

// ── Sidebar toggle (mobile) ──────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sbOverlay').classList.toggle('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sbOverlay').classList.remove('open');
}

// ── Helpers ──────────────────────────────────────────────────────
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])
  );
}
function timeAgo(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60)  return s + 's ago';
  if (s < 3600) return Math.round(s/60) + 'm ago';
  if (s < 86400) return Math.round(s/3600) + 'h ago';
  return Math.round(s/86400) + 'd ago';
}
function statusBadge(s) {
  const map = {
    confirmed:  ['badge-blue',   'Confirmed'],
    preparing:  ['badge-yellow', 'Preparing'],
    on_the_way: ['badge-red',    'On The Way'],
    delivered:  ['badge-green',  'Delivered'],
  };
  const [cls, label] = map[s] || ['badge-muted', s];
  return `<span class="badge ${cls}">${label}</span>`;
}

// Close modals on backdrop click
document.querySelectorAll('.modal-backdrop').forEach(bd => {
  bd.addEventListener('click', e => {
    if (e.target === bd) bd.classList.remove('open');
  });
});

// Close modals on Escape
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
    closeSidebar();
  }
});

// Boot
document.addEventListener('DOMContentLoaded', () => ADMIN.init());
