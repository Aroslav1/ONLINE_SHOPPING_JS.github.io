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
const sectionHistory = document.getElementById('section-history');

const navCatalog = document.getElementById('nav-catalog');
const navCart = document.getElementById('nav-cart');
const navAccount = document.getElementById('nav-account');
const navHistory = document.getElementById('nav-history');

const STORAGE_KEYS = {
    profile: 'os_profile',
    cart: 'os_cart',
    orders: 'os_orders'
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
    sectionHistory.classList.add('hidden');
    navCatalog.classList.remove('active');
    navCart.classList.remove('active');
    navAccount.classList.remove('active');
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
        status: 'DEMO_CREATED'
    };
    orders.push(order);
    saveOrders();
    cart.length = 0;
    saveCart();
    renderCart();
    renderAccount();
    checkoutFormBlock.classList.add('hidden');
    checkoutForm.reset();
    showMessage(`Учебный заказ создан. Оплата не выполнялась. Заказ №${newOrderId} на ${formatPrice(total)} ₽.`);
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
        card.innerHTML = `
            <div class="order-header">
                <strong>Заказ №${order.id}</strong>
                <span>${dateStr}</span>
                <span class="order-status">${order.status}</span>
                <span class="order-payment">${order.paymentMethod}</span>
            </div>
            ${itemsHtml}
            <div class="order-total">Итого: ${formatPrice(order.total)} ₽</div>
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
