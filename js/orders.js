// ТЗ №7: создание заказа со снимком данных и чтение истории.
// Импортирует store, catalog (товары для снимка), validators, constants.
// НЕ импортирует bank — статус оплаты вычисляет bank, main передаёт его в ui.

import * as store from './store.js';
import { findProductAny } from './catalog.js';
import { validateName } from './validators.js';
import { PAYMENT_METHODS, ORDER_STATUS } from './constants.js';

export function getOrders() { return store.getOrders(); }

export function findOrder(id) {
    return store.getOrders().find(o => o.id === id);
}

export function getUserOrders(email) {
    return store.getOrders().filter(o => o.userEmail === email).sort((a, b) => b.id - a.id);
}

// Создание заказа: проверяем поля и товары, делаем снимок, сохраняем, очищаем корзину.
// items передаёт main (получает из cart). Возвращает { ok, order? | error }.
export function createOrder({ recipientName, address, paymentMethod, items }) {
    const access = store.checkLoginAccess();
    if (!access.ok) return { ok: false, error: 'Вы не вошли в систему.' };
    if (!items || items.length === 0) return { ok: false, error: 'Корзина пуста. Добавьте товары.' };
    const name = validateName(recipientName, 2);
    if (!name.ok) return { ok: false, error: 'Имя получателя: минимум 2 символа.' };
    const addr = String(address).trim();
    if (addr.length < 5) return { ok: false, error: 'Адрес доставки: минимум 5 символов.' };
    if (!PAYMENT_METHODS.includes(paymentMethod)) return { ok: false, error: 'Выберите способ оплаты: Debit или Credit.' };

    let total = 0;
    const snapshot = [];
    for (const item of items) {
        const product = findProductAny(item.productId);
        if (!product) return { ok: false, error: `Товар с ID ${item.productId} не найден в каталоге.` };
        if (product.isArchived) return { ok: false, error: `Товар «${product.name}» (ID ${product.id}) в архиве. Удалите позицию из корзины или восстановите товар.` };
        if (!Number.isInteger(item.quantity) || item.quantity <= 0) return { ok: false, error: 'Количество должно быть положительным целым числом.' };
        total += product.price * item.quantity;
        snapshot.push({ productId: product.id, name: product.name, price: product.price, quantity: item.quantity });
    }

    const orders = store.getOrders().slice();
    const maxId = orders.reduce((max, o) => Math.max(max, o.id), 0);
    const order = {
        id: maxId + 1,
        createdAt: new Date().toISOString(),
        userEmail: store.getProfile().email,
        items: snapshot,
        total,
        paymentMethod,
        status: ORDER_STATUS.CREATED
    };
    orders.push(order);
    const s = store.setOrders(orders);
    if (!s.ok) return s;
    const c = store.setCart([]); // очистка корзины после успешного оформления
    if (!c.ok) return c;
    return { ok: true, order };
}
