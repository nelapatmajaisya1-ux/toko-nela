const STORAGE_KEYS = {
  users: 'hn_users',
  currentUser: 'hn_current_user',
  products: '',
  categories: 'hn_categories',
  brands: 'hn_brands',
  collections: 'hn_collections',
  banners: 'hn_banners',
  chatbotRules: 'hn_chatbot_rules',
  reviews: 'hn_reviews',
  cart: 'hn_cart',
  orders: 'hn_orders',
  coupons: 'hn_coupons',
  shippings: 'hn_shippings',
  settings: 'hn_settings'
};

const loadJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || JSON.parse(JSON.stringify(fallback));
  } catch {
    return JSON.parse(JSON.stringify(fallback));
  }
};

let state = {
  users: loadJson(STORAGE_KEYS.users, DEFAULT_USERS),
  currentUser: loadJson(STORAGE_KEYS.currentUser, null),
  products: loadJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS),
  categories: loadJson(STORAGE_KEYS.categories, DEFAULT_CATEGORIES),
  brands: loadJson(STORAGE_KEYS.brands, DEFAULT_BRANDS),
  collections: loadJson(STORAGE_KEYS.collections, DEFAULT_COLLECTIONS),
  banners: loadJson(STORAGE_KEYS.banners, DEFAULT_BANNERS),
  chatbotRules: loadJson(STORAGE_KEYS.chatbotRules, DEFAULT_CHATBOT_RULES),
  reviews: loadJson(STORAGE_KEYS.reviews, DEFAULT_REVIEWS),
  cart: loadJson(STORAGE_KEYS.cart, []),
  orders: loadJson(STORAGE_KEYS.orders, []),
  coupons: loadJson(STORAGE_KEYS.coupons, DEFAULT_COUPONS),
  shippings: loadJson(STORAGE_KEYS.shippings, DEFAULT_SHIPPINGS),
  settings: loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  couponDiscountPct: 0,
  appliedCouponCode: '',
  pendingOrderId: null
};

const saveState = () => {
  try {
    Object.keys(STORAGE_KEYS).forEach((k) => {
      if (state[k] !== undefined) {
        localStorage.setItem(STORAGE_KEYS[k], JSON.stringify(state[k]));
      }
    });
    return true;
  } catch {
    showToast('Penyimpanan browser penuh.');
    return false;
  }
};

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const showToast = (msg) => {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
};

const openModal = (id) => document.getElementById(id).classList.add('open');
const closeModal = (id) => document.getElementById(id).classList.remove('open');

window.addEventListener('load', () => {
  const splash = document.getElementById('opening-splash');
  if (splash) {
    setTimeout(() => splash.classList.add('hide'), 1900);
  }
});

function applyStoreSettings() {
  const s = state.settings || DEFAULT_SETTINGS;
  const brandEl = document.getElementById('storeBrandTitle');
  if (brandEl) brandEl.innerHTML = `<strong>${s.storeName || 'Toko Herbal Nusantara'}</strong>`;

  const footerName = document.getElementById('footerStoreName');
  const footerAddr = document.getElementById('footerStoreAddress');
  const footerEmail = document.getElementById('footerEmail');
  const footerWa = document.getElementById('footerWa');
  if (footerName) footerName.textContent = `🌿 ${s.storeName || 'Toko Herbal Nusantara'}`;
  if (footerAddr) footerAddr.textContent = s.address || '';
  if (footerEmail) footerEmail.textContent = `Email: ${s.email || ''}`;
  if (footerWa) footerWa.textContent = `WhatsApp: ${s.phone || ''}`;
}

function updateNav() {
  const authBtn = document.getElementById('authBtn');
  const ordersBtn = document.getElementById('ordersBtn');
  const adminBtn = document.getElementById('adminBtn');
  const cartCount = document.getElementById('cartCount');

  if (cartCount) {
    cartCount.textContent = state.cart.reduce((sum, i) => sum + i.qty, 0);
  }

  if (state.currentUser) {
    authBtn.textContent = `Keluar (${state.currentUser.name.split(' ')[0]})`;
    ordersBtn.style.display = 'inline-flex';
    adminBtn.style.display = state.currentUser.role === 'admin' ? 'inline-flex' : 'none';
  } else {
    authBtn.textContent = 'Masuk';
    ordersBtn.style.display = 'none';
    adminBtn.style.display = 'none';
  }
}

function populateCategories() {
  const sel = document.getElementById('categoryFilter');
  if (!sel) return;
  const prevVal = sel.value;
  sel.innerHTML =
    '<option value="all">Semua Kategori</option>' +
    state.categories.map((c) => `<option value="${c}">${c}</option>`).join('');
  if ([...sel.options].some((o) => o.value === prevVal)) sel.value = prevVal;
}

function populateShippingSelect() {
  const sel = document.getElementById('shipMethodSelect');
  if (!sel) return;
  const activeShips = state.shippings.filter((s) => s.active);
  sel.innerHTML = activeShips.length
    ? activeShips.map((s) => `<option value="${s.cost}">${s.courier} — ${rupiah(s.cost)}</option>`).join('')
    : '<option value="12000">Pengiriman Standar — Rp 12.000</option>';
}

function renderProducts() {
  const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('categoryFilter')?.value || 'all';
  const sort = document.getElementById('sortFilter')?.value || 'default';

  let list = state.products.filter((p) => {
    const matchQ =
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q);
    return matchQ && (cat === 'all' || p.category === cat);
  });

  if (sort === 'price-asc') list.sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price));
  if (sort === 'price-desc') list.sort((a, b) => (b.discountPrice || b.price) - (a.discountPrice || a.price));
  if (sort === 'bestseller') list.sort((a, b) => b.sold - a.sold);

  const grid = document.getElementById('productGrid');
  if (!grid) return;
  if (!list.length) {
    grid.innerHTML = '<p class="muted">Produk tidak ditemukan.</p>';
    return;
  }

  grid.innerHTML = list
    .map((p) => {
      const activePrice = p.discountPrice || p.price;
      const discPct =
        p.discountPrice && p.discountPrice < p.price
          ? Math.round((1 - p.discountPrice / p.price) * 100)
          : 0;
      const safeName = String(p.name || 'HERBAL').replace(/'/g, '');
      return `
        <div class="product-card">
          <div class="product-img-wrap">
            ${discPct ? `<span class="disc-badge">-${discPct}%</span>` : ''}
            <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src=makeProductSvg('${safeName}','#eef4eb','#4f7958','🌿');" />
          </div>
          <div class="product-body">
            <span class="product-cat">${p.category}</span>
            <h3 class="product-title">${p.name}</h3>
            <div class="price-row">
              <span class="price-now">${rupiah(activePrice)}</span>
              ${p.discountPrice ? `<span class="price-old">${rupiah(p.price)}</span>` : ''}
            </div>
            <div class="product-meta">Stok: ${p.stock} • Terjual: ${p.sold}</div>
            <div class="card-actions">
              <button class="btn-outline" style="flex:1" onclick="showDetail(${p.id})">Detail</button>
              <button class="btn-primary" style="flex:1" onclick="addToCart(${p.id})">+ Keranjang</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

window.showDetail = (id) => {
  const p = state.products.find((x) => x.id === id);
  if (!p) return;
  const activePrice = p.discountPrice || p.price;
  const safeName = String(p.name || 'HERBAL').replace(/'/g, '');
  document.getElementById('productModalContent').innerHTML = `
    <div class="detail-grid">
      <div class="detail-img">
        <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src=makeProductSvg('${safeName}','#eef4eb','#4f7958','🌿');" />
      </div>
      <div>
        <span class="product-cat">${p.category} • ${p.brand || 'Herbal Nusantara'} • SKU: ${p.sku}</span>
        <h2 style="margin:6px 0;">${p.name}</h2>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="price-now" style="font-size:1.3rem;">${rupiah(activePrice)}</span>
          ${p.discountPrice ? `<span class="price-old">${rupiah(p.price)}</span>` : ''}
        </div>
        <p class="muted" style="margin-bottom:14px;">${p.description}</p>
        <p style="font-size:0.88rem;margin-bottom:14px;">
          <strong>Varian:</strong> ${(p.variants || ['250g']).join(', ')} | <strong>Stok:</strong> ${p.stock}
        </p>
        <button class="btn-primary full" onclick="addToCart(${p.id}); closeModal('productModal');">Tambah ke Keranjang</button>
      </div>
    </div>
  `;
  openModal('productModal');
};

window.addToCart = (id) => {
  if (!state.currentUser) {
    showToast('Silakan login terlebih dahulu.');
    openModal('authModal');
    return;
  }
  const p = state.products.find((x) => x.id === id);
  if (!p || p.stock <= 0) return showToast('Stok habis.');
  const ex = state.cart.find((i) => i.productId === id);
  if (ex) {
    if (ex.qty >= p.stock) return showToast('Melebihi stok.');
    ex.qty++;
  } else {
    state.cart.push({ productId: id, qty: 1 });
  }
  saveState();
  updateNav();
  showToast(`${p.name} ditambahkan ke keranjang!`);
};

function getShippingFee() {
  const val = Number(document.getElementById('shipMethodSelect')?.value);
  return Number.isFinite(val) ? val : 12000;
}

function renderCart() {
  populateShippingSelect();
  const wrap = document.getElementById('cartItems');
  const sumWrap = document.getElementById('cartSummary');
  if (!state.cart.length) {
    wrap.innerHTML = '<p class="muted" style="padding:16px 0;">Keranjang kosong.</p>';
    sumWrap.innerHTML = '';
    return;
  }
  let subtotal = 0;
  wrap.innerHTML = state.cart
    .map((item) => {
      const p = state.products.find((x) => x.id === item.productId);
      if (!p) return '';
      const price = p.discountPrice || p.price;
      subtotal += price * item.qty;
      return `
        <div class="cart-item">
          <div><strong>${p.name}</strong><div class="muted">${rupiah(price)} × ${item.qty}</div></div>
          <div class="qty-ctrl">
            <button onclick="changeQty(${p.id}, -1)">-</button>
            <span>${item.qty}</span>
            <button onclick="changeQty(${p.id}, 1)">+</button>
          </div>
        </div>
      `;
    })
    .join('');

  const discount = Math.round(subtotal * (state.couponDiscountPct / 100));
  const shipping = getShippingFee();
  const grandTotal = Math.max(0, subtotal - discount + shipping);
  sumWrap.innerHTML = `
    <div>Subtotal: <strong>${rupiah(subtotal)}</strong></div>
    <div>Diskon (${state.appliedCouponCode || '-'}): <strong>-${rupiah(discount)}</strong></div>
    <div>Ongkir: <strong>${rupiah(shipping)}</strong></div>
    <hr style="margin:8px 0;border:none;border-top:1px solid var(--border);" />
    <div style="font-size:1.1rem;">Total: <strong>${rupiah(grandTotal)}</strong></div>
  `;
}

window.changeQty = (productId, delta) => {
  const idx = state.cart.findIndex((i) => i.productId === productId);
  if (idx === -1) return;
  const p = state.products.find((x) => x.id === productId);
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  else if (p && state.cart[idx].qty > p.stock) state.cart[idx].qty = p.stock;
  saveState();
  updateNav();
  renderCart();
};

function renderOrders() {
  const list = state.orders.filter((o) => o.userEmail === state.currentUser.email);
  document.getElementById('ordersList').innerHTML = list.length
    ? list
        .map(
          (o) => `
          <div class="order-card">
            <div style="display:flex;justify-content:space-between;"><strong>${o.id}</strong><span class="pill-tag" style="margin:0;">${o.status}</span></div>
            <div class="muted" style="margin:6px 0;">${o.date} • ${o.method} • ${o.address}</div>
            <div>Total: <strong>${rupiah(o.total)}</strong></div>
          </div>
        `
        )
        .join('')
    : '<p class="muted">Belum ada riwayat pesanan.</p>';
}

function syncFromStorage() {
  state.products = loadJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
  state.categories = loadJson(STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
  state.coupons = loadJson(STORAGE_KEYS.coupons, DEFAULT_COUPONS);
  state.shippings = loadJson(STORAGE_KEYS.shippings, DEFAULT_SHIPPINGS);
  state.orders = loadJson(STORAGE_KEYS.orders, []);
  state.settings = loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  applyStoreSettings();
  populateCategories();
  populateShippingSelect();
  renderProducts();
  updateNav();
}

window.addEventListener('storage', (e) => {
  if (e.key && e.key.startsWith('hn_')) syncFromStorage();
});
window.addEventListener('focus', syncFromStorage);

const QUICK_REPLIES = ['Daftar Produk & Harga', 'Kode Promo / Kupon', 'Cara Bayar & Ongkir', 'Kontak Admin'];

function renderQuickReplies() {
  const wrap = document.getElementById('chatQuickReplies');
  if (!wrap) return;
  wrap.innerHTML = QUICK_REPLIES.map((l) => `<button type="button" class="quick-chip" data-query="${l}">${l}</button>`).join('');
  wrap.querySelectorAll('.quick-chip').forEach((btn) =>
    btn.addEventListener('click', () => handleChatMessage(btn.dataset.query))
  );
}

function appendChatBubble(text, sender = 'bot', extraClass = '') {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `msg ${sender} ${extraClass}`.trim();
  div.innerHTML = text;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

function generateBotReply(rawText) {
  const q = rawText.toLowerCase().trim();
  for (const rule of state.chatbotRules || []) {
    const kws = String(rule.keywords || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (kws.some((k) => q.includes(k))) return rule.reply;
  }
  if (/daftar produk|katalog|harga/i.test(q)) {
    return state.products.map((p) => `• <strong>${p.name}</strong> — ${rupiah(p.discountPrice || p.price)}`).join('<br />');
  }
  return 'Silakan ketik nama produk atau pilih tombol cepat di atas ya.';
}

function handleChatMessage(text) {
  const clean = text.trim();
  if (!clean) return;
  appendChatBubble(clean, 'user');
  const typing = appendChatBubble('Mengetik...', 'bot', 'typing');
  setTimeout(() => {
    typing.remove();
    appendChatBubble(generateBotReply(clean), 'bot');
  }, 350);
}

document.addEventListener('DOMContentLoaded', () => {
  applyStoreSettings();
  populateCategories();
  populateShippingSelect();
  renderProducts();
  updateNav();
  renderQuickReplies();

  document.getElementById('searchInput').addEventListener('input', renderProducts);
  document.getElementById('searchBtn').addEventListener('click', renderProducts);
  document.getElementById('categoryFilter').addEventListener('change', renderProducts);
  document.getElementById('sortFilter').addEventListener('change', renderProducts);
  document.getElementById('shipMethodSelect').addEventListener('change', renderCart);

  document.querySelectorAll('.modal-close').forEach((btn) =>
    btn.addEventListener('click', () => closeModal(btn.dataset.close))
  );

  document.querySelectorAll('.auth-tabs .tab-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      document.querySelectorAll('.auth-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('loginForm').style.display = btn.dataset.tab === 'login' ? 'flex' : 'none';
      document.getElementById('registerForm').style.display = btn.dataset.tab === 'register' ? 'flex' : 'none';
    })
  );

  document.getElementById('authBtn').addEventListener('click', () => {
    if (state.currentUser) {
      state.currentUser = null;
      saveState();
      updateNav();
      showToast('Anda telah keluar.');
    } else {
      openModal('authModal');
    }
  });

  document.getElementById('adminBtn').addEventListener('click', () => {
    window.location.href = 'admin.html';
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPassword').value;
    const user = state.users.find((u) => u.email === email && u.password === pass);
    if (!user) return showToast('Email atau password salah.');
    state.currentUser = user;
    saveState();
    updateNav();
    closeModal('authModal');
    if (user.role === 'admin') window.location.href = 'admin.html';
    else showToast(`Selamat datang, ${user.name}!`);
  });

  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    if (state.users.some((u) => u.email === email)) return showToast('Email sudah terdaftar.');
    const newUser = { id: Date.now(), name, email, password, role: 'customer', status: 'active' };
    state.users.push(newUser);
    state.currentUser = newUser;
    saveState();
    updateNav();
    closeModal('authModal');
    showToast('Pendaftaran berhasil!');
  });

  document.getElementById('cartBtn').addEventListener('click', () => {
    renderCart();
    openModal('cartModal');
  });

  document.getElementById('applyCouponBtn').addEventListener('click', () => {
    const code = document.getElementById('couponInput').value.trim().toUpperCase();
    const found = state.coupons.find((c) => c.active && c.code === code);
    if (found) {
      state.couponDiscountPct = found.discountPct;
      state.appliedCouponCode = found.code;
      showToast(`Kupon ${code} aktif!`);
    } else {
      state.couponDiscountPct = 0;
      state.appliedCouponCode = '';
      showToast('Kupon tidak valid.');
    }
    renderCart();
  });

  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!state.cart.length) return showToast('Keranjang kosong.');
    const address = document.getElementById('shipAddress').value.trim();
    if (!address) return showToast('Isi alamat pengiriman.');
    const method = document.getElementById('payMethod').value;
    let subtotal = 0;
    state.cart.forEach((item) => {
      const p = state.products.find((x) => x.id === item.productId);
      if (!p) return;
      subtotal += (p.discountPrice || p.price) * item.qty;
      p.stock = Math.max(0, p.stock - item.qty);
      p.sold += item.qty;
    });
    const total = Math.max(
      0,
      subtotal - Math.round(subtotal * (state.couponDiscountPct / 100)) + getShippingFee()
    );
    const orderId = 'HN-' + Math.floor(100000 + Math.random() * 900000);
    state.orders.unshift({
      id: orderId,
      userEmail: state.currentUser.email,
      date: new Date().toLocaleDateString('id-ID'),
      address,
      method,
      total,
      trackingNumber: '',
      status: method === 'QRIS' ? 'Menunggu Pembayaran' : 'Diproses'
    });
    state.cart = [];
    state.couponDiscountPct = 0;
    state.appliedCouponCode = '';
    state.pendingOrderId = orderId;
    saveState();
    updateNav();
    renderProducts();
    closeModal('cartModal');
    if (method === 'QRIS') {
      document.getElementById('qrisTotal').textContent = rupiah(total);
      openModal('qrisModal');
    } else {
      showToast(`Pesanan ${orderId} dibuat!`);
    }
  });

  document.getElementById('confirmPaidBtn').addEventListener('click', () => {
    const o = state.orders.find((x) => x.id === state.pendingOrderId);
    if (o) o.status = 'Dibayar';
    saveState();
    closeModal('qrisModal');
    showToast('Pembayaran QRIS dikonfirmasi!');
  });

  document.getElementById('ordersBtn').addEventListener('click', () => {
    renderOrders();
    openModal('ordersModal');
  });

  const chatBox = document.getElementById('chatBox');
  document.getElementById('chatToggle').addEventListener('click', () => chatBox.classList.toggle('open'));
  document.getElementById('chatClose').addEventListener('click', () => chatBox.classList.remove('open'));
  document.getElementById('chatReset').addEventListener('click', () => {
    document.getElementById('chatMessages').innerHTML = '<div class="msg bot">Riwayat chat dibersihkan 🌿</div>';
  });
  document.getElementById('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatText');
    handleChatMessage(input.value);
    input.value = '';
  });
});