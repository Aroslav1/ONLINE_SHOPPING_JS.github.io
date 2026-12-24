export const STORAGE_KEYS = Object.freeze({
    profile: 'os_profile',
    cart: 'os_cart',
    orders: 'os_orders',
    bank: 'os_bank',
    catalog: 'os_catalog',
    orderAdmin: 'os_order_admin'
});

export const CATALOG_DEFAULT_CATEGORIES = Object.freeze(['Электроника', 'Одежда', 'Дом']);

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

export const GOOGLE_CLIENT_ID = '337846455930-vt15eocdn7sj2udgvk1fejoqiodqq703.apps.googleusercontent.com';
