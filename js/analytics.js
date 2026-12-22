// ТЗ №7: итоги по снимкам оплаченных заказов. Проценты/пополнения/переводы не продажи.
// Импортирует store, orders, bank (факт оплаты), catalog (счётчики товаров).

import * as store from './store.js';
import { getOrders } from './orders.js';
import { getPaidOrderIds } from './bank.js';
import { getCounts } from './catalog.js';

export function computeAnalytics() {
    const errs = store.getErrors();
    // При ошибках чтения не показываем вымышленные нули как успешный расчёт
    if (errs.catalog) return { ok: false, error: errs.catalog };
    if (errs.orders) return { ok: false, error: errs.orders };
    if (errs.bank) return { ok: false, error: errs.bank };
    if (!store.getCatalog()) return { ok: false, error: 'Каталог не загружен.' };

    const paidIds = getPaidOrderIds(); // один заказ учитывается один раз (Set)
    const orders = getOrders();
    let paidCount = 0, revenue = 0, units = 0;
    const soldByProductId = new Map();
    const nameByProductId = new Map();

    orders.forEach(o => {
        if (!paidIds.has(o.id)) return; // операции без заказа не считаются
        paidCount += 1;
        revenue += o.total; // сохранённый total, не текущие цены каталога
        o.items.forEach(i => {
            units += i.quantity;
            soldByProductId.set(i.productId, (soldByProductId.get(i.productId) || 0) + i.quantity);
            if (!nameByProductId.has(i.productId)) nameByProductId.set(i.productId, i.name); // имя из снимка
        });
    });

    const top = Array.from(soldByProductId.entries())
        .map(([id, qty]) => ({ id, qty, name: nameByProductId.get(id) }))
        .sort((a, b) => b.qty - a.qty || a.id - b.id) // qty убыв., при равенстве id возр.
        .slice(0, 5);

    const counts = getCounts();
    return {
        ok: true,
        active: counts.active,
        archived: counts.archived,
        totalOrders: orders.length,
        paidCount,
        unpaidCount: orders.length - paidCount,
        revenue,
        avg: paidCount > 0 ? revenue / paidCount : 0,
        units,
        top
    };
}
