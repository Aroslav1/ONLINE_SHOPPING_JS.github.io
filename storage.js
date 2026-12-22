// ТЗ №7: единственное место непосредственных обращений к localStorage и JSON.
// Без DOM и расчётов магазина. Импортирует только константы ключей.

import { STORAGE_KEYS } from './constants.js';

// Чтение отличает отсутствующий ключ от повреждённых данных.
// Возвращает { status: 'ok'|'missing'|'error', value?, error? }
export function readKey(key) {
    let raw;
    try {
        raw = localStorage.getItem(key);
    } catch (e) {
        return { status: 'error', error: 'Нет доступа к localStorage: ' + e.message };
    }
    if (raw === null) return { status: 'missing' };
    try {
        return { status: 'ok', value: JSON.parse(raw) };
    } catch (e) {
        return { status: 'error', error: 'Данные ' + key + ' повреждены (' + e.message + ').' };
    }
}

// Запись одной строкой. Возвращает { ok, error? }
export function writeKey(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return { ok: true };
    } catch (e) {
        return { ok: false, error: 'Ошибка сохранения ' + key + ': ' + e.message };
    }
}

export { STORAGE_KEYS };
