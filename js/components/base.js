import { formatPrice } from '../validators.js';

export function Button({ text, variant = 'primary', type = 'button', disabled = false, onClick = null, className = '' }) {
    const b = document.createElement('button');
    b.type = type;
    b.textContent = text;
    if (variant === 'nav') b.classList.add('nav-btn');
    if (variant === 'admin') b.classList.add('nav-btn', 'admin-nav');
    if (variant === 'success') b.classList.add('pay-order-btn');
    if (variant === 'secondary') b.classList.add('btn-secondary');
    if (variant === 'danger') b.classList.add('btn-danger');
    if (className) className.split(' ').forEach(c => b.classList.add(c));
    b.disabled = disabled;
    if (onClick) b.addEventListener('click', () => onClick());
    return b;
}

export function StatusBadge({ text, kind }) {
    const s = document.createElement('span');
    s.textContent = text;
    if (kind === 'paid') s.classList.add('order-status', 'paid');
    else if (kind === 'unpaid') s.classList.add('order-status', 'unpaid');
    else if (kind === 'stage') s.classList.add('stage-badge');
    else if (kind === 'payment') s.classList.add('order-payment');
    else if (kind === 'archive') s.classList.add('cart-unavailable');
    return s;
}

export function Notification({ id, type = 'error', text = '' }) {
    const n = document.createElement('div');
    if (id) n.id = id;
    n.classList.add(type === 'toast' ? 'message' : 'error', 'hidden');
    n.textContent = text;
    return n;
}

export function setNotification(id, text) {
    const n = document.getElementById(id);
    if (!n) return;
    n.textContent = text;
    n.classList.remove('hidden');
}

export function clearNotification(id) {
    const n = document.getElementById(id);
    if (n) n.classList.add('hidden');
}

export function EmptyState({ id, text }) {
    const p = document.createElement('p');
    if (id) p.id = id;
    p.classList.add('hidden');
    p.textContent = text;
    return p;
}

export function setEmpty(id, visible, text) {
    const p = document.getElementById(id);
    if (!p) return;
    if (text !== undefined) p.textContent = text;
    p.classList.toggle('hidden', !visible);
}

export function FormField({ id, label, type = 'text', value = '', placeholder = '', inputmode = null, className = '' }) {
    const wrap = document.createElement('div');
    wrap.classList.add('form-group');
    const lab = document.createElement('label');
    lab.textContent = label ? label + ' ' : '';
    const input = document.createElement('input');
    input.type = type;
    input.id = id;
    input.value = value;
    if (placeholder) input.placeholder = placeholder;
    if (inputmode) input.inputMode = inputmode;
    if (className) input.classList.add(className);
    lab.append(input);
    wrap.append(lab);
    return wrap;
}

export function SelectField({ id, label = null, options = [], value = null }) {
    const sel = document.createElement('select');
    sel.id = id;
    fillSelect(sel, options, value);
    if (!label) return sel;
    const wrap = document.createElement('div');
    wrap.classList.add('form-group');
    const lab = document.createElement('label');
    lab.textContent = label + ' ';
    lab.append(sel);
    wrap.append(lab);
    return wrap;
}

export function fillSelect(sel, options, value = null) {
    if (!sel) return;
    const prev = value !== null ? value : sel.value;
    sel.replaceChildren(...options.map(o => {
        const opt = document.createElement('option');
        opt.value = o.value !== undefined ? o.value : o;
        opt.textContent = o.label !== undefined ? o.label : o;
        return opt;
    }));
    if (prev && options.some(o => (o.value !== undefined ? o.value : o) === prev)) sel.value = prev;
}

export function val(id, fallback = '') {
    const el = document.getElementById(id);
    return el ? el.value : fallback;
}

export function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

export function money(n) { return formatPrice(n) + ' ₽'; }
