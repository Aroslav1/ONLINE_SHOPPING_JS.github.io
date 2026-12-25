import { Header, Footer } from './components/shell.js';
import { Notification, setNotification, clearNotification } from './components/base.js';
import * as catalogPage from './pages/catalog.js';
import * as cartPage from './pages/cart.js';
import * as accountPage from './pages/account.js';
import * as ordersPage from './pages/orders.js';
import * as bankPage from './pages/bank.js';
import * as adminPage from './pages/admin.js';
import * as analyticsPage from './pages/analytics.js';

let actions = null;
let messageTimer = null;

const sec = id => document.getElementById(id);

export function init(a) {
    actions = a;
    document.getElementById('app-header').replaceChildren(Header(actions.onNav));
    document.getElementById('app-footer').replaceChildren(Footer());
    document.getElementById('app-messages').replaceChildren(Notification({ id: 'message', type: 'toast' }));
    catalogPage.mount(sec('section-catalog'), actions);
    cartPage.mount(sec('section-cart'), actions);
    accountPage.mount(sec('section-account'), actions);
    ordersPage.mount(sec('section-history'), actions);
    bankPage.mount(sec('section-bank'), actions);
    adminPage.mountProducts(sec('section-admin-products'), actions);
    adminPage.mountCategories(sec('section-admin-categories'), actions);
    adminPage.mountOrders(sec('section-admin-orders'), actions);
    analyticsPage.mount(sec('section-admin-analytics'));
}

export function switchSection(sectionId) {
    document.querySelectorAll('#app-main > section').forEach(s => s.classList.add('hidden'));
    document.querySelectorAll('.main-nav .nav-btn').forEach(b => b.classList.remove('active'));
    const s = sec(sectionId);
    if (s) s.classList.remove('hidden');
}

export function setNavActive(navId) { const b = sec(navId); if (b) b.classList.add('active'); }

export function renderNavMeta(name, units) {
    const u = sec('nav-user'); const c = sec('cart-badge');
    if (u) u.textContent = name;
    if (c) c.textContent = units;
}

export function setAdminNavVisible(v) { document.querySelectorAll('.admin-nav').forEach(b => b.classList.toggle('hidden', !v)); }
export function setAdminModeButton(isAdmin) { const b = sec('admin-mode-btn'); if (b) b.textContent = isAdmin ? 'Выключить админ-режим' : 'Режим администратора'; }

export function showMessage(text) {
    const el = sec('message');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => el.classList.add('hidden'), 3000);
}
export function showFormError(id, text) { setNotification(id, text); }
export function hideError(id) { clearNotification(id); }

export function renderCategoryButtons(categories, current) { catalogPage.updateCategories(sec('section-catalog'), actions, categories, current); }
export function renderCatalog(products, count, error) { catalogPage.updateCatalog(sec('section-catalog'), actions, products, count, error); }
export function renderDetail(product, error) { catalogPage.updateDetail(product, error); }
export function hideDetail() { catalogPage.hideDetail(); }

export function renderCart(items, totals) { cartPage.updateCart(sec('section-cart'), actions, items, totals); }
export function renderCheckoutSummary(items, total) { cartPage.updateCheckoutSummary(items, total); }
export function showCheckoutForm(show) { cartPage.showCheckoutForm(show); }
export function setCheckoutName(name) { cartPage.setCheckoutName(name); }
export function resetCheckoutForm() { cartPage.resetCheckoutForm(); }
export function getCheckoutInput() { return cartPage.getCheckoutInput(); }

export function renderAccount(vm) { accountPage.updateAccount(sec('section-account'), actions, vm); }
export function renderHistory(list, loggedIn) { ordersPage.updateHistory(sec('section-history'), actions, list, loggedIn); }
export function renderBank(vm) { bankPage.updateBank(sec('section-bank'), actions, vm); }

export function renderAdminProducts(vm) { adminPage.updateProducts(sec('section-admin-products'), actions, vm); }
export function fillEditForm(p) { adminPage.fillEditForm(p); }
export function getProductFormInput(prefix) { return adminPage.getProductFormInput(prefix); }
export function getEditId() { return adminPage.getEditId(); }
export function resetForm(id) { adminPage.resetForm(id); }
export function renderAdminCategories(vm) { adminPage.updateCategories(sec('section-admin-categories'), actions, vm); }
export function getCategoryAddInput() { return adminPage.getCategoryAddInput(); }
export function getCategoryRenameInput() { return adminPage.getCategoryRenameInput(); }
export function renderAdminOrders(vm) { adminPage.updateOrders(sec('section-admin-orders'), actions, vm); }
export function getAdminOrderFilters() { return adminPage.getAdminOrderFilters(); }
export function getStageSelect(id) { return adminPage.getStageSelect(id); }
export function renderAnalytics(result) { analyticsPage.updateAnalytics(sec('section-admin-analytics'), result); }

export function confirmDelete(id, name) { return confirm('Удалить товар ID ' + id + ' «' + name + '» окончательно? Действие необратимо.'); }
