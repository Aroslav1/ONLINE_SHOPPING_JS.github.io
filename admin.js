// ТЗ №7: допуск к административным изменениям и стадии обработки заказа.
// Импортирует store, catalog (товары/категории), orders (заказы), bank (факт оплаты), constants.

import * as store from './store.js';
import * as catalog from './catalog.js';
import { findOrder } from './orders.js';
import { isOrderPaid } from './bank.js';
import { FULFILLMENT_STAGES, FULFILLMENT_FLOW } from './constants.js';

// Допуск к изменениям товаров/категорий проверяется внутри catalog через store.checkAdminAccess.
// Здесь — стадии обработки и чтение списка заказов для админки.

export function getFulfillmentStatus(orderId) {
    const rec = store.getOrderAdmin().find(r => r.orderId === orderId);
    return rec ? rec.fulfillmentStatus : 'NEW';
}

export function getAdminOrders(paymentFilter, stageFilter) {
    let list = store.getOrders().slice().sort((a, b) => b.id - a.id);
    if (paymentFilter === 'paid') list = list.filter(o => isOrderPaid(o));
    if (paymentFilter === 'unpaid') list = list.filter(o => !isOrderPaid(o));
    if (stageFilter !== 'all') list = list.filter(o => getFulfillmentStatus(o.id) === stageFilter);
    return list;
}

export function applyStage(orderId, target) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    const errs = store.getErrors();
    if (errs.orderAdmin) return { ok: false, error: errs.orderAdmin };
    if (errs.orders) return { ok: false, error: errs.orders };
    const order = findOrder(orderId);
    if (!order) return { ok: false, error: 'Заказ не найден.' };
    if (!FULFILLMENT_STAGES.includes(target)) return { ok: false, error: 'Неизвестная стадия.' };
    const current = getFulfillmentStatus(orderId);
    if (target === current) return { ok: false, error: `Заказ уже в стадии ${current}.` };
    const allowedNext = FULFILLMENT_FLOW[current];
    if (allowedNext === null) return { ok: false, error: 'Заказ завершён (COMPLETED). Дальнейшие и обратные переходы запрещены.' };
    if (target !== allowedNext) {
        return { ok: false, error: `Переход ${current} → ${target} запрещён. Разрешён только ${current} → ${allowedNext}. Обратные переходы и пропуск стадий запрещены.` };
    }
    // PROCESSING — только после оплаты; оплату вручную не назначаем
    if (target === 'PROCESSING' && !isOrderPaid(order)) {
        return { ok: false, error: 'Заказ не оплачен (DEMO_CREATED). Стадия PROCESSING доступна только после оплаты.' };
    }
    const next = store.getOrderAdmin().map(r => ({ ...r }));
    const rec = next.find(r => r.orderId === orderId);
    if (rec) rec.fulfillmentStatus = target;
    else next.push({ orderId, fulfillmentStatus: target });
    const c = store.commitOrderAdmin(next);
    if (!c.ok) return c;
    return { ok: true, orderId, from: current, to: target };
}

// Проброс операций каталога (допуск проверяется в catalog)
export const createProduct = catalog.createProduct;
export const editProduct = catalog.editProduct;
export const setArchived = catalog.setArchived;
export const deleteProduct = catalog.deleteProduct;
export const addCategory = catalog.addCategory;
export const renameCategory = catalog.renameCategory;
export const deleteCategory = catalog.deleteCategory;
