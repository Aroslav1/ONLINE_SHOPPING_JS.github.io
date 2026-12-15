let catalog = [];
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

const catalogListEl = document.getElementById('catalog-list');
const catalogEmptyEl = document.getElementById('catalog-empty');
const foundCountEl = document.getElementById('found-count');
const searchInput = document.getElementById('search-input');
const minPriceInput = document.getElementById('min-price');
const maxPriceInput = document.getElementById('max-price');
const detailBlock = document.getElementById('detail-block');
const detailError = document.getElementById('detail-error');
const detailIdInput = document.getElementById('detail-id');

const cartListEl = document.getElementById('cart-list');
const cartEmptyEl = document.getElementById('cart-empty');
const cartPositionsEl = document.getElementById('cart-positions');
const cartUnitsEl = document.getElementById('cart-units');
const cartTotalEl = document.getElementById('cart-total');

const checkoutFormBlock = document.getElementById('checkout-form-block');
const checkoutSummary = document.getElementById('checkout-summary');
const checkoutForm = document.getElementById('checkout-form');
const checkoutNameInput = document.getElementById('checkout-name');
const checkoutAddrInput = document.getElementById('checkout-address');
const checkoutError = document.getElementById('checkout-error');

const accountNameEl = document.getElementById('account-name');
const accountEmailEl = document.getElementById('account-email');
const accountOrdersEl = document.getElementById('account-orders-count');
const accountNoOrdersEl = document.getElementById('account-no-orders');
const guestBlock = document.getElementById('guest-block');
const userBlock = document.getElementById('user-block');
const registerForm = document.getElementById('register-form');
const registerError = document.getElementById('register-error');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');

const historyListEl = document.getElementById('history-list');
const historyEmptyEl = document.getElementById('history-empty');
const messageEl = document.getElementById('message');

const sectionCatalog = document.getElementById('section-catalog');
const sectionCart = document.getElementById('section-cart');
const sectionAccount = document.getElementById('section-account');
const sectionBank = document.getElementById('section-bank');
const sectionHistory = document.getElementById('section-history');

const navCatalog = document.getElementById('nav-catalog');
const navCart = document.getElementById('nav-cart');
const navAccount = document.getElementById('nav-account');
const navBank = document.getElementById('nav-bank');
const navHistory = document.getElementById('nav-history');

const STORAGE_KEYS = {
    profile: 'os_profile',
    cart: 'os_cart',
    orders: 'os_orders',
    bank: 'os_bank'   // ТЗ №4: единый ключ банковского состояния
};

async function loadCatalog() {
    try {
        const response = await fetch('catalog.json');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        catalog = await response.json();
        renderCatalog();
        renderCart();
    } catch (err) {
        showMessage('Ошибка загрузки каталога: ' + err.message);
        catalogListEl.innerHTML = '<p class="error">Не удалось загрузить каталог товаров.</p>';
    }
}

function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        showMessage('Ошибка сохранения данных: ' + e.message);
    }
}

function loadFromStorage(key, defaultValue) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return defaultValue;
        return JSON.parse(raw);
    } catch (e) {
        showMessage('Ошибка чтения данных из хранилища.');
        return defaultValue;
    }
}

function saveProfile() {
    saveToStorage(STORAGE_KEYS.profile, profile);
}

function saveCart() {
    saveToStorage(STORAGE_KEYS.cart, cart);
}

function saveOrders() {
    saveToStorage(STORAGE_KEYS.orders, orders);
}

function restoreState() {
    profile = loadFromStorage(STORAGE_KEYS.profile, null);
    cart = loadFromStorage(STORAGE_KEYS.cart, []);
    if (!Array.isArray(cart)) cart = [];
    orders = loadFromStorage(STORAGE_KEYS.orders, []);
    if (!Array.isArray(orders)) orders = [];
    isLoggedIn = false;
}

function switchSection(section) {
    sectionCatalog.classList.add('hidden');
    sectionCart.classList.add('hidden');
    sectionAccount.classList.add('hidden');
    sectionBank.classList.add('hidden');
    sectionHistory.classList.add('hidden');
    navCatalog.classList.remove('active');
    navCart.classList.remove('active');
    navAccount.classList.remove('active');
    navBank.classList.remove('active');
    navHistory.classList.remove('active');
    section.classList.remove('hidden');
}

navCatalog.addEventListener('click', () => {
    switchSection(sectionCatalog);
    navCatalog.classList.add('active');
});

navCart.addEventListener('click', () => {
    switchSection(sectionCart);
    navCart.classList.add('active');
    renderCart();
});

navAccount.addEventListener('click', () => {
    switchSection(sectionAccount);
    navAccount.classList.add('active');
    renderAccount();
});

navHistory.addEventListener('click', () => {
    if (!isLoggedIn) {
        showMessage('История доступна только после входа.');
        switchSection(sectionAccount);
        navAccount.classList.add('active');
        renderAccount();
        return;
    }
    switchSection(sectionHistory);
    navHistory.classList.add('active');
    renderHistory();
});

function getFilteredCatalog() {
    let result = catalog.slice();
    if (currentCategory !== 'all') {
        result = result.filter(p => p.category === currentCategory);
    }
    if (currentSearch.trim() !== '') {
        const q = currentSearch.trim().toLowerCase();
        result = result.filter(p => p.name.toLowerCase().includes(q));
    }
    if (currentMinPrice !== null) {
        result = result.filter(p => p.price >= currentMinPrice);
    }
    if (currentMaxPrice !== null) {
        result = result.filter(p => p.price <= currentMaxPrice);
    }
    if (currentSort === 'asc') {
        result.sort((a, b) => a.price - b.price);
    } else if (currentSort === 'desc') {
        result.sort((a, b) => b.price - a.price);
    }
    return result;
}

function renderCatalog() {
    const filtered = getFilteredCatalog();
    catalogListEl.innerHTML = '';
    foundCountEl.textContent = filtered.length;
    if (filtered.length === 0) {
        catalogEmptyEl.classList.remove('hidden');
    } else {
        catalogEmptyEl.classList.add('hidden');
    }
    filtered.forEach(product => {
        const div = document.createElement('div');
        div.className = 'catalog-item';
        div.innerHTML = `
            <strong>ID ${product.id}</strong><br>
            ${product.name}<br>
            <em>${product.category}</em><br>
            <span class="price">${formatPrice(product.price)} ₽</span>
        `;
        catalogListEl.appendChild(div);
    });
}

function showDetails(id) {
    const product = catalog.find(p => p.id === id);
    detailError.classList.add('hidden');
    if (!product) {
        detailBlock.classList.add('hidden');
        detailError.textContent = 'Товар с таким ID не найден. Выбор сброшен.';
        detailError.classList.remove('hidden');
        selectedProductId = null;
        return;
    }
    selectedProductId = product.id;
    detailBlock.classList.remove('hidden');
    detailBlock.innerHTML = `
        <strong>${product.name}</strong> • ID ${product.id} •
        ${product.category} • <strong>${formatPrice(product.price)} ₽</strong>
    `;
}

function addToCart(productId) {
    const product = catalog.find(p => p.id === productId);
    if (!product) {
        showMessage('Товар не найден, добавление невозможно.');
        return;
    }
    const existing = cart.find(item => item.productId === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ productId: productId, quantity: 1 });
    }
    saveCart();
    renderCart();
}

function changeQuantity(productId, delta) {
    const item = cart.find(i => i.productId === productId);
    if (!item) {
        showMessage('Позиция отсутствует в корзине.');
        return;
    }
    item.quantity += delta;
    if (item.quantity <= 0) {
        removeFromCart(productId);
        return;
    }
    saveCart();
    renderCart();
}

function removeFromCart(productId) {
    const index = cart.findIndex(i => i.productId === productId);
    if (index === -1) {
        showMessage('Позиция отсутствует в корзине.');
        return;
    }
    cart.splice(index, 1);
    saveCart();
    renderCart();
}

function clearCart() {
    cart.length = 0;
    saveCart();
    renderCart();
}

function renderCart() {
    cartListEl.innerHTML = '';
    if (cart.length === 0) {
        cartEmptyEl.classList.remove('hidden');
        cartPositionsEl.textContent = '0';
        cartUnitsEl.textContent = '0';
        cartTotalEl.textContent = '0 ₽';
        return;
    }
    cartEmptyEl.classList.add('hidden');
    let totalPositions = 0;
    let totalUnits = 0;
    let totalPrice = 0;
    cart.forEach(item => {
        const product = catalog.find(p => p.id === item.productId);
        if (!product) return;
        const itemTotal = product.price * item.quantity;
        totalPositions += 1;
        totalUnits += item.quantity;
        totalPrice += itemTotal;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <span>ID ${product.id} <strong>${product.name}</strong>
            ${formatPrice(product.price)} × ${item.quantity} = <strong>${formatPrice(itemTotal)} ₽</strong></span>
            <span class="controls">
                <button data-action="minus" data-id="${product.id}">−</button>
                <button data-action="plus" data-id="${product.id}">+</button>
                <button data-action="remove" data-id="${product.id}">Удалить</button>
            </span>
        `;
        cartListEl.appendChild(div);
    });
    cartPositionsEl.textContent = totalPositions;
    cartUnitsEl.textContent = totalUnits;
    cartTotalEl.textContent = formatPrice(totalPrice) + ' ₽';
}

registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    registerError.classList.add('hidden');
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    if (name.length < 2) {
        showFormError(registerError, 'Имя должно содержать не менее 2 символов.');
        return;
    }
    if (!email || !isValidEmail(email)) {
        showFormError(registerError, 'Введите корректный email.');
        return;
    }
    if (profile !== null) {
        showFormError(registerError, 'Профиль уже создан. Пожалуйста, войдите.');
        return;
    }
    profile = { name: name, email: email };
    saveProfile();
    isLoggedIn = true;
    ensureBankOnLogin();   // ТЗ №4: создать счета один раз при первом входе
    renderAccount();
    showMessage('Регистрация успешна! Добро пожаловать, ' + name + '.');
    registerForm.reset();
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    if (!email) {
        showFormError(loginError, 'Введите email.');
        return;
    }
    if (!profile) {
        showFormError(loginError, 'Профиль не найден. Зарегистрируйтесь.');
        return;
    }
    if (email !== profile.email) {
        showFormError(loginError, 'Профиль не найден.');
        return;
    }
    isLoggedIn = true;
    ensureBankOnLogin();   // ТЗ №4: восстановить счета или создать при первом входе
    renderAccount();
    showMessage('Вход выполнен. Добро пожаловать, ' + profile.name + '!');
    loginForm.reset();
});

document.getElementById('logout-btn').addEventListener('click', () => {
    // Отключаем автоматический повторный вход через Google
    if (profile && profile.authProvider === 'google' &&
        window.google && google.accounts && google.accounts.id) {
        google.accounts.id.disableAutoSelect();
    }
    isLoggedIn = false;
    renderAccount();
    renderBank();          // ТЗ №4: гостю банк недоступен
    showMessage('Вы вышли из аккаунта.');
    switchSection(sectionCatalog);
    navCatalog.classList.add('active');
});

function renderAccount() {
    if (isLoggedIn && profile) {
        guestBlock.classList.add('hidden');
        userBlock.classList.remove('hidden');
        accountNameEl.textContent = profile.name;
        accountEmailEl.textContent = profile.email;

        const avatarEl = document.getElementById('account-avatar');
        if (profile.picture) {
            avatarEl.src = profile.picture;
            avatarEl.classList.remove('hidden');
        } else {
            avatarEl.removeAttribute('src');
            avatarEl.classList.add('hidden');
        }

        const userOrders = orders.filter(o => o.userEmail === profile.email);
        accountOrdersEl.textContent = userOrders.length;
        if (userOrders.length === 0) {
            accountNoOrdersEl.classList.remove('hidden');
        } else {
            accountNoOrdersEl.classList.add('hidden');
        }
    } else {
        guestBlock.classList.remove('hidden');
        userBlock.classList.add('hidden');
    }
}

document.getElementById('checkout-btn').addEventListener('click', () => {
    checkoutError.classList.add('hidden');
    if (cart.length === 0) {
        showMessage('Добавьте товары в корзину.');
        return;
    }
    if (!isLoggedIn) {
        showMessage('Для оформления заказа выполните учебный вход.');
        switchSection(sectionAccount);
        navAccount.classList.add('active');
        renderAccount();
        return;
    }
    renderCheckoutSummary();
    checkoutNameInput.value = profile.name;
    checkoutAddrInput.value = '';
    checkoutForm.reset();
    checkoutNameInput.value = profile.name;
    checkoutFormBlock.classList.remove('hidden');
});

function renderCheckoutSummary() {
    let html = '<strong>Ваш заказ:</strong><ul>';
    let total = 0;
    cart.forEach(item => {
        const product = catalog.find(p => p.id === item.productId);
        if (!product) return;
        const itemTotal = product.price * item.quantity;
        total += itemTotal;
        html += `<li>${product.name} × ${item.quantity} = ${formatPrice(itemTotal)} ₽</li>`;
    });
    html += `</ul><strong>Итого: ${formatPrice(total)} ₽</strong>`;
    checkoutSummary.innerHTML = html;
}

document.getElementById('back-to-cart-btn').addEventListener('click', () => {
    checkoutFormBlock.classList.add('hidden');
});

checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    checkoutError.classList.add('hidden');
    if (!isLoggedIn || !profile) {
        showFormError(checkoutError, 'Вы не вошли в систему.');
        return;
    }
    if (cart.length === 0) {
        showFormError(checkoutError, 'Корзина пуста. Добавьте товары.');
        return;
    }
    const recipientName = checkoutNameInput.value.trim();
    if (recipientName.length < 2) {
        showFormError(checkoutError, 'Имя получателя: минимум 2 символа.');
        return;
    }
    const address = checkoutAddrInput.value.trim();
    if (address.length < 5) {
        showFormError(checkoutError, 'Адрес доставки: минимум 5 символов.');
        return;
    }
    const paymentRadio = checkoutForm.querySelector('input[name="payment"]:checked');
    if (!paymentRadio) {
        showFormError(checkoutError, 'Выберите способ оплаты: Debit или Credit.');
        return;
    }
    const paymentMethod = paymentRadio.value;
    for (const item of cart) {
        const product = catalog.find(p => p.id === item.productId);
        if (!product) {
            showFormError(checkoutError, `Товар с ID ${item.productId} не найден в каталоге.`);
            return;
        }
        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
            showFormError(checkoutError, 'Количество должно быть положительным целым числом.');
            return;
        }
    }
    let total = 0;
    cart.forEach(item => {
        const product = catalog.find(p => p.id === item.productId);
        if (product) total += product.price * item.quantity;
    });
    const itemsSnapshot = cart.map(item => {
        const product = catalog.find(p => p.id === item.productId);
        return {
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: item.quantity
        };
    });
    const maxId = orders.reduce((max, o) => Math.max(max, o.id), 0);
    const newOrderId = maxId + 1;
    const order = {
        id: newOrderId,
        createdAt: new Date().toISOString(),
        userEmail: profile.email,
        items: itemsSnapshot,
        total: total,
        paymentMethod: paymentMethod,
        status: 'DEMO_CREATED'   // ТЗ №4: списания при оформлении нет, оплата — отдельно
    };
    orders.push(order);
    saveOrders();
    cart.length = 0;
    saveCart();
    renderCart();
    renderAccount();
    checkoutFormBlock.classList.add('hidden');
    checkoutForm.reset();
    showMessage(`Учебный заказ создан. Оплата не выполнялась. Заказ №${newOrderId} на ${formatPrice(total)} ₽. Оплатите его в «Истории заказов».`);
});

function renderHistory() {
    historyListEl.innerHTML = '';
    if (!isLoggedIn || !profile) {
        historyEmptyEl.classList.remove('hidden');
        historyEmptyEl.textContent = 'Войдите, чтобы просмотреть историю.';
        return;
    }
    const userOrders = orders
        .filter(o => o.userEmail === profile.email)
        .sort((a, b) => b.id - a.id);
    if (userOrders.length === 0) {
        historyEmptyEl.classList.remove('hidden');
        historyEmptyEl.textContent = 'У вас пока нет заказов';
        return;
    }
    historyEmptyEl.classList.add('hidden');
    userOrders.forEach(order => {
        const card = document.createElement('div');
        card.className = 'order-card';
        const dateStr = new Date(order.createdAt).toLocaleString('ru-RU');
        let itemsHtml = '<ul class="order-items">';
        order.items.forEach(item => {
            itemsHtml += `<li>${item.name} × ${item.quantity} = ${formatPrice(item.price * item.quantity)} ₽</li>`;
        });
        itemsHtml += '</ul>';
        // ТЗ №4: статус вычисляется по банковской истории, а не хранится в заказе
        const displayStatus = getOrderDisplayStatus(order);
        const isPaid = displayStatus === 'DEMO_PAID';
        const payButtonHtml = isPaid ? '' :
            `<button class="pay-order-btn" data-order-id="${order.id}">Оплатить (${order.paymentMethod})</button>`;
        card.innerHTML = `
            <div class="order-header">
                <strong>Заказ №${order.id}</strong>
                <span>${dateStr}</span>
                <span class="order-status ${isPaid ? 'paid' : 'unpaid'}">${displayStatus}</span>
                <span class="order-payment">${order.paymentMethod}</span>
            </div>
            ${itemsHtml}
            <div class="order-total">Итого: ${formatPrice(order.total)} ₽</div>
            ${payButtonHtml}
            <div id="pay-error-${order.id}" class="error hidden"></div>
        `;
        historyListEl.appendChild(card);
    });
}

function applyFilters() {
    const searchValue = searchInput.value.trim();
    const minRaw = minPriceInput.value.trim();
    const maxRaw = maxPriceInput.value.trim();
    let minVal = null, maxVal = null;
    if (minRaw !== '') {
        minVal = Number(minRaw);
        if (!Number.isFinite(minVal) || minVal < 0) {
            showMessage('Минимальная цена должна быть неотрицательным числом.');
            return;
        }
    }
    if (maxRaw !== '') {
        maxVal = Number(maxRaw);
        if (!Number.isFinite(maxVal) || maxVal < 0) {
            showMessage('Максимальная цена должна быть неотрицательным числом.');
            return;
        }
    }
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
        showMessage('Минимальная цена не может быть больше максимальной.');
        return;
    }
    currentSearch = searchValue;
    currentMinPrice = minVal;
    currentMaxPrice = maxVal;
    renderCatalog();
}

function resetFilters() {
    currentCategory = 'all';
    currentSearch = '';
    currentMinPrice = null;
    currentMaxPrice = null;
    currentSort = null;
    searchInput.value = '';
    minPriceInput.value = '';
    maxPriceInput.value = '';
    document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-category="all"]').classList.add('active');
    renderCatalog();
}

document.getElementById('apply-btn').addEventListener('click', applyFilters);
document.getElementById('reset-btn').addEventListener('click', resetFilters);

document.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.category;
        renderCatalog();
    });
});

document.getElementById('sort-asc').addEventListener('click', () => {
    currentSort = 'asc';
    renderCatalog();
});

document.getElementById('sort-desc').addEventListener('click', () => {
    currentSort = 'desc';
    renderCatalog();
});

document.getElementById('show-detail-btn').addEventListener('click', () => {
    const val = detailIdInput.value.trim();
    if (val === '') {
        showMessage('Введите ID товара.');
        return;
    }
    const id = Number(val);
    if (!Number.isFinite(id)) {
        showMessage('ID должен быть числом.');
        return;
    }
    showDetails(id);
});

document.getElementById('add-to-cart-btn').addEventListener('click', () => {
    if (selectedProductId === null) {
        showMessage('Сначала выберите товар (Подробнее).');
        return;
    }
    addToCart(selectedProductId);
    showMessage('Товар добавлен в корзину.');
});

document.getElementById('clear-cart-btn').addEventListener('click', clearCart);

cartListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;
    if (action === 'plus') changeQuantity(id, +1);
    if (action === 'minus') changeQuantity(id, -1);
    if (action === 'remove') removeFromCart(id);
});

function formatPrice(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function showMessage(text) {
    messageEl.textContent = text;
    messageEl.classList.remove('hidden');
    setTimeout(() => messageEl.classList.add('hidden'), 3000);
}

function showFormError(el, text) {
    el.textContent = text;
    el.classList.remove('hidden');
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function init() {
    restoreState();
    loadCatalog().then(() => {
        renderAccount();
        renderCart();
    });
    switchSection(sectionCatalog);
    navCatalog.classList.add('active');
    document.querySelector('[data-category="all"]').classList.add('active');
}

init();

/* ============================================================
   Вход / регистрация через Google (OAuth 2.0 / OpenID Connect)
   Google Identity Services (GIS)
   ============================================================ */

// OAuth Client ID из Google Cloud Console (публичный, не секрет)
const GOOGLE_CLIENT_ID = '337846455930-vt15eocdn7sj2udgvk1fejoqiodqq703.apps.googleusercontent.com';

const googleBtnEl = document.getElementById('google-btn');
const googleAuthError = document.getElementById('google-auth-error');

// Декодирование payload ID-токена (JWT), с поддержкой UTF-8 (кириллица в имени)
function decodeJwtPayload(jwt) {
    const base64Url = jwt.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
    const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
}

// Callback: Google возвращает сюда ID-токен после успешного входа
function handleGoogleCredential(response) {
    googleAuthError.classList.add('hidden');
    try {
        if (!response || !response.credential) {
            throw new Error('Google не вернул ID-токен.');
        }
        const payload = decodeJwtPayload(response.credential);

        // Базовые проверки токена. ВНИМАНИЕ: это учебный frontend без backend,
        // поэтому подпись токена здесь не проверяется. В реальном проекте
        // проверку подписи обязан выполнять сервер!
        const validIssuer = payload.iss === 'https://accounts.google.com'
            || payload.iss === 'accounts.google.com';
        if (!validIssuer) throw new Error('Неверный издатель токена.');
        if (payload.aud !== GOOGLE_CLIENT_ID) throw new Error('Токен выдан для другого приложения.');
        if (!payload.exp || payload.exp * 1000 < Date.now()) throw new Error('Токен истёк, попробуйте ещё раз.');
        if (!payload.email || !payload.email_verified) throw new Error('Email аккаунта Google не подтверждён.');

        const email = payload.email.trim().toLowerCase();
        const isNewUser = !profile || profile.email !== email;

        // Регистрация (если профиля нет) или вход в существующий профиль.
        // Заказы привязаны к email, поэтому история не теряется.
        profile = {
            name: payload.name || payload.given_name || email.split('@')[0],
            email: email,
            picture: payload.picture || null,
            googleId: payload.sub,
            authProvider: 'google'
        };
        saveProfile();
        isLoggedIn = true;
        ensureBankOnLogin();   // ТЗ №4: счета создаются один раз / восстанавливаются
        renderAccount();
        showMessage(isNewUser
            ? 'Регистрация через Google выполнена! Добро пожаловать, ' + profile.name + '.'
            : 'Вход через Google выполнен. Добро пожаловать, ' + profile.name + '!');
    } catch (err) {
        showFormError(googleAuthError, 'Ошибка входа через Google: ' + err.message);
    }
}

function initGoogleAuth() {
    google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
        auto_select: false,
        cancel_on_tap_outside: true
    });
    google.accounts.id.renderButton(googleBtnEl, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 260,
        locale: 'ru'
    });
}

// Скрипт GIS подключён с async defer — дожидаемся его загрузки
(function waitForGoogleLibrary() {
    if (location.protocol === 'file:') {
        showFormError(googleAuthError, 'Вход через Google работает только через http(s). Запустите Live Server или python -m http.server.');
        return;
    }
    let attempts = 0;
    const timer = setInterval(() => {
        attempts += 1;
        if (window.google && google.accounts && google.accounts.id) {
            clearInterval(timer);
            try {
                initGoogleAuth();
            } catch (err) {
                showFormError(googleAuthError, 'Не удалось инициализировать Google Sign-In: ' + err.message);
            }
        } else if (attempts >= 50) { // ~10 секунд ожидания
            clearInterval(timer);
            showFormError(googleAuthError, 'Не удалось загрузить Google Sign-In. Проверьте интернет или блокировщик рекламы.');
        }
    }, 200);
})();

/* ============================================================
   ТЗ №4 — BANKING & PAYMENT SYSTEM (учебная имитация)
   Разделение ответственности (SOLID):
   - проверки:  checkBankAccess, parseAmount, getBankStateError
   - расчёты:   calcCreditInterest, getAvailableCredit, buildNextBankState
   - хранение:  loadBankState, commitBankState (одна запись os_bank)
   - вывод:     renderBank, renderBankTransactions, renderHistory
   ============================================================ */

// Фиксированные типы операций и способов оплаты (аналог Java Enums)
const TX_TYPES = Object.freeze({
    TOP_UP: 'TOP_UP',
    CREDIT_TO_DEBIT: 'CREDIT_TO_DEBIT',
    DEBIT_TO_CREDIT: 'DEBIT_TO_CREDIT',
    PAYMENT_DEBIT: 'PAYMENT_DEBIT',
    PAYMENT_CREDIT: 'PAYMENT_CREDIT'
});

const TX_LABELS = Object.freeze({
    TOP_UP: 'Пополнение',
    CREDIT_TO_DEBIT: 'Credit → Debit',
    DEBIT_TO_CREDIT: 'Debit → Credit (погашение)',
    PAYMENT_DEBIT: 'Оплата заказа (Debit)',
    PAYMENT_CREDIT: 'Оплата заказа (Credit)'
});

const PAYMENT_METHODS = Object.freeze(['Debit', 'Credit']);
const BANK_START_DEBIT = 10000;      // стартовые собственные средства, ₽
const BANK_CREDIT_LIMIT = 30000;     // максимальный долг с процентами, ₽
const CREDIT_INTEREST_RATE = 0.10;   // разовая надбавка 10% за использование кредита

let bank = null;            // банковское состояние в памяти (единый источник — os_bank)
let bankLoadError = null;   // текст ошибки чтения os_bank; блокирует операции и перезапись

// DOM раздела «Банк»
const bankGuestBlock = document.getElementById('bank-guest-block');
const bankErrorBlock = document.getElementById('bank-error-block');
const bankContent = document.getElementById('bank-content');
const bankOwnerEmailEl = document.getElementById('bank-owner-email');
const bankDebitBalanceEl = document.getElementById('bank-debit-balance');
const bankCreditLimitEl = document.getElementById('bank-credit-limit');
const bankCreditDebtEl = document.getElementById('bank-credit-debt');
const bankCreditAvailableEl = document.getElementById('bank-credit-available');
const bankTxListEl = document.getElementById('bank-tx-list');
const bankTxEmptyEl = document.getElementById('bank-tx-empty');
const bankTxSummaryEl = document.getElementById('bank-tx-summary');

// --- Модель: начальное состояние (создаётся один раз при первом входе) ---
function createInitialBankState(email) {
    return {
        userEmail: email,
        debitBalance: BANK_START_DEBIT,
        creditLimit: BANK_CREDIT_LIMIT,
        creditDebt: 0,
        transactions: []
    };
}

// --- Проверка целостности состояния (при чтении и перед сохранением) ---
function getBankStateError(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return 'запись не является объектом';
    if (typeof s.userEmail !== 'string' || s.userEmail === '') return 'не указан владелец счетов';
    for (const field of ['debitBalance', 'creditLimit', 'creditDebt']) {
        if (!Number.isSafeInteger(s[field]) || s[field] < 0) return `поле ${field} повреждено`;
    }
    if (s.creditLimit <= 0) return 'некорректный кредитный лимит';
    if (s.creditDebt > s.creditLimit) return 'задолженность превышает лимит';
    if (!Array.isArray(s.transactions)) return 'история операций повреждена';
    const seenIds = new Set();
    const paidOrderIds = new Set();
    for (const t of s.transactions) {
        if (!t || typeof t !== 'object') return 'запись операции повреждена';
        if (!Number.isSafeInteger(t.id) || t.id <= 0 || seenIds.has(t.id)) return 'некорректный номер операции';
        seenIds.add(t.id);
        if (!Object.values(TX_TYPES).includes(t.type)) return 'неизвестный тип операции';
        if (typeof t.createdAt !== 'string') return 'некорректная дата операции';
        if (!Number.isSafeInteger(t.amount) || t.amount <= 0) return 'некорректная сумма операции';
        if (!Number.isSafeInteger(t.interest) || t.interest < 0) return 'некорректные проценты';
        if (t.orderId !== null && !Number.isSafeInteger(t.orderId)) return 'некорректный номер заказа';
        if (!Number.isSafeInteger(t.debitAfter) || t.debitAfter < 0) return 'некорректный снимок Debit';
        if (!Number.isSafeInteger(t.debtAfter) || t.debtAfter < 0) return 'некорректный снимок долга';
        if (t.type === TX_TYPES.PAYMENT_DEBIT || t.type === TX_TYPES.PAYMENT_CREDIT) {
            if (t.orderId === null || paidOrderIds.has(t.orderId)) return 'обнаружена повторная оплата заказа';
            paidOrderIds.add(t.orderId);
        }
    }
    return null;
}

// --- Хранение: чтение os_bank. Повреждённые данные НЕ перезаписываем ---
function loadBankState() {
    bank = null;
    bankLoadError = null;
    let raw = null;
    try {
        raw = localStorage.getItem(STORAGE_KEYS.bank);
    } catch (e) {
        bankLoadError = 'Нет доступа к localStorage: ' + e.message;
        return;
    }
    if (raw === null) return; // счетов ещё нет — создадим при первом входе
    try {
        const parsed = JSON.parse(raw);
        const err = getBankStateError(parsed);
        if (err) throw new Error(err);
        bank = parsed;
    } catch (e) {
        bank = null;
        bankLoadError = 'Данные os_bank повреждены (' + e.message + '). Сохранённые счета не изменены, операции заблокированы.';
        showMessage('Ошибка чтения банковских данных. Счета не перезаписаны.');
    }
}

// --- Инициализация один раз: при входе, если сохранённых счетов нет ---
function ensureBankOnLogin() {
    if (!isLoggedIn || !profile) return;
    if (bankLoadError) { renderBank(); return; } // не выдаём стартовые 10 000 поверх повреждённой записи
    if (bank === null) {
        const initial = createInitialBankState(profile.email);
        if (commitBankState(initial)) {
            showMessage(`Учебные счета созданы: Debit ${formatPrice(BANK_START_DEBIT)} ₽, доступный кредит ${formatPrice(BANK_CREDIT_LIMIT)} ₽.`);
        }
        return;
    }
    if (bank.userEmail !== profile.email) {
        showMessage('Внимание: сохранённые счета принадлежат другому профилю. Операции недоступны.');
    }
    renderBank();
}

// --- Проверка доступа: вход + существование счетов + принадлежность профилю ---
function checkBankAccess() {
    if (!isLoggedIn || !profile) {
        return { ok: false, error: 'Банковские операции доступны только после учебного входа.' };
    }
    if (bankLoadError) return { ok: false, error: bankLoadError };
    if (!bank) return { ok: false, error: 'Учебные счета не инициализированы. Выйдите и войдите снова.' };
    if (bank.userEmail !== profile.email) {
        return { ok: false, error: 'Счета принадлежат другому профилю (' + bank.userEmail + '). Операции недоступны.' };
    }
    return { ok: true };
}

// --- Общая проверка суммы: только целые положительные безопасные числа ---
function parseAmount(raw) {
    const trimmed = String(raw).trim();
    if (trimmed === '') {
        return { ok: false, error: 'Введите сумму.' };
    }
    const value = Number(trimmed);
    if (Number.isNaN(value)) {
        return { ok: false, error: 'Сумма должна быть числом, например 500 или 2500.' };
    }
    if (!Number.isSafeInteger(value)) {
        return { ok: false, error: 'Допускаются только целые числа в безопасном диапазоне: без дробей, Infinity и переполнения.' };
    }
    if (value <= 0) {
        return { ok: false, error: 'Сумма должна быть положительной (больше нуля).' };
    }
    return { ok: true, value: value };
}

// --- Расчёты ---
function calcCreditInterest(amount) {
    return Math.round(amount * CREDIT_INTEREST_RATE); // разовые 10%, округление до целого рубля
}

function getAvailableCredit() {
    return bank.creditLimit - bank.creditDebt; // вычисляемая величина, отдельно не хранится
}

// --- Чистая функция: проверки ограничений + расчёт НОВОГО состояния.
//     Текущий bank не изменяется: при ошибке счета остаются прежними. ---
function buildNextBankState(type, amount, orderId = null) {
    const debit = bank.debitBalance;
    const debt = bank.creditDebt;
    const limit = bank.creditLimit;
    let newDebit = debit;
    let newDebt = debt;
    let interest = 0;

    switch (type) {
        case TX_TYPES.TOP_UP:
            newDebit = debit + amount;
            break;

        case TX_TYPES.CREDIT_TO_DEBIT:
        case TX_TYPES.PAYMENT_CREDIT: {
            interest = calcCreditInterest(amount);
            const growth = amount + interest; // прирост задолженности = сумма + проценты
            if (growth > limit - debt) {
                return {
                    ok: false,
                    error: `Недостаточно доступного кредита: с процентами нужно ${formatPrice(growth)} ₽ ` +
                           `(проценты ${formatPrice(interest)} ₽), доступно ${formatPrice(limit - debt)} ₽.`
                };
            }
            newDebt = debt + growth;
            if (type === TX_TYPES.CREDIT_TO_DEBIT) newDebit = debit + amount;
            break;
        }

        case TX_TYPES.DEBIT_TO_CREDIT:
            if (debt === 0) {
                return { ok: false, error: 'Задолженности нет — погашение недоступно.' };
            }
            if (amount > debit) {
                return { ok: false, error: 'Недостаточно средств на Debit для погашения.' };
            }
            if (amount > debt) {
                return { ok: false, error: `Сумма превышает текущую задолженность (${formatPrice(debt)} ₽).` };
            }
            newDebit = debit - amount;
            newDebt = debt - amount; // новые проценты при погашении не начисляются
            break;

        case TX_TYPES.PAYMENT_DEBIT:
            if (amount > debit) {
                return {
                    ok: false,
                    error: `Недостаточно средств на Debit: нужно ${formatPrice(amount)} ₽, доступно ${formatPrice(debit)} ₽.`
                };
            }
            newDebit = debit - amount;
            break;

        default:
            return { ok: false, error: 'Неизвестный тип операции.' };
    }

    // Контроль целостности итоговых сумм
    if (!Number.isSafeInteger(newDebit) || newDebit < 0) {
        return { ok: false, error: 'Операция отклонена: итоговый баланс Debit выходит за допустимые границы.' };
    }
    if (!Number.isSafeInteger(newDebt) || newDebt < 0 || newDebt > limit) {
        return { ok: false, error: 'Операция отклонена: задолженность выходит за допустимые границы (0…30 000 ₽).' };
    }

    const tx = {
        id: bank.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
        createdAt: new Date().toISOString(),
        type: type,
        amount: amount,
        interest: interest,
        orderId: orderId,
        debitAfter: newDebit,
        debtAfter: newDebt
    };

    const nextState = {
        userEmail: bank.userEmail,
        debitBalance: newDebit,
        creditLimit: limit,
        creditDebt: newDebt,
        transactions: bank.transactions.concat(tx)
    };
    return { ok: true, state: nextState };
}

// --- Хранение: сначала проверяем и сохраняем одной записью,
//     и только после успеха обновляем память и интерфейс ---
function commitBankState(nextState) {
    const integrityError = getBankStateError(nextState);
    if (integrityError) {
        showMessage('Операция отклонена: ' + integrityError);
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEYS.bank, JSON.stringify(nextState));
    } catch (e) {
        showMessage('Ошибка сохранения банковского состояния: ' + e.message + '. Операция отменена.');
        return false;
    }
    bank = nextState;
    renderBank();
    renderHistory(); // статусы заказов могли измениться (оплата)
    return true;
}

// --- Оплата заказа (кнопка «Оплатить» в истории заказов) ---
function isOrderPaid(order) {
    return Boolean(bank) && bank.userEmail === order.userEmail &&
        bank.transactions.some(t =>
            (t.type === TX_TYPES.PAYMENT_DEBIT || t.type === TX_TYPES.PAYMENT_CREDIT) &&
            t.orderId === order.id);
}

function getOrderDisplayStatus(order) {
    // DEMO_PAID только при наличии успешной банковской операции с этим orderId
    return isOrderPaid(order) ? 'DEMO_PAID' : 'DEMO_CREATED';
}

function payOrder(orderId) {
    const errEl = document.getElementById('pay-error-' + orderId);
    if (errEl) errEl.classList.add('hidden');
    const fail = (msg) => {
        if (errEl) showFormError(errEl, msg);
        else showMessage(msg);
    };

    const access = checkBankAccess();
    if (!access.ok) { fail(access.error); return; }

    const order = orders.find(o => o.id === orderId);
    if (!order) { fail('Заказ не найден.'); return; }
    if (order.userEmail !== profile.email) { fail('Заказ принадлежит другому профилю.'); return; }
    if (isOrderPaid(order)) { fail('Заказ уже оплачен. Повторная оплата запрещена.'); return; }
    if (!PAYMENT_METHODS.includes(order.paymentMethod)) { fail('Недопустимый способ оплаты заказа.'); return; }

    // Сумму берём из сохранённого заказа, а не из текста на экране
    const amount = order.total;
    if (!Number.isSafeInteger(amount) || amount <= 0) { fail('Некорректная сумма заказа.'); return; }

    const type = order.paymentMethod === 'Debit' ? TX_TYPES.PAYMENT_DEBIT : TX_TYPES.PAYMENT_CREDIT;
    const result = buildNextBankState(type, amount, order.id);
    if (!result.ok) { fail(result.error); return; }
    if (!commitBankState(result.state)) { fail('Операция отменена: не удалось сохранить состояние.'); return; }

    showMessage(`Учебная оплата выполнена. Заказ №${order.id} • ${formatPrice(amount)} ₽ (${order.paymentMethod}).`);
}

historyListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.pay-order-btn');
    if (!btn) return;
    payOrder(Number(btn.dataset.orderId));
});

// --- Ручные операции: общая обработка форм с проверкой суммы ---
function handleBankForm(formId, inputId, errorId, type, successText) {
    const form = document.getElementById(formId);
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        errorEl.classList.add('hidden');
        const access = checkBankAccess();
        if (!access.ok) { showFormError(errorEl, access.error); return; }
        const parsed = parseAmount(input.value);
        if (!parsed.ok) { showFormError(errorEl, parsed.error); return; }
        const result = buildNextBankState(type, parsed.value, null);
        if (!result.ok) { showFormError(errorEl, result.error); return; }
        if (!commitBankState(result.state)) {
            showFormError(errorEl, 'Не удалось сохранить состояние. Операция отменена.');
            return;
        }
        input.value = '';
        showMessage(successText(parsed.value, result.state));
    });
}

handleBankForm('topup-form', 'topup-amount', 'topup-error', TX_TYPES.TOP_UP,
    (v) => `Пополнение выполнено: +${formatPrice(v)} ₽ на Debit.`);

handleBankForm('credit-to-debit-form', 'credit-to-debit-amount', 'credit-to-debit-error', TX_TYPES.CREDIT_TO_DEBIT,
    (v, s) => {
        const t = s.transactions[s.transactions.length - 1];
        return `Перевод выполнен: +${formatPrice(v)} ₽ на Debit; долг +${formatPrice(v + t.interest)} ₽ (проценты ${formatPrice(t.interest)} ₽).`;
    });

handleBankForm('debit-to-credit-form', 'debit-to-credit-amount', 'debit-to-credit-error', TX_TYPES.DEBIT_TO_CREDIT,
    (v) => `Погашение выполнено: задолженность уменьшена на ${formatPrice(v)} ₽.`);

// --- Вывод: карточки счетов и история операций ---
function renderBank() {
    bankErrorBlock.classList.add('hidden');
    if (!isLoggedIn || !profile) {
        bankGuestBlock.classList.remove('hidden');
        bankContent.classList.add('hidden');
        return;
    }
    bankGuestBlock.classList.add('hidden');
    const access = checkBankAccess();
    if (!access.ok) {
        bankContent.classList.add('hidden');
        showFormError(bankErrorBlock, access.error);
        return;
    }
    bankContent.classList.remove('hidden');
    bankOwnerEmailEl.textContent = bank.userEmail;
    bankDebitBalanceEl.textContent = formatPrice(bank.debitBalance) + ' ₽';
    bankCreditLimitEl.textContent = formatPrice(bank.creditLimit) + ' ₽';
    bankCreditDebtEl.textContent = formatPrice(bank.creditDebt) + ' ₽';
    bankCreditAvailableEl.textContent = formatPrice(getAvailableCredit()) + ' ₽';
    renderBankTransactions();
}

function renderBankTransactions() {
    bankTxListEl.innerHTML = '';
    const txs = bank.transactions.slice().sort((a, b) => b.id - a.id); // от новых к старым
    if (txs.length === 0) {
        bankTxEmptyEl.classList.remove('hidden');
        bankTxSummaryEl.classList.add('hidden');
        return;
    }
    bankTxEmptyEl.classList.add('hidden');
    const totalInterest = txs.reduce((sum, t) => sum + t.interest, 0);
    bankTxSummaryEl.textContent = `Всего операций: ${txs.length} • Проценты всего: ${formatPrice(totalInterest)} ₽`;
    bankTxSummaryEl.classList.remove('hidden');
    txs.forEach(t => {
        const div = document.createElement('div');
        div.className = 'bank-tx';
        const dateStr = new Date(t.createdAt).toLocaleString('ru-RU');
        const orderPart = t.orderId !== null ? ` • заказ №${t.orderId}` : '';
        div.innerHTML = `
            <span class="tx-type">№${t.id} ${t.type}</span> — ${TX_LABELS[t.type]}<br>
            Сумма: <strong>${formatPrice(t.amount)} ₽</strong> • Проценты: ${formatPrice(t.interest)} ₽${orderPart}
            <div class="tx-meta">${dateStr} • Debit после: ${formatPrice(t.debitAfter)} ₽ • Долг после: ${formatPrice(t.debtAfter)} ₽</div>
        `;
        bankTxListEl.appendChild(div);
    });
}

// --- Навигация: «Банк» в меню и кнопка «Банк» в личном кабинете ---
navBank.addEventListener('click', () => {
    if (!isLoggedIn) {
        showMessage('Банк доступен только после учебного входа.');
        switchSection(sectionAccount);
        navAccount.classList.add('active');
        renderAccount();
        return;
    }
    switchSection(sectionBank);
    navBank.classList.add('active');
    renderBank();
});

document.getElementById('account-bank-btn').addEventListener('click', () => {
    switchSection(sectionBank);
    navBank.classList.add('active');
    renderBank();
});

document.getElementById('bank-login-btn').addEventListener('click', () => {
    switchSection(sectionAccount);
    navAccount.classList.add('active');
    renderAccount();
});

// Восстановление os_bank при загрузке страницы (вход остаётся временным)
loadBankState();
renderBank();
