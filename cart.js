// ТЗ №7: корзина, количество, предварительная сумма по текущему каталогу.
// Импортирует store, catalog (поиск товара), validators.

import * as store from './store.js';
import { findProductAny } from './catalog.js';

export function getCart() { return store.getCart(); }

export function calcTotals() {
    let positions = 0, units = 0, total = 0;
    store.getCart().forEach(item => {
        const p = findProductAny(item.productId);
        if (!p) return;
        positions += 1;
        units += item.quantity;
        total += p.price * item.quantity;
    });
    return { positions, units, total };
}

export function getUnavailableItems() {
    return store.getCart().filter(i => {
        const p = findProductAny(i.productId);
        return !p || p.isArchived;
    });
}

export function addToCart(productId) {
    const product = findProductAny(productId);
    if (!product) return { ok: false, error: 'Товар не найден, добавление невозможно.' };
    if (product.isArchived) return { ok: false, error: 'Товар в архиве и недоступен для новой покупки.' };
    const cart = store.getCart().map(i => ({ ...i }));
    const existing = cart.find(i => i.productId === productId);
    if (existing) existing.quantity += 1;
    else cart.push({ productId, quantity: 1 });
    const s = store.setCart(cart);
    if (!s.ok) return s;
    return { ok: true };
}

export function changeQuantity(productId, delta) {
    const cart = store.getCart().map(i => ({ ...i }));
    const item = cart.find(i => i.productId === productId);
    if (!item) return { ok: false, error: 'Позиция отсутствует в корзине.' };
    const product = findProductAny(productId);
    if (delta > 0 && (!product || product.isArchived)) {
        return { ok: false, error: 'Товар недоступен (архив). Увеличение количества запрещено.' };
    }
    item.quantity += delta;
    if (item.quantity <= 0) return removeFromCart(productId);
    const s = store.setCart(cart);
    if (!s.ok) return s;
    return { ok: true };
}

export function removeFromCart(productId) {
    const cart = store.getCart().filter(i => i.productId !== productId);
    const s = store.setCart(cart);
    if (!s.ok) return s;
    return { ok: true };
}

export function clearCart() {
    const s = store.setCart([]);
    if (!s.ok) return s;
    return { ok: true };
}
