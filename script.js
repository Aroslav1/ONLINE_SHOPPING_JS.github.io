'use strict';

const STORAGE_KEYS = { profile: 'os_profile', cart: 'os_cart', orders: 'os_orders' };
const PAYMENT_METHODS = ['Debit', 'Credit'];
const DEMO_STATUS = 'DEMO_CREATED';

let catalog = [];
let catalogReady = false;
let cart = [];
let orders = [];
let profile = null;
let isLoggedIn = false;

let currentCategory = 'all';
let currentSearch = '';
let currentMinPrice = null;
let currentMaxPrice = null;
let currentSort = null;
let selectedProductId = null;
let lastNewOrderId = null;

const PRODUCT_ICONS = { 1: 'laptop', 2: 'shirt', 3: 'kettle', 4: 'phone', 5: 'jacket', 6: 'lamp', 7: 'headphones', 8: 'jeans', 9: 'mug' };
const PRODUCT_DESCS = {
  1: '14″, 16 ГБ ОЗУ, SSD 512 ГБ — для учёбы и кода.',
  2: 'Хлопок 100%, унисекс, размеры S–XL.',
  3: '1,7 л, 2200 Вт, автоотключение.',
  4: '6,5″ AMOLED, 128 ГБ, два SIM.',
  5: 'Демисезонная, водоотталкивающая ткань.',
  6: 'Тёплый свет 3000 К, три уровня яркости.',
  7: 'Bluetooth 5.3, до 40 часов работы.',
  8: 'Прямой крой, плотный деним.',
  9: 'Керамика, 350 мл, держит тепло.'
};
const CATEGORY_HUE = { 'Электроника': 'hue-el', 'Одежда': 'hue-clo', 'Дом': 'hue-home' };
const hueClass = c => CATEGORY_HUE[c] || 'hue-el';

const ICONS = {
  bag: '<path d="M6.3 8h11.4l1.1 11.2a1.8 1.8 0 0 1-1.8 2H7a1.8 1.8 0 0 1-1.8-2L6.3 8z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  cart: '<circle cx="9.5" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2.2l2.4 12h10.6L21 7.5H6"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.2v5l3.4 2"/>',
  search: '<circle cx="11" cy="11" r="6.3"/><path d="m15.8 15.8 4.7 4.7"/>',
  laptop: '<rect x="4" y="5" width="16" height="10.5" rx="1.6"/><path d="M2.5 19h19"/>',
  shirt: '<path d="M8.2 4.5 4 7l1.8 3.4 2.2-1V20h8V9.4l2.2 1L20 7l-4.2-2.5a3.8 3.8 0 0 1-7.6 0z"/>',
  kettle: '<path d="M8.5 8.5h7l1.3 8.6a2 2 0 0 1-2 2.4H9.2a2 2 0 0 1-2-2.4l1.3-8.6z"/><path d="M9.5 8.5V7a2.5 2.5 0 0 1 5 0v1.5"/><path d="m15.7 10.5 3.3-2.2-.9 4.4-2 .7"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.4"/><path d="M10.8 17.6h2.4"/>',
  jacket: '<path d="M12 4 7.5 5.8 5 10l2.5 1.4V20h9v-8.6L19 10l-2.5-4.2L12 4z"/><path d="M12 6.5V20"/><path d="m9.5 4.9 2.5 1.6 2.5-1.6"/>',
  lamp: '<path d="M8.6 4h6.8l3 7H5.6l3-7z"/><path d="M12 11v7"/><path d="M7.5 20h9"/>',
  headphones: '<path d="M4 15v-1a8 8 0 0 1 16 0v1"/><rect x="3.2" y="14.5" width="4.2" height="6" rx="1.6"/><rect x="16.6" y="14.5" width="4.2" height="6" rx="1.6"/>',
  jeans: '<path d="M7.5 4h9l1.4 16h-4.6L12 12.5 10.7 20H6.1L7.5 4z"/><path d="M7.5 7.2h9"/>',
  mug: '<path d="M5 7h11v8.5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7z"/><path d="M16 9h2.2a2.6 2.6 0 0 1 0 5.2H16"/><path d="M8.5 3.5v1.6M12 3.5v1.6"/>',
  card: '<rect x="3" y="5.5" width="18" height="13.5" rx="2.2"/><path d="M3 10h18"/><path d="M6.5 15h4.5"/>',
  credit: '<rect x="3" y="5.5" width="18" height="13.5" rx="2.2"/><path d="M3 10h18"/><path d="M17.5 13.5v4M15.5 15.5h4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l1 13h9l1-13"/><path d="M10.2 10.5v6M13.8 10.5v6"/>',
  check: '<path d="m4.5 12.5 5 5L19.5 6.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  logout: '<path d="M14 4.5h5.5v15H14"/><path d="M4 12h10.5M11 8.5l3.5 3.5-3.5 3.5"/>',
  spark: '<path d="M12 3.5 13.8 10l6.2 2-6.2 2L12 20.5 10.2 14 4 12l6.2-2L12 3.5z"/>',
  info: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5M12 7.8v.4"/>',
  warn: '<path d="M12 4 21 19.5H3L12 4z"/><path d="M12 10v4.2M12 16.8v.4"/>',
  arrowRight: '<path d="M4 12h15M14 6.5l5.5 5.5-5.5 5.5"/>',
  arrowLeft: '<path d="M20 12H5M10 6.5 4.5 12l5.5 5.5"/>'
};
const I = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.box}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const $ = id => document.getElementById(id);
const catalogListEl = $('catalog-list'),   catalogEmptyEl = $('catalog-empty');
const catalogLoadingEl = $('catalog-loading'), catalogErrorEl = $('catalog-error'), catalogErrorTextEl = $('catalog-error-text');
const foundCountEl = $('found-count');
const searchInput = $('search-input'), minPriceInput = $('min-price'), maxPriceInput = $('max-price');
const detailBlock = $('detail-block'), detailError = $('detail-error'), detailIdInput = $('detail-id');
const cartListEl = $('cart-list'), cartEmptyEl = $('cart-empty'), cartLoadingEl = $('cart-loading');
const cartPositionsEl = $('cart-positions'), cartUnitsEl = $('cart-units'), cartTotalEl = $('cart-total');
const messageEl = $('message');
const sortAscBtn = $('sort-asc'), sortDescBtn = $('sort-desc');
const navCartBadge = $('nav-cart-badge'), navUser = $('nav-user');
const accountGuest = $('account-guest'), accountUser = $('account-user');
const accountName = $('account-name'), accountEmail = $('account-email'), accountAvatar = $('account-avatar');
const accountOrders = $('account-orders'), accountSpent = $('account-spent'), accountLast = $('account-last'), accountNoOrders = $('account-no-orders');
const registerForm = $('register-form'), regName = $('reg-name'), regEmail = $('reg-email'), registerError = $('register-error');
const loginForm = $('login-form'), loginEmail = $('login-email'), loginError = $('login-error'), loginHint = $('login-hint'), loginPanel = $('login-panel');
const checkoutForm = $('checkout-form'), checkoutItemsEl = $('checkout-items'), checkoutTotalEl = $('checkout-total');
const checkoutNameInput = $('checkout-name'), checkoutAddressInput = $('checkout-address'), checkoutErrorEl = $('checkout-error');
const historyLocked = $('history-locked'), historyEmpty = $('history-empty'), historyList = $('history-list'), historySuccess = $('history-success');

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const data = JSON.parse(raw);
    return data === null ? fallback : data;
  } catch (err) {
    console.warn('Ошибка чтения', key, err);
    try { localStorage.setItem(key + '_corrupted_backup', localStorage.getItem(key)); } catch (_) {}
    showMessage(`Сохранённые данные «${key}» повреждены и не были загружены.`, 'warning');
    return fallback;
  }
}
function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('Ошибка записи', key, err);
    showMessage(`Не удалось сохранить данные («${key}»). Хранилище браузера недоступно или переполнено.`, 'error');
    return false;
  }
}
const saveCart = () => saveJSON(STORAGE_KEYS.cart, cart);

function loadProfile() {
  const p = loadJSON(STORAGE_KEYS.profile, null);
  return (p && typeof p === 'object' && typeof p.name === 'string' && typeof p.email === 'string')
    ? { name: p.name, email: p.email.toLowerCase() } : null;
}
function loadCart() {
  const data = loadJSON(STORAGE_KEYS.cart, []);
  return Array.isArray(data)
    ? data.filter(i => i && typeof i === 'object' && Number.isInteger(i.productId) && Number.isInteger(i.quantity) && i.quantity > 0)
    : [];
}
function loadOrders() {
  const data = loadJSON(STORAGE_KEYS.orders, []);
  return Array.isArray(data)
    ? data.filter(o => o && typeof o === 'object' && Number.isInteger(o.id) && Array.isArray(o.items) && typeof o.userEmail === 'string')
    : [];
}
function sanitizeCart() {
  const before = JSON.stringify(cart);
  cart = cart.filter(i => catalog.some(p => p.id === i.productId));
  if (JSON.stringify(cart) !== before) saveCart();
}

function setCatalogState(state) {
  catalogLoadingEl.classList.toggle('hidden', state !== 'loading');
  catalogErrorEl.classList.toggle('hidden', state !== 'error');
  catalogListEl.classList.toggle('hidden', state !== 'ready');
  if (state !== 'ready') catalogEmptyEl.classList.add('hidden');
}

async function loadCatalog() {
  setCatalogState('loading');
  try {
    const res = await fetch('catalog.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Ожидался массив товаров');
    catalog = data.filter(p => p && Number.isInteger(p.id) && typeof p.name === 'string' && typeof p.category === 'string' && Number.isFinite(p.price));
    if (catalog.length === 0) throw new Error('Каталог пуст');
    catalogReady = true;
    setCatalogState('ready');
    updateCategoryCounts();
    sanitizeCart();
    renderCatalog();
    renderCart();
    renderAccount();
    renderHistory();
    showMessage(`Каталог загружен из catalog.json: ${catalog.length} товаров.`, 'info');
  } catch (err) {
    console.warn('Не удалось загрузить каталог:', err);
    catalogReady = false;
    setCatalogState('error');
    foundCountEl.textContent = '—';
    catalogErrorTextEl.textContent = location.protocol === 'file:'
      ? 'Проект открыт как file:// — fetch так не работает. Запустите локальный HTTP-сервер (Live Server в VS Code или python -m http.server) и откройте адрес http://localhost:…'
      : 'Проверьте, что catalog.json лежит рядом с index.html, и запустите проект через локальный HTTP-сервер (Live Server или python -m http.server).';
    renderCart();
  }
}

function updateCategoryCounts() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const key = el.dataset.count;
    el.textContent = key === 'all' ? catalog.length : catalog.filter(p => p.category === key).length;
  });
}

function getFilteredCatalog() {
  let result = catalog.slice();
  if (currentCategory !== 'all') result = result.filter(p => p.category === currentCategory);
  if (currentSearch.trim() !== '') {
    const q = currentSearch.trim().toLowerCase();
    result = result.filter(p => p.name.toLowerCase().includes(q));
  }
  if (currentMinPrice !== null) result = result.filter(p => p.price >= currentMinPrice);
  if (currentMaxPrice !== null) result = result.filter(p => p.price <= currentMaxPrice);
  if (currentSort === 'asc') result.sort((a, b) => a.price - b.price);
  else if (currentSort === 'desc') result.sort((a, b) => b.price - a.price);
  return result;
}

function renderCatalog() {
  if (!catalogReady) return;
  const filtered = getFilteredCatalog();
  foundCountEl.textContent = filtered.length;
  catalogEmptyEl.classList.toggle('hidden', filtered.length !== 0);
  catalogListEl.innerHTML = '';
  filtered.forEach((product, idx) => {
    const div = document.createElement('div');
    div.className = `catalog-item ${hueClass(product.category)}${product.id === selectedProductId ? ' selected' : ''}`;
    div.dataset.id = product.id;
    div.style.setProperty('--i', Math.min(idx, 12));
    div.innerHTML = `
      <div class="item-top">
        <span class="tile">${I(PRODUCT_ICONS[product.id] || 'box')}</span>
        <span class="item-cat">${esc(product.category)}</span>
      </div>
      <h3 class="item-name">${esc(product.name)}</h3>
      <p class="item-desc">${esc(PRODUCT_DESCS[product.id] || '')}</p>
      <div class="item-bottom">
        <span class="item-price">${formatPrice(product.price)} ₽</span>
        <span class="item-id">ID ${product.id}</span>
      </div>
      <div class="item-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-action="details" data-id="${product.id}">Подробнее</button>
        <button type="button" class="btn btn-primary btn-sm" data-action="add" data-id="${product.id}">${I('cart')} В корзину</button>
      </div>`;
    catalogListEl.appendChild(div);
  });
}

function applyFilters() {
  const searchValue = searchInput.value.trim();
  const minRaw = minPriceInput.value.trim();
  const maxRaw = maxPriceInput.value.trim();
  let minVal = null, maxVal = null;
  if (minRaw !== '') {
    minVal = Number(minRaw);
    if (!Number.isFinite(minVal) || minVal < 0) { showMessage('Минимальная цена должна быть неотрицательным числом.', 'warning'); return; }
  }
  if (maxRaw !== '') {
    maxVal = Number(maxRaw);
    if (!Number.isFinite(maxVal) || maxVal < 0) { showMessage('Максимальная цена должна быть неотрицательным числом.', 'warning'); return; }
  }
  if (minVal !== null && maxVal !== null && minVal > maxVal) { showMessage('Минимальная цена не может быть больше максимальной.', 'warning'); return; }
  currentSearch = searchValue;
  currentMinPrice = minVal;
  currentMaxPrice = maxVal;
  renderCatalog();
}

function resetFilters() {
  currentCategory = 'all'; currentSearch = '';
  currentMinPrice = null; currentMaxPrice = null; currentSort = null;
  searchInput.value = ''; minPriceInput.value = ''; maxPriceInput.value = '';
  document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-category="all"]').classList.add('active');
  updateSortButtons();
  renderCatalog();
}

function updateSortButtons() {
  sortAscBtn.classList.toggle('active', currentSort === 'asc');
  sortDescBtn.classList.toggle('active', currentSort === 'desc');
}

function showDetails(id, scroll = false) {
  const product = catalog.find(p => p.id === id);
  detailError.classList.add('hidden');
  if (!product) {
    detailBlock.classList.add('hidden');
    detailError.textContent = 'Товар с таким ID не найден. Выбор сброшен.';
    detailError.classList.remove('hidden');
    selectedProductId = null;
    highlightSelected();
    return;
  }
  selectedProductId = product.id;
  detailBlock.classList.remove('hidden');
  detailBlock.innerHTML = `
    <span class="tile tile-lg ${hueClass(product.category)}">${I(PRODUCT_ICONS[product.id] || 'box')}</span>
    <div class="detail-info">
      <h3>${esc(product.name)}</h3>
      <div class="detail-meta">
        <span class="item-cat ${hueClass(product.category)}">${esc(product.category)}</span>
        <span class="muted">ID ${product.id}</span>
      </div>
      <p class="muted">${esc(PRODUCT_DESCS[product.id] || '')}</p>
    </div>
    <div class="detail-side">
      <span class="detail-price">${formatPrice(product.price)} ₽</span>
      <button type="button" class="btn btn-primary" data-action="add" data-id="${product.id}">${I('cart')} В корзину</button>
    </div>`;
  highlightSelected();
  if (scroll) detailBlock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function highlightSelected() {
  document.querySelectorAll('.catalog-item').forEach(c => c.classList.toggle('selected', Number(c.dataset.id) === selectedProductId));
}

function addToCart(productId) {
  const product = catalog.find(p => p.id === productId);
  if (!product) { showMessage('Товар не найден, добавление невозможно.', 'error'); return false; }
  const existing = cart.find(i => i.productId === productId);
  if (existing) existing.quantity += 1;
  else cart.push({ productId: productId, quantity: 1 });
  saveCart();
  renderCart();
  pulseCartBadge();
  showMessage(`В корзине: «${product.name}» — ${existing ? existing.quantity : 1} шт.`, 'success');
  return true;
}

function changeQuantity(productId, delta) {
  const item = cart.find(i => i.productId === productId);
  if (!item) { showMessage('Позиция отсутствует в корзине.', 'warning'); return; }
  item.quantity += delta;
  if (item.quantity <= 0) { removeFromCart(productId); return; }
  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  const index = cart.findIndex(i => i.productId === productId);
  if (index === -1) { showMessage('Позиция отсутствует в корзине.', 'warning'); return; }
  const [removed] = cart.splice(index, 1);
  const p = catalog.find(x => x.id === productId);
  saveCart();
  renderCart();
  showMessage(`Удалено: «${p ? p.name : 'ID ' + productId}»`, 'info', {
    label: 'Отменить',
    fn: () => { cart.splice(Math.min(index, cart.length), 0, removed); saveCart(); renderCart(); }
  });
}

function clearCart() {
  if (cart.length === 0) { showMessage('Корзина уже пуста.', 'info'); return; }
  const snapshot = cart.map(i => ({ ...i }));
  cart.length = 0;
  saveCart();
  renderCart();
  showMessage('Корзина очищена.', 'warning', {
    label: 'Отменить',
    fn: () => { cart.push(...snapshot); saveCart(); renderCart(); showMessage('Корзина восстановлена.', 'success'); }
  });
}

function renderCart() {
  updateCartBadge();
  if (!catalogReady) {
    cartLoadingEl.textContent = 'Загружаем каталог…';
    cartLoadingEl.classList.remove('hidden');
    cartEmptyEl.classList.add('hidden');
    cartListEl.innerHTML = '';
    cartPositionsEl.textContent = '0'; cartUnitsEl.textContent = '0'; cartTotalEl.textContent = '0 ₽';
    return;
  }
  cartLoadingEl.classList.add('hidden');
  cartListEl.innerHTML = '';
  if (cart.length === 0) {
    cartEmptyEl.classList.remove('hidden');
    cartPositionsEl.textContent = '0'; cartUnitsEl.textContent = '0'; cartTotalEl.textContent = '0 ₽';
    return;
  }
  cartEmptyEl.classList.add('hidden');
  let positions = 0, units = 0, total = 0;
  cart.forEach(item => {
    const product = catalog.find(p => p.id === item.productId);
    if (!product) return;
    const lineTotal = product.price * item.quantity;
    positions += 1; units += item.quantity; total += lineTotal;
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <span class="tile cart-icon ${hueClass(product.category)}">${I(PRODUCT_ICONS[product.id] || 'box')}</span>
      <div class="cart-info">
        <b>${esc(product.name)}</b>
        <span class="muted">${formatPrice(product.price)} ₽ / шт. • ID ${product.id}</span>
      </div>
      <div class="qty">
        <button type="button" class="qty-btn" data-action="minus" data-id="${product.id}" aria-label="Уменьшить количество">−</button>
        <span class="qty-val">${item.quantity}</span>
        <button type="button" class="qty-btn" data-action="plus" data-id="${product.id}" aria-label="Увеличить количество">+</button>
      </div>
      <b class="cart-line-total">${formatPrice(lineTotal)} ₽</b>
      <button type="button" class="icon-btn" data-action="remove" data-id="${product.id}" aria-label="Удалить позицию">${I('trash')}</button>`;
    cartListEl.appendChild(div);
  });
  cartPositionsEl.textContent = positions;
  cartUnitsEl.textContent = units;
  cartTotalEl.textContent = formatPrice(total) + ' ₽';
}

function updateCartBadge() {
  const units = cart.reduce((s, i) => s + i.quantity, 0);
  navCartBadge.textContent = units;
  navCartBadge.classList.toggle('hidden', units === 0);
}
function pulseCartBadge() {
  navCartBadge.classList.remove('pulse');
  void navCartBadge.offsetWidth;
  navCartBadge.classList.add('pulse');
}

function handleRegister(e) {
  e.preventDefault();
  registerError.classList.add('hidden');
  if (profile) {
    showFormError(registerError, 'Профиль уже создан. Повторная регистрация не перезаписывает данные — выполните вход.');
    loginPanel.classList.add('attn');
    setTimeout(() => loginPanel.classList.remove('attn'), 2100);
    loginEmail.focus();
    return;
  }
  const name = regName.value.trim();
  const emailRaw = regEmail.value.trim();
  regEmail.value = emailRaw;
  if (name.length < 2) { showFormError(registerError, 'Имя должно содержать не менее двух символов после удаления пробелов.'); return; }
  if (emailRaw === '' || !regEmail.checkValidity()) { showFormError(registerError, 'Введите корректный email, например student@example.com.'); return; }
  profile = { name: name, email: emailRaw.toLowerCase() };
  if (!saveJSON(STORAGE_KEYS.profile, profile)) {
    profile = null;
    showFormError(registerError, 'Не удалось сохранить профиль: localStorage недоступен.');
    return;
  }
  isLoggedIn = true;
  registerForm.reset();
  renderAccount();
  renderHistory();
  showSection('account');
  showMessage(`Профиль создан. Добро пожаловать, ${name}!`, 'success');
}

function handleLogin(e) {
  e.preventDefault();
  loginError.classList.add('hidden');
  if (!profile) { showFormError(loginError, 'Профиль не найден. Сначала создайте учебный профиль.'); return; }
  const email = loginEmail.value.trim().toLowerCase();
  if (email === '') { showFormError(loginError, 'Введите email учебного профиля.'); return; }
  if (email !== profile.email) { showFormError(loginError, 'Профиль не найден.'); return; }
  isLoggedIn = true;
  loginForm.reset();
  renderAccount();
  renderHistory();
  showSection('account');
  showMessage(`Вход выполнен: ${profile.name}`, 'success');
}

function handleLogout() {
  isLoggedIn = false;
  renderAccount();
  renderHistory();
  showSection('account');
  showMessage('Вы вышли. Каталог и корзина остаются доступными.', 'info');
}

function renderAccount() {
  if (isLoggedIn && profile) {
    accountGuest.classList.add('hidden');
    accountUser.classList.remove('hidden');
    accountName.textContent = profile.name;
    accountEmail.textContent = profile.email;
    accountAvatar.textContent = (profile.name.trim()[0] || '?').toUpperCase();
    const my = orders.filter(o => o.userEmail === profile.email);
    accountOrders.textContent = my.length;
    accountSpent.textContent = formatPrice(my.reduce((s, o) => s + (Number(o.total) || 0), 0)) + ' ₽';
    accountLast.textContent = my.length ? formatDate(my.reduce((a, b) => (a.id > b.id ? a : b)).createdAt) : '—';
    accountNoOrders.classList.toggle('hidden', my.length > 0);
  } else {
    accountGuest.classList.remove('hidden');
    accountUser.classList.add('hidden');
    loginHint.textContent = profile
      ? `На этом устройстве есть профиль: ${profile.email}`
      : 'Введите email учебного профиля.';
  }
  updateNavUser();
}

function updateNavUser() {
  if (isLoggedIn && profile) {
    navUser.classList.add('logged');
    navUser.innerHTML = `<span class="avatar-mini">${esc((profile.name.trim()[0] || '?').toUpperCase())}</span><span>${esc(profile.name)}</span>`;
  } else {
    navUser.classList.remove('logged');
    navUser.innerHTML = `${I('user')}<span>Гость</span>`;
  }
}

function openCheckout() {
  if (!catalogReady) { showMessage('Каталог не загружен — оформление недоступно.', 'error'); return; }
  if (cart.length === 0) { showMessage('Добавьте товары в корзину', 'warning'); return; }
  if (!isLoggedIn) {
    showMessage('Выполните учебный вход, чтобы оформить заказ.', 'info');
    showSection('account');
    return;
  }
  checkoutForm.reset();
  checkoutNameInput.value = profile ? profile.name : '';
  checkoutErrorEl.classList.add('hidden');
  renderCheckoutSummary();
  showSection('checkout');
}

function renderCheckoutSummary() {
  let total = 0;
  const rows = cart.map(item => {
    const p = catalog.find(x => x.id === item.productId);
    if (!p) return '';
    const line = p.price * item.quantity;
    total += line;
    return `<div class="order-line"><span>${esc(p.name)} <span class="muted">× ${item.quantity}</span></span><b>${formatPrice(line)} ₽</b></div>`;
  }).join('');
  checkoutItemsEl.innerHTML = rows || '<p class="muted-note">Корзина пуста.</p>';
  checkoutTotalEl.textContent = formatPrice(total) + ' ₽';
}

function handleCheckoutSubmit(e) {
  e.preventDefault();
  const errors = [];

  if (!isLoggedIn || !profile) errors.push('Выполните учебный вход.');
  if (cart.length === 0) errors.push('Корзина пуста — добавьте товары в корзину.');
  cart.forEach(item => {
    const p = catalog.find(x => x.id === item.productId);
    if (!p) errors.push(`Товар ID ${item.productId} отсутствует в каталоге.`);
    else if (!Number.isInteger(item.quantity) || item.quantity <= 0) errors.push(`Некорректное количество для «${p.name}».`);
  });

  const recipient = checkoutNameInput.value.trim();
  const address = checkoutAddressInput.value.trim();
  if (recipient.length < 2) errors.push('Имя получателя: минимум 2 символа после удаления пробелов.');
  if (address.length < 5) errors.push('Адрес доставки: минимум 5 символов (например, «Учебная, 10»).');
  const pay = checkoutForm.querySelector('input[name="payment"]:checked');
  if (!pay || !PAYMENT_METHODS.includes(pay.value)) errors.push('Выберите способ оплаты: Debit или Credit.');

  if (errors.length > 0) {
    checkoutErrorEl.innerHTML = errors.map(esc).join('<br>');
    checkoutErrorEl.classList.remove('hidden');
    return;
  }
  checkoutErrorEl.classList.add('hidden');

  const items = cart.map(item => {
    const p = catalog.find(x => x.id === item.productId);
    return { productId: p.id, name: p.name, price: p.price, quantity: item.quantity };
  });
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const order = {
    id: orders.reduce((m, o) => Math.max(m, o.id), 0) + 1,
    createdAt: new Date().toISOString(),
    userEmail: profile.email,
    items: items,
    total: total,
    paymentMethod: pay.value,
    status: DEMO_STATUS
  };

  orders.push(order);
  if (!saveJSON(STORAGE_KEYS.orders, orders)) {
    orders.pop();
    showMessage('Не удалось сохранить историю заказов. Корзина не очищена — попробуйте ещё раз.', 'error');
    return;
  }

  cart.length = 0;
  saveCart();
  checkoutForm.reset();
  renderCart();
  renderAccount();
  lastNewOrderId = order.id;
  historySuccess.innerHTML = `${I('check')}<span>Заказ №${order.id} • ${formatPrice(order.total)} ₽ • ${DEMO_STATUS}. Учебный заказ создан. Оплата не выполнялась.</span>`;
  historySuccess.classList.remove('hidden');
  showSection('history');
  showMessage(`Заказ №${order.id} • ${formatPrice(order.total)} ₽. Учебный заказ создан. Оплата не выполнялась.`, 'success');
}

function renderHistory() {
  if (!isLoggedIn || !profile) {
    historyLocked.classList.remove('hidden');
    historyEmpty.classList.add('hidden');
    historyList.innerHTML = '';
    return;
  }
  historyLocked.classList.add('hidden');
  const my = orders.filter(o => o.userEmail === profile.email).sort((a, b) => b.id - a.id);
  if (my.length === 0) {
    historyEmpty.classList.remove('hidden');
    historyList.innerHTML = '';
    return;
  }
  historyEmpty.classList.add('hidden');
  historyList.innerHTML = my.map(orderCardHTML).join('');
  lastNewOrderId = null;
}

function orderCardHTML(o) {
  const lines = o.items.map(i =>
    `<div class="order-line"><span>${esc(i.name)} <span class="muted">× ${i.quantity}</span></span><b>${formatPrice(i.price * i.quantity)} ₽</b></div>`
  ).join('');
  const units = o.items.reduce((s, i) => s + i.quantity, 0);
  const payCls = o.paymentMethod === 'Credit' ? 'credit' : 'debit';
  return `
    <article class="order-card panel${o.id === lastNewOrderId ? ' order-new' : ''}">
      <header>
        <span class="order-num">Заказ №${o.id}</span>
        <span class="order-date">${I('clock')} ${esc(formatDate(o.createdAt))}</span>
        <span class="order-badges">
          <span class="pay-badge ${payCls}">${I(payCls === 'credit' ? 'credit' : 'card')} ${esc(o.paymentMethod)}</span>
          <span class="status-badge" title="Учебный заказ создан">${I('spark')} ${esc(o.status)}</span>
        </span>
      </header>
      <div class="order-lines">${lines}</div>
      <footer>
        <span class="muted">${o.items.length} поз. • ${units} ед.</span>
        <span class="order-total">Итого: <b>${formatPrice(o.total)} ₽</b></span>
      </footer>
    </article>`;
}

function showSection(name) {
  if (name === 'checkout' && (!isLoggedIn || cart.length === 0)) name = isLoggedIn ? 'cart' : 'account';
  document.querySelectorAll('.app-section').forEach(s => s.classList.toggle('hidden', s.id !== 'section-' + name));
  const navName = name === 'checkout' ? 'cart' : name;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.section === navName));
  if (name !== 'history') historySuccess.classList.add('hidden');
  if (name === 'account') renderAccount();
  if (name === 'history') renderHistory();
  if (name === 'cart') renderCart();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showMessage(text, type = 'info', action = null) {
  const icons = { success: 'check', error: 'x', warning: 'warn', info: 'info' };
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  el.innerHTML = `<span class="toast-ic">${I(icons[type] || 'info')}</span><span class="toast-text">${esc(text)}</span>`;
  let timer = null;
  const dismiss = () => {
    if (!el.isConnected) return;
    clearTimeout(timer);
    el.classList.add('out');
    setTimeout(() => el.remove(), 300);
  };
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-action'; b.textContent = action.label;
    b.addEventListener('click', () => { dismiss(); action.fn(); });
    el.appendChild(b);
  }
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'toast-close'; close.innerHTML = I('x');
  close.setAttribute('aria-label', 'Закрыть сообщение');
  close.addEventListener('click', dismiss);
  el.appendChild(close);
  messageEl.appendChild(el);
  while (messageEl.children.length > 4) messageEl.firstChild.remove();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  timer = setTimeout(dismiss, type === 'error' ? 6500 : 4200);
}

function showFormError(el, text) {
  el.textContent = text;
  el.classList.remove('hidden');
}

function formatPrice(n) {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function formatDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '—';
  return d.toLocaleString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function flashAdded(btn) {
  if (btn.classList.contains('added')) return;
  const html = btn.innerHTML;
  btn.classList.add('added');
  btn.innerHTML = `${I('check')} Добавлено`;
  setTimeout(() => { btn.classList.remove('added'); btn.innerHTML = html; }, 900);
}

function hydrateIcons() {
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = I(el.dataset.icon); });
}

function bindEvents() {
  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-section]');
    if (nav) { showSection(nav.dataset.section); return; }
    const act = e.target.closest('[data-action]');
    if (act) {
      const id = Number(act.dataset.id);
      switch (act.dataset.action) {
        case 'details': showDetails(id, true); break;
        case 'add': if (addToCart(id)) flashAdded(act); break;
        case 'plus': changeQuantity(id, +1); break;
        case 'minus': changeQuantity(id, -1); break;
        case 'remove': removeFromCart(id); break;
      }
    }
  });

  $('filters-form').addEventListener('submit', e => { e.preventDefault(); applyFilters(); });
  $('reset-btn').addEventListener('click', resetFilters);
  $('empty-reset-btn').addEventListener('click', resetFilters);
  searchInput.addEventListener('input', () => { currentSearch = searchInput.value; renderCatalog(); });
  document.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
      renderCatalog();
    });
  });
  sortAscBtn.addEventListener('click', () => { currentSort = currentSort === 'asc' ? null : 'asc'; updateSortButtons(); renderCatalog(); });
  sortDescBtn.addEventListener('click', () => { currentSort = currentSort === 'desc' ? null : 'desc'; updateSortButtons(); renderCatalog(); });

  $('show-detail-btn').addEventListener('click', () => {
    const val = detailIdInput.value.trim();
    if (val === '') { showMessage('Введите ID товара.', 'warning'); return; }
    const id = Number(val);
    if (!Number.isFinite(id)) { showMessage('ID должен быть числом.', 'warning'); return; }
    showDetails(id, true);
  });
  $('add-to-cart-btn').addEventListener('click', () => {
    if (selectedProductId === null) { showMessage('Сначала выберите товар (Подробнее).', 'warning'); return; }
    addToCart(selectedProductId);
  });

  $('clear-cart-btn').addEventListener('click', clearCart);
  $('checkout-btn').addEventListener('click', openCheckout);

  registerForm.addEventListener('submit', handleRegister);
  loginForm.addEventListener('submit', handleLogin);
  $('logout-btn').addEventListener('click', handleLogout);

  checkoutForm.addEventListener('submit', handleCheckoutSubmit);

  $('catalog-retry').addEventListener('click', loadCatalog);
}

function init() {
  hydrateIcons();
  profile = loadProfile();
  cart = loadCart();
  orders = loadOrders();
  bindEvents();
  renderAccount();
  renderCart();
  renderHistory();
  loadCatalog();
}
init();
