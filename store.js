// ТЗ №7: единое состояние приложения. Чтение и подтверждённое изменение.
// Импортирует storage, constants, validators. НЕ импортирует ui/main/разделы.
// Импортированные имена нельзя переназначать — поэтому состояние меняем функциями.

import { readKey, writeKey } from './storage.js';
import { STORAGE_KEYS, TX_TYPES, FULFILLMENT_STAGES, CATALOG_DEFAULT_CATEGORIES, INITIAL_PRODUCTS } from './constants.js';

// ----- Внутреннее состояние (единственная копия) -----
const data = {
    profile: null,
    catalog: null,        // {products, categories, nextProductId}
    cart: [],             // [{productId, quantity}]
    orders: [],           // заказы со снимками
    bank: null,           // {userEmail, debitBalance, creditLimit, creditDebt, transactions}
    orderAdmin: []        // [{orderId, fulfillmentStatus}]
};

const errors = {
    catalog: null,
    orders: null,
    bank: null,
    orderAdmin: null
};

// Временная сессия (не финансовая): вход, режим, фильтры, выбранный товар
const session = {
    isLoggedIn: false,
    isAdmin: false,
    currentCategory: 'all',
    currentSearch: '',
    currentMinPrice: null,
    currentMaxPrice: null,
    currentSort: null,
    selectedProductId: null
};

// ----- Геттеры -----
export function getProfile() { return data.profile; }
export function getCatalog() { return data.catalog; }
export function getCart() { return data.cart; }
export function getOrders() { return data.orders; }
export function getBank() { return data.bank; }
export function getOrderAdmin() { return data.orderAdmin; }
export function getErrors() { return errors; }
export function getSession() { return session; }
export function isLoggedIn() { return session.isLoggedIn; }
export function isAdmin() { return session.isAdmin; }

// ----- Проверки доступа (читают сессию) -----
export function checkLoginAccess() {
    if (!session.isLoggedIn || !data.profile) {
        return { ok: false, error: 'Действие доступно только после учебного входа.' };
    }
    return { ok: true };
}

export function checkAdminAccess() {
    if (!session.isLoggedIn || !data.profile) return { ok: false, error: 'Админ-панель доступна только после учебного входа.' };
    if (!session.isAdmin) return { ok: false, error: 'Включите режим администратора в личном кабинете.' };
    return { ok: true };
}

// ----- Изменение сессии -----
export function setLoggedIn(v) { session.isLoggedIn = v; }
export function setAdmin(v) { session.isAdmin = v; }
export function setFilters(patch) { Object.assign(session, patch); }
export function setSelectedProduct(id) { session.selectedProductId = id; }

export function resetSessionAccess() {
    session.isLoggedIn = false;
    session.isAdmin = false;
}

// ----- Проверки целостности состояния -----
export function getCatalogStateError(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return 'запись не является объектом';
    if (!Array.isArray(s.products)) return 'products повреждён';
    if (!Array.isArray(s.categories)) return 'categories повреждён';
    if (!Number.isSafeInteger(s.nextProductId) || s.nextProductId <= 0) return 'nextProductId повреждён';
    const catSet = new Set();
    for (const c of s.categories) {
        if (typeof c !== 'string' || c.trim().length < 2) return 'некорректное название категории';
        const key = c.trim().toLowerCase();
        if (catSet.has(key)) return 'дубликат категории';
        catSet.add(key);
    }
    const ids = new Set();
    for (const p of s.products) {
        if (!p || typeof p !== 'object') return 'запись товара повреждена';
        if (!Number.isSafeInteger(p.id) || p.id <= 0 || ids.has(p.id)) return 'некорректный ID товара';
        ids.add(p.id);
        if (typeof p.name !== 'string' || p.name.trim().length < 2) return 'некорректное название товара';
        if (typeof p.category !== 'string' || !s.categories.includes(p.category)) return 'категория товара не найдена';
        if (!Number.isSafeInteger(p.price) || p.price <= 0) return 'некорректная цена товара';
        if (typeof p.isArchived !== 'boolean') return 'некорректный isArchived';
        if (p.id >= s.nextProductId) return 'nextProductId должен быть больше всех существующих ID';
    }
    return null;
}

export function getBankStateError(s) {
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

export function getOrderAdminError(arr) {
    if (!Array.isArray(arr)) return 'ожидался массив';
    const seen = new Set();
    for (const r of arr) {
        if (!r || typeof r !== 'object') return 'запись стадии повреждена';
        if (!Number.isSafeInteger(r.orderId) || r.orderId <= 0 || seen.has(r.orderId)) return 'некорректный orderId стадии';
        seen.add(r.orderId);
        if (!FULFILLMENT_STAGES.includes(r.fulfillmentStatus)) return 'неизвестная стадия';
    }
    return null;
}

// ----- Загрузка шести ключей (вызывается явно из main) -----
export function loadAll() {
    // profile
    const pr = readKey(STORAGE_KEYS.profile);
    data.profile = pr.status === 'ok' ? pr.value : null;

    // cart
    const cr = readKey(STORAGE_KEYS.cart);
    data.cart = (cr.status === 'ok' && Array.isArray(cr.value)) ? cr.value : [];

    // orders
    const or = readKey(STORAGE_KEYS.orders);
    errors.orders = null;
    if (or.status === 'ok') {
        if (Array.isArray(or.value)) data.orders = or.value;
        else { data.orders = []; errors.orders = 'Данные os_orders повреждены (ожидался массив). Сохранённые заказы не изменены.'; }
    } else if (or.status === 'error') {
        data.orders = []; errors.orders = or.error + ' Сохранённые заказы не изменены.';
    } else {
        data.orders = [];
    }

    // catalog
    const ct = readKey(STORAGE_KEYS.catalog);
    errors.catalog = null;
    if (ct.status === 'ok') {
        const err = getCatalogStateError(ct.value);
        if (err) { data.catalog = null; errors.catalog = 'Данные os_catalog повреждены (' + err + '). Сохранённый каталог не изменён.'; }
        else data.catalog = ct.value;
    } else if (ct.status === 'error') {
        data.catalog = null; errors.catalog = ct.error + ' Сохранённый каталог не изменён.';
    } else {
        data.catalog = null; // отсутствующий ключ — создадим ниже
    }

    // bank
    const bk = readKey(STORAGE_KEYS.bank);
    errors.bank = null;
    if (bk.status === 'ok') {
        const err = getBankStateError(bk.value);
        if (err) { data.bank = null; errors.bank = 'Данные os_bank повреждены (' + err + '). Сохранённые счета не изменены, операции заблокированы.'; }
        else data.bank = bk.value;
    } else if (bk.status === 'error') {
        data.bank = null; errors.bank = bk.error + ' Сохранённые счета не изменены.';
    } else {
        data.bank = null; // создадим при первом входе
    }

    // orderAdmin
    const oa = readKey(STORAGE_KEYS.orderAdmin);
    errors.orderAdmin = null;
    if (oa.status === 'ok') {
        const err = getOrderAdminError(oa.value);
        if (err) { data.orderAdmin = []; errors.orderAdmin = 'Данные os_order_admin повреждены (' + err + '). Сохранённые стадии не изменены.'; }
        else data.orderAdmin = oa.value;
    } else if (oa.status === 'error') {
        data.orderAdmin = []; errors.orderAdmin = oa.error + ' Сохранённые стадии не изменены.';
    } else {
        data.orderAdmin = [];
    }

    // Вход и режим — временные, всегда сброшены при загрузке
    resetSessionAccess();
}

// Создание начального каталога только при отсутствующем ключе (один раз)
export function ensureInitialCatalog() {
    if (data.catalog !== null || errors.catalog) return;
    const initial = {
        products: INITIAL_PRODUCTS.map(p => ({ ...p, isArchived: false })),
        categories: CATALOG_DEFAULT_CATEGORIES.slice(),
        nextProductId: INITIAL_PRODUCTS.reduce((max, p) => Math.max(max, p.id), 0) + 1
    };
    const err = getCatalogStateError(initial);
    if (err) { errors.catalog = 'Стартовый каталог некорректен: ' + err; return; }
    const w = writeKey(STORAGE_KEYS.catalog, initial);
    if (w.ok) data.catalog = initial;
    else errors.catalog = 'Не удалось сохранить стартовый каталог: ' + w.error;
}

// ----- Подтверждённые изменения: проверка → запись → память -----
export function commitCatalog(next) {
    const err = getCatalogStateError(next);
    if (err) return { ok: false, error: 'Изменение каталога отклонено: ' + err };
    const w = writeKey(STORAGE_KEYS.catalog, next);
    if (!w.ok) return { ok: false, error: w.error + ' Изменения отменены.' };
    data.catalog = next;
    return { ok: true };
}

export function commitBank(next) {
    const err = getBankStateError(next);
    if (err) return { ok: false, error: 'Операция отклонена: ' + err };
    const w = writeKey(STORAGE_KEYS.bank, next);
    if (!w.ok) return { ok: false, error: w.error + ' Операция отменена.' };
    data.bank = next;
    return { ok: true };
}

export function commitOrderAdmin(next) {
    const err = getOrderAdminError(next);
    if (err) return { ok: false, error: 'Изменение стадии отклонено: ' + err };
    const w = writeKey(STORAGE_KEYS.orderAdmin, next);
    if (!w.ok) return { ok: false, error: w.error + ' Изменения отменены.' };
    data.orderAdmin = next;
    return { ok: true };
}

export function setCart(next) {
    const w = writeKey(STORAGE_KEYS.cart, next);
    if (!w.ok) return { ok: false, error: w.error };
    data.cart = next;
    return { ok: true };
}

export function setOrders(next) {
    const w = writeKey(STORAGE_KEYS.orders, next);
    if (!w.ok) return { ok: false, error: w.error };
    data.orders = next;
    return { ok: true };
}

export function setProfile(next) {
    const w = writeKey(STORAGE_KEYS.profile, next);
    if (!w.ok) return { ok: false, error: w.error };
    data.profile = next;
    return { ok: true };
}
