// ТЗ №7: общие проверки. Получают значения, возвращают результат.
// Не читают HTML и не записывают данные. Не импортируют разделы магазина.

export function parseAmount(raw) {
    const trimmed = String(raw).trim();
    if (trimmed === '') return { ok: false, error: 'Введите сумму.' };
    const value = Number(trimmed);
    if (Number.isNaN(value)) return { ok: false, error: 'Сумма должна быть числом, например 500 или 2500.' };
    if (!Number.isSafeInteger(value)) return { ok: false, error: 'Допускаются только целые числа в безопасном диапазоне: без дробей, Infinity и переполнения.' };
    if (value <= 0) return { ok: false, error: 'Сумма должна быть положительной (больше нуля).' };
    return { ok: true, value };
}

export function parseId(raw) {
    const v = Number(String(raw).trim());
    if (!Number.isSafeInteger(v) || v <= 0) return { ok: false, error: 'ID должен быть положительным целым числом.' };
    return { ok: true, value: v };
}

export function parseQuantity(raw) {
    const v = Number(String(raw).trim());
    if (!Number.isSafeInteger(v) || v <= 0) return { ok: false, error: 'Количество должно быть положительным целым числом.' };
    return { ok: true, value: v };
}

export function validateName(raw, minLen = 2) {
    const name = String(raw).trim();
    if (name.length < minLen) return { ok: false, error: `Минимум ${minLen} символа после trim().` };
    return { ok: true, value: name };
}

export function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Форматирование денег для вывода (чистая функция)
export function formatPrice(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatMoney2(n) {
    const rounded = Math.round(n * 100) / 100;
    if (Number.isInteger(rounded)) return formatPrice(rounded);
    return rounded.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
