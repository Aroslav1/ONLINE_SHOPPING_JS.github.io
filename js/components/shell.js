import { Button } from './base.js';

export const NAV_ITEMS = [
    { id: 'nav-catalog', section: 'section-catalog', label: 'Каталог' },
    { id: 'nav-cart', section: 'section-cart', label: 'Корзина' },
    { id: 'nav-account', section: 'section-account', label: 'Личный кабинет' },
    { id: 'nav-bank', section: 'section-bank', label: 'Банк' },
    { id: 'nav-history', section: 'section-history', label: 'История заказов' },
    { id: 'nav-admin-products', section: 'section-admin-products', label: 'Админ • Товары', admin: true },
    { id: 'nav-admin-categories', section: 'section-admin-categories', label: 'Админ • Категории', admin: true },
    { id: 'nav-admin-orders', section: 'section-admin-orders', label: 'Админ • Заказы', admin: true },
    { id: 'nav-admin-analytics', section: 'section-admin-analytics', label: 'Админ • Аналитика', admin: true }
];

export function Navigation(onNav) {
    const nav = document.createElement('nav');
    nav.classList.add('main-nav');
    NAV_ITEMS.forEach(item => {
        const b = Button({ text: item.label, variant: item.admin ? 'admin' : 'nav', onClick: () => onNav(item.section, item.id) });
        b.id = item.id;
        if (item.admin) b.classList.add('hidden');
        nav.append(b);
    });
    return nav;
}

export function Header(onNav) {
    const header = document.createElement('div');
    const h1 = document.createElement('h1');
    h1.textContent = 'Online Shopping v9.0';
    const meta = document.createElement('div');
    meta.classList.add('nav-meta');
    const u = document.createElement('span');
    u.textContent = 'Пользователь: ';
    const un = document.createElement('strong');
    un.id = 'nav-user';
    un.textContent = 'Гость';
    u.append(un);
    const c = document.createElement('span');
    c.textContent = 'Корзина: ';
    const cb = document.createElement('strong');
    cb.id = 'cart-badge';
    cb.textContent = '0';
    c.append(cb, ' шт.');
    meta.append(u, c);
    header.append(h1, Navigation(onNav), meta);
    return header;
}

export function Footer() {
    const f = document.createElement('div');
    const p = document.createElement('p');
    p.textContent = 'Online Shopping — учебный проект. Все суммы и операции являются имитацией.';
    f.append(p);
    return f;
}
