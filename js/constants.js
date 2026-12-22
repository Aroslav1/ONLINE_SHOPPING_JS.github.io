// ТЗ №7: константы. Не импортирует функциональные разделы магазина.

export const STORAGE_KEYS = Object.freeze({
    profile: 'os_profile',
    cart: 'os_cart',
    orders: 'os_orders',
    bank: 'os_bank',
    catalog: 'os_catalog',
    orderAdmin: 'os_order_admin'
});

export const CATALOG_DEFAULT_CATEGORIES = Object.freeze(['Электроника', 'Одежда', 'Дом']);

// Стартовый набор из 9 товаров (только для первого запуска, когда os_catalog отсутствует)
export const INITIAL_PRODUCTS = Object.freeze([
    { id: 1, name: 'Ноутбук', category: 'Электроника', price: 85000 },
    { id: 2, name: 'Футболка', category: 'Одежда', price: 1500 },
    { id: 3, name: 'Чайник', category: 'Дом', price: 2800 },
    { id: 4, name: 'Телефон', category: 'Электроника', price: 35000 },
    { id: 5, name: 'Куртка', category: 'Одежда', price: 6200 },
    { id: 6, name: 'Настольная лампа', category: 'Дом', price: 3900 },
    { id: 7, name: 'Наушники', category: 'Электроника', price: 4500 },
    { id: 8, name: 'Джинсы', category: 'Одежда', price: 3200 },
    { id: 9, name: 'Кружка', category: 'Дом', price: 650 }
]);

// Банк (ТЗ №4): учебные правила, не менять
export const BANK_START_DEBIT = 10000;
export const BANK_CREDIT_LIMIT = 30000;
export const CREDIT_INTEREST_RATE = 0.10;

export const TX_TYPES = Object.freeze({
    TOP_UP: 'TOP_UP',
    CREDIT_TO_DEBIT: 'CREDIT_TO_DEBIT',
    DEBIT_TO_CREDIT: 'DEBIT_TO_CREDIT',
    PAYMENT_DEBIT: 'PAYMENT_DEBIT',
    PAYMENT_CREDIT: 'PAYMENT_CREDIT'
});

export const TX_LABELS = Object.freeze({
    TOP_UP: 'Пополнение',
    CREDIT_TO_DEBIT: 'Credit → Debit',
    DEBIT_TO_CREDIT: 'Debit → Credit (погашение)',
    PAYMENT_DEBIT: 'Оплата заказа (Debit)',
    PAYMENT_CREDIT: 'Оплата заказа (Credit)'
});

export const PAYMENT_METHODS = Object.freeze(['Debit', 'Credit']);
export const ORDER_STATUS = Object.freeze({ CREATED: 'DEMO_CREATED', PAID: 'DEMO_PAID' });

// Стадии обработки (ТЗ №5)
export const FULFILLMENT_STAGES = Object.freeze(['NEW', 'PROCESSING', 'SHIPPED', 'COMPLETED']);
export const FULFILLMENT_FLOW = Object.freeze({
    NEW: 'PROCESSING',
    PROCESSING: 'SHIPPED',
    SHIPPED: 'COMPLETED',
    COMPLETED: null
});
export const FULFILLMENT_LABELS = Object.freeze({
    NEW: 'новый',
    PROCESSING: 'в обработке',
    SHIPPED: 'отправлен',
    COMPLETED: 'завершён'
});

// Google OAuth Client ID (публичный, не секрет)
export const GOOGLE_CLIENT_ID = '337846455930-vt15eocdn7sj2udgvk1fejoqiodqq703.apps.googleusercontent.com';
