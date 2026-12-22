// ТЗ №7: счета, переводы, проценты, погашение, оплата, определение факта оплаты.
// Импортирует store, orders (чтение заказа), validators, constants.
// Определение оплаты — в одном месте (isOrderPaid), доступно analytics и main/ui.

import * as store from './store.js';
import { findOrder } from './orders.js';
import { parseAmount } from './validators.js';
import {
    TX_TYPES, PAYMENT_METHODS, ORDER_STATUS,
    BANK_START_DEBIT, BANK_CREDIT_LIMIT, CREDIT_INTEREST_RATE
} from './constants.js';

// ----- Чтение -----
export function getBank() { return store.getBank(); }
export function getBankError() { return store.getErrors().bank; }

export function getAvailableCredit() {
    const b = store.getBank();
    return b ? b.creditLimit - b.creditDebt : 0;
}

export function calcCreditInterest(amount) {
    return Math.round(amount * CREDIT_INTEREST_RATE);
}

// Единый источник факта оплаты
export function isOrderPaid(order) {
    const bank = store.getBank();
    return Boolean(bank) && bank.userEmail === order.userEmail &&
        bank.transactions.some(t =>
            (t.type === TX_TYPES.PAYMENT_DEBIT || t.type === TX_TYPES.PAYMENT_CREDIT) &&
            t.orderId === order.id);
}

export function getOrderDisplayStatus(order) {
    return isOrderPaid(order) ? ORDER_STATUS.PAID : ORDER_STATUS.CREATED;
}

export function getPaidOrderIds() {
    const bank = store.getBank();
    const set = new Set();
    if (bank) {
        bank.transactions.forEach(t => {
            if (t.type === TX_TYPES.PAYMENT_DEBIT || t.type === TX_TYPES.PAYMENT_CREDIT) set.add(t.orderId);
        });
    }
    return set;
}

// ----- Доступ -----
function checkBankAccess() {
    const login = store.checkLoginAccess();
    if (!login.ok) return { ok: false, error: 'Банковские операции доступны только после учебного входа.' };
    const err = store.getErrors().bank;
    if (err) return { ok: false, error: err };
    const bank = store.getBank();
    if (!bank) return { ok: false, error: 'Учебные счета не инициализированы. Выйдите и войдите снова.' };
    if (bank.userEmail !== store.getProfile().email) {
        return { ok: false, error: 'Счета принадлежат другому профилю (' + bank.userEmail + '). Операции недоступны.' };
    }
    return { ok: true };
}

// Инициализация один раз при первом входе (вызывает main после входа)
export function ensureOnLogin() {
    if (!store.isLoggedIn() || !store.getProfile()) return { ok: true, created: false };
    if (store.getErrors().bank) return { ok: false, error: store.getErrors().bank };
    if (store.getBank() === null) {
        const initial = {
            userEmail: store.getProfile().email,
            debitBalance: BANK_START_DEBIT,
            creditLimit: BANK_CREDIT_LIMIT,
            creditDebt: 0,
            transactions: []
        };
        const c = store.commitBank(initial);
        if (!c.ok) return c;
        return { ok: true, created: true };
    }
    return { ok: true, created: false };
}

// ----- Чистая функция расчёта нового состояния -----
function buildNextBankState(type, amount, orderId = null) {
    const bank = store.getBank();
    const debit = bank.debitBalance;
    const debt = bank.creditDebt;
    const limit = bank.creditLimit;
    let newDebit = debit, newDebt = debt, interest = 0;

    switch (type) {
        case TX_TYPES.TOP_UP:
            newDebit = debit + amount;
            break;
        case TX_TYPES.CREDIT_TO_DEBIT:
        case TX_TYPES.PAYMENT_CREDIT: {
            interest = calcCreditInterest(amount);
            const growth = amount + interest;
            if (growth > limit - debt) {
                return { ok: false, error: `Недостаточно доступного кредита: с процентами нужно ${growth} ₽ (проценты ${interest} ₽), доступно ${limit - debt} ₽.` };
            }
            newDebt = debt + growth;
            if (type === TX_TYPES.CREDIT_TO_DEBIT) newDebit = debit + amount;
            break;
        }
        case TX_TYPES.DEBIT_TO_CREDIT:
            if (debt === 0) return { ok: false, error: 'Задолженности нет — погашение недоступно.' };
            if (amount > debit) return { ok: false, error: 'Недостаточно средств на Debit для погашения.' };
            if (amount > debt) return { ok: false, error: `Сумма превышает текущую задолженность (${debt} ₽).` };
            newDebit = debit - amount;
            newDebt = debt - amount;
            break;
        case TX_TYPES.PAYMENT_DEBIT:
            if (amount > debit) return { ok: false, error: `Недостаточно средств на Debit: нужно ${amount} ₽, доступно ${debit} ₽.` };
            newDebit = debit - amount;
            break;
        default:
            return { ok: false, error: 'Неизвестный тип операции.' };
    }

    if (!Number.isSafeInteger(newDebit) || newDebit < 0) return { ok: false, error: 'Операция отклонена: итоговый баланс Debit выходит за допустимые границы.' };
    if (!Number.isSafeInteger(newDebt) || newDebt < 0 || newDebt > limit) return { ok: false, error: 'Операция отклонена: задолженность выходит за допустимые границы (0…30 000 ₽).' };

    const tx = {
        id: bank.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
        createdAt: new Date().toISOString(),
        type, amount, interest, orderId,
        debitAfter: newDebit,
        debtAfter: newDebt
    };
    const next = {
        userEmail: bank.userEmail,
        debitBalance: newDebit,
        creditLimit: limit,
        creditDebt: newDebt,
        transactions: bank.transactions.concat(tx)
    };
    return { ok: true, state: next, tx };
}

// ----- Ручные операции -----
function manualOperation(type, rawAmount) {
    const access = checkBankAccess();
    if (!access.ok) return access;
    const parsed = parseAmount(rawAmount);
    if (!parsed.ok) return parsed;
    const result = buildNextBankState(type, parsed.value, null);
    if (!result.ok) return result;
    const c = store.commitBank(result.state);
    if (!c.ok) return c;
    return { ok: true, amount: parsed.value, tx: result.tx };
}

export function topUp(rawAmount) { return manualOperation(TX_TYPES.TOP_UP, rawAmount); }
export function creditToDebit(rawAmount) { return manualOperation(TX_TYPES.CREDIT_TO_DEBIT, rawAmount); }
export function debitToCredit(rawAmount) { return manualOperation(TX_TYPES.DEBIT_TO_CREDIT, rawAmount); }

// ----- Оплата заказа -----
export function payOrder(orderId) {
    const access = checkBankAccess();
    if (!access.ok) return access;
    const order = findOrder(orderId);
    if (!order) return { ok: false, error: 'Заказ не найден.' };
    if (order.userEmail !== store.getProfile().email) return { ok: false, error: 'Заказ принадлежит другому профилю.' };
    if (isOrderPaid(order)) return { ok: false, error: 'Заказ уже оплачен. Повторная оплата запрещена.' };
    if (!PAYMENT_METHODS.includes(order.paymentMethod)) return { ok: false, error: 'Недопустимый способ оплаты заказа.' };
    const amount = order.total; // сумма из сохранённого заказа, не из текста на экране
    if (!Number.isSafeInteger(amount) || amount <= 0) return { ok: false, error: 'Некорректная сумма заказа.' };
    const type = order.paymentMethod === 'Debit' ? TX_TYPES.PAYMENT_DEBIT : TX_TYPES.PAYMENT_CREDIT;
    const result = buildNextBankState(type, amount, order.id);
    if (!result.ok) return result;
    const c = store.commitBank(result.state);
    if (!c.ok) return c;
    return { ok: true, order, amount };
}
