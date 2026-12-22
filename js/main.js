// ТЗ №7: точка входа. Запуск, обработчики (addEventListener один раз), вызов логики,
// получение данных и передача их в ui. Не содержит расчётов магазина.

import * as store from './store.js';
import * as catalog from './catalog.js';
import * as cart from './cart.js';
import * as account from './account.js';
import * as orders from './orders.js';
import * as bank from './bank.js';
import * as admin from './admin.js';
import * as analytics from './analytics.js';
import * as ui from './ui.js';
import { parseId } from './validators.js';

// ----- Сборка данных и отрисовка -----
function renderNav() {
    const profile = store.getProfile();
    const name = (store.isLoggedIn() && profile) ? profile.name : 'Гость';
    ui.renderNavMeta(name, cart.calcTotals().units);
    ui.setAdminNavVisible(store.isAdmin());
    ui.setAdminModeButton(store.isAdmin());
}

function renderCatalogSection() {
    const err = store.getErrors().catalog;
    const categories = catalog.getCategories();
    const s = store.getSession();
    // если выбранного фильтра больше нет — переключаем на «Все товары»
    if (s.currentCategory !== 'all' && !categories.includes(s.currentCategory)) {
        store.setFilters({ currentCategory: 'all' });
    }
    ui.renderCategoryButtons(categories, store.getSession().currentCategory);
    if (err || !store.getCatalog()) {
        ui.renderCatalog([], 0, err || 'Каталог не загружен.');
        return;
    }
    const filtered = catalog.getFilteredCatalog();
    ui.renderCatalog(filtered, filtered.length, null);
}

function renderCartSection() {
    const items = cart.getCart().map(item => ({ item, product: catalog.findProductAny(item.productId) }));
    ui.renderCart(items, cart.calcTotals());
}

function renderAccountSection() {
    const profile = store.getProfile();
    const loggedIn = store.isLoggedIn() && !!profile;
    const ordersCount = loggedIn ? orders.getUserOrders(profile.email).length : 0;
    ui.renderAccount({ loggedIn, profile, ordersCount });
}

function renderBankSection() {
    const loggedIn = store.isLoggedIn() && !!store.getProfile();
    const b = bank.getBank();
    let error = null;
    if (loggedIn) {
        const err = bank.getBankError();
        if (err) error = err;
        else if (!b) error = 'Учебные счета не инициализированы. Выйдите и войдите снова.';
        else if (b.userEmail !== store.getProfile().email) error = 'Счета принадлежат другому профилю (' + b.userEmail + '). Операции недоступны.';
    }
    ui.renderBank({ loggedIn, error, bank: b, available: bank.getAvailableCredit(), transactions: b ? b.transactions : [] });
}

function renderHistorySection() {
    const loggedIn = store.isLoggedIn() && !!store.getProfile();
    if (!loggedIn) { ui.renderHistory([], false); return; }
    const list = orders.getUserOrders(store.getProfile().email).map(order => ({
        order,
        status: bank.getOrderDisplayStatus(order),
        paid: bank.isOrderPaid(order)
    }));
    ui.renderHistory(list, true);
}

function renderAdminProducts() {
    const err = store.getErrors().catalog;
    if (err || !store.getCatalog()) {
        ui.renderAdminProducts({ error: err || 'Каталог ещё не загружен.' });
        return;
    }
    const counts = catalog.getCounts();
    ui.renderAdminProducts({
        error: null,
        active: counts.active,
        archived: counts.archived,
        nextProductId: counts.nextProductId,
        products: store.getCatalog().products,
        categories: catalog.getCategories()
    });
}

function renderAdminCategories() {
    const err = store.getErrors().catalog;
    if (err || !store.getCatalog()) { ui.renderAdminCategories({ error: err || 'Каталог ещё не загружен.' }); return; }
    ui.renderAdminCategories({
        error: null,
        categories: catalog.getCategories().map(name => ({ name, count: catalog.getCategoryProductCount(name) }))
    });
}

function renderAdminOrders() {
    const errs = store.getErrors();
    if (errs.orders) { ui.renderAdminOrders({ error: errs.orders, orders: [] }); return; }
    const filters = ui.getAdminOrderFilters();
    const list = admin.getAdminOrders(filters.payment, filters.stage).map(order => ({
        order,
        paid: bank.isOrderPaid(order),
        status: bank.getOrderDisplayStatus(order),
        stage: admin.getFulfillmentStatus(order.id),
        canEdit: !errs.orderAdmin
    }));
    ui.renderAdminOrders({
        error: null,
        warning: errs.bank ? errs.bank + ' Статусы оплаты могут быть неточны.' : null,
        orders: list
    });
}

function renderAdminAnalytics() {
    ui.renderAnalytics(analytics.computeAnalytics());
}

function renderAll() {
    renderNav();
    renderCatalogSection();
    renderCartSection();
    renderAccountSection();
    renderBankSection();
    renderHistorySection();
    renderAdminProducts();
    renderAdminCategories();
    renderAdminOrders();
    renderAdminAnalytics();
}

// ----- Навигация -----
function goTo(sectionId, navId) {
    ui.switchSection(sectionId);
    ui.setNavActive(navId);
}

function requireLoginRedirect() {
    ui.showMessage('Раздел доступен только после входа.');
    goTo('section-account', 'nav-account');
    renderAccountSection();
}

function openAdmin(sectionId, navId) {
    const access = store.checkAdminAccess();
    if (!access.ok) { requireLoginRedirect(); return; }
    renderAll();
    goTo(sectionId, navId);
}

// ----- Обработчики (подключаются один раз) -----
function wireEvents() {
    // Навигация
    document.getElementById('nav-catalog').addEventListener('click', () => goTo('section-catalog', 'nav-catalog'));
    document.getElementById('nav-cart').addEventListener('click', () => { goTo('section-cart', 'nav-cart'); renderCartSection(); });
    document.getElementById('nav-account').addEventListener('click', () => { goTo('section-account', 'nav-account'); renderAccountSection(); });
    document.getElementById('nav-history').addEventListener('click', () => {
        if (!store.isLoggedIn()) { requireLoginRedirect(); return; }
        goTo('section-history', 'nav-history'); renderHistorySection();
    });
    document.getElementById('nav-bank').addEventListener('click', () => {
        if (!store.isLoggedIn()) { requireLoginRedirect(); return; }
        goTo('section-bank', 'nav-bank'); renderBankSection();
    });
    document.getElementById('nav-admin-products').addEventListener('click', () => openAdmin('section-admin-products', 'nav-admin-products'));
    document.getElementById('nav-admin-categories').addEventListener('click', () => openAdmin('section-admin-categories', 'nav-admin-categories'));
    document.getElementById('nav-admin-orders').addEventListener('click', () => openAdmin('section-admin-orders', 'nav-admin-orders'));
    document.getElementById('nav-admin-analytics').addEventListener('click', () => openAdmin('section-admin-analytics', 'nav-admin-analytics'));

    // Каталог: фильтры, поиск, сортировка
    document.getElementById('category-buttons').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-category]');
        if (!btn) return;
        store.setFilters({ currentCategory: btn.dataset.category });
        renderCatalogSection();
    });
    document.getElementById('apply-btn').addEventListener('click', () => {
        const search = document.getElementById('search-input').value.trim();
        const minRaw = document.getElementById('min-price').value.trim();
        const maxRaw = document.getElementById('max-price').value.trim();
        let min = null, max = null;
        if (minRaw !== '') { min = Number(minRaw); if (!Number.isFinite(min) || min < 0) { ui.showMessage('Минимальная цена должна быть неотрицательным числом.'); return; } }
        if (maxRaw !== '') { max = Number(maxRaw); if (!Number.isFinite(max) || max < 0) { ui.showMessage('Максимальная цена должна быть неотрицательным числом.'); return; } }
        if (min !== null && max !== null && min > max) { ui.showMessage('Минимальная цена не может быть больше максимальной.'); return; }
        store.setFilters({ currentSearch: search, currentMinPrice: min, currentMaxPrice: max });
        renderCatalogSection();
    });
    document.getElementById('reset-btn').addEventListener('click', () => {
        store.setFilters({ currentCategory: 'all', currentSearch: '', currentMinPrice: null, currentMaxPrice: null, currentSort: null });
        document.getElementById('search-input').value = '';
        document.getElementById('min-price').value = '';
        document.getElementById('max-price').value = '';
        renderCatalogSection();
    });
    document.getElementById('sort-asc').addEventListener('click', () => { store.setFilters({ currentSort: 'asc' }); renderCatalogSection(); });
    document.getElementById('sort-desc').addEventListener('click', () => { store.setFilters({ currentSort: 'desc' }); renderCatalogSection(); });

    // Подробнее / добавить в корзину
    document.getElementById('show-detail-btn').addEventListener('click', () => {
        const parsed = parseId(document.getElementById('detail-id').value);
        if (!parsed.ok) { ui.showMessage(parsed.error); return; }
        const product = catalog.getActiveProducts().find(p => p.id === parsed.value);
        if (!product) {
            const any = catalog.findProductAny(parsed.value);
            store.setSelectedProduct(null);
            ui.renderDetail(null, any && any.isArchived ? 'Товар находится в архиве и недоступен для покупки.' : 'Товар с таким ID не найден. Выбор сброшен.');
            return;
        }
        store.setSelectedProduct(product.id);
        ui.renderDetail(product, null);
    });
    document.getElementById('add-to-cart-btn').addEventListener('click', () => {
        const id = store.getSession().selectedProductId;
        if (id === null) { ui.showMessage('Сначала выберите товар (Подробнее).'); return; }
        const r = cart.addToCart(id);
        if (!r.ok) { ui.showMessage(r.error); return; }
        renderCartSection(); renderNav();
        ui.showMessage('Товар добавлен в корзину.');
    });

    // Корзина: делегирование
    document.getElementById('cart-list').addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const id = Number(btn.dataset.id);
        const action = btn.dataset.action;
        let r;
        if (action === 'plus') r = cart.changeQuantity(id, +1);
        else if (action === 'minus') r = cart.changeQuantity(id, -1);
        else if (action === 'remove') r = cart.removeFromCart(id);
        if (r && !r.ok) ui.showMessage(r.error);
        renderCartSection(); renderNav();
    });
    document.getElementById('clear-cart-btn').addEventListener('click', () => { cart.clearCart(); renderCartSection(); renderNav(); });

    // Checkout
    document.getElementById('checkout-btn').addEventListener('click', () => {
        ui.hideError('checkout-error');
        if (cart.getCart().length === 0) { ui.showMessage('Добавьте товары в корзину.'); return; }
        if (!store.isLoggedIn()) { requireLoginRedirect(); return; }
        if (cart.getUnavailableItems().length > 0) { ui.showMessage('В корзине есть недоступные (архивные) товары. Удалите позиции или восстановите товары.'); return; }
        const items = cart.getCart().map(item => ({ item, product: catalog.findProductAny(item.productId) }));
        ui.renderCheckoutSummary(items, cart.calcTotals().total);
        ui.resetCheckoutForm();
        ui.setCheckoutName(store.getProfile().name);
        ui.showCheckoutForm(true);
    });
    document.getElementById('back-to-cart-btn').addEventListener('click', () => ui.showCheckoutForm(false));
    document.getElementById('checkout-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('checkout-error');
        const input = ui.getCheckoutInput();
        const r = orders.createOrder({ ...input, items: cart.getCart() });
        if (!r.ok) { ui.showFormError('checkout-error', r.error); return; }
        ui.showCheckoutForm(false);
        ui.resetCheckoutForm();
        renderAll();
        ui.showMessage(`Учебный заказ создан. Оплата не выполнялась. Заказ №${r.order.id} на ${r.order.total} ₽. Оплатите его ниже.`);
        goTo('section-history', 'nav-history');
        renderHistorySection();
    });

    // Регистрация / вход / выход / админ-режим
    document.getElementById('register-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('register-error');
        const r = account.register(document.getElementById('reg-name').value, document.getElementById('reg-email').value);
        if (!r.ok) { ui.showFormError('register-error', r.error); return; }
        afterLogin();
        ui.showMessage('Регистрация успешна! Добро пожаловать, ' + r.name + '.');
        e.target.reset();
    });
    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('login-error');
        const r = account.login(document.getElementById('login-email').value);
        if (!r.ok) { ui.showFormError('login-error', r.error); return; }
        afterLogin();
        ui.showMessage('Вход выполнен. Добро пожаловать, ' + r.name + '!');
        e.target.reset();
    });
    document.getElementById('logout-btn').addEventListener('click', () => {
        account.logout();
        renderAll();
        // закрываем личные/админ разделы, корзина и история сохраняются
        const personal = ['section-bank', 'section-history', 'section-account', 'section-admin-products', 'section-admin-categories', 'section-admin-orders', 'section-admin-analytics'];
        if (personal.some(id => !document.getElementById(id).classList.contains('hidden'))) {
            goTo('section-catalog', 'nav-catalog');
        }
        ui.showMessage('Вы вышли из аккаунта.');
    });
    document.getElementById('admin-mode-btn').addEventListener('click', () => {
        const r = account.toggleAdmin();
        if (!r.ok) { ui.showMessage(r.error); return; }
        renderAll();
        if (r.isAdmin) { ui.showMessage('Режим администратора включён (учебная имитация, не настоящая защита).'); openAdmin('section-admin-products', 'nav-admin-products'); }
        else { ui.showMessage('Режим администратора выключен.'); goTo('section-catalog', 'nav-catalog'); }
    });
    document.getElementById('account-bank-btn').addEventListener('click', () => { goTo('section-bank', 'nav-bank'); renderBankSection(); });
    document.getElementById('bank-login-btn').addEventListener('click', () => { goTo('section-account', 'nav-account'); renderAccountSection(); });

    // Банк: формы
    wireBankForm('topup-form', 'topup-amount', 'topup-error', bank.topUp, (r) => `Пополнение выполнено: +${r.amount} ₽ на Debit.`);
    wireBankForm('credit-to-debit-form', 'credit-to-debit-amount', 'credit-to-debit-error', bank.creditToDebit, (r) => `Перевод выполнен: +${r.amount} ₽ на Debit; долг +${r.amount + r.tx.interest} ₽ (проценты ${r.tx.interest} ₽).`);
    wireBankForm('debit-to-credit-form', 'debit-to-credit-amount', 'debit-to-credit-error', bank.debitToCredit, (r) => `Погашение выполнено: задолженность уменьшена на ${r.amount} ₽.`);

    // История: оплата (делегирование)
    document.getElementById('history-list').addEventListener('click', (e) => {
        const btn = e.target.closest('.pay-order-btn');
        if (!btn) return;
        const id = Number(btn.dataset.orderId);
        ui.hideError('pay-error-' + id);
        const r = bank.payOrder(id);
        if (!r.ok) { ui.showFormError('pay-error-' + id, r.error); return; }
        renderAll();
        ui.showMessage(`Учебная оплата выполнена. Заказ №${r.order.id} • ${r.amount} ₽ (${r.order.paymentMethod}).`);
    });

    // Админ: товары
    document.getElementById('product-create-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('product-create-error');
        const input = ui.getProductFormInput('create');
        const r = admin.createProduct(input.name, input.category, input.price);
        if (!r.ok) { ui.showFormError('product-create-error', r.error); return; }
        e.target.reset();
        renderAll();
        ui.showMessage(`Товар добавлен: ID ${r.id} «${r.name}», ${r.price} ₽.`);
    });
    document.getElementById('edit-load-btn').addEventListener('click', () => loadEditForm(ui.getEditId()));
    document.getElementById('product-edit-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('product-edit-error');
        const parsed = parseId(ui.getEditId());
        if (!parsed.ok) { ui.showFormError('product-edit-error', parsed.error); return; }
        const input = ui.getProductFormInput('edit');
        const r = admin.editProduct(parsed.value, input.name, input.category, input.price);
        if (!r.ok) { ui.showFormError('product-edit-error', r.error); return; }
        renderAll();
        ui.showMessage(`Товар ID ${r.id} обновлён.` + (r.inCart ? ` Цена в корзине пересчитана: ${r.price} ₽. Суммы старых заказов не изменились.` : ' Суммы старых заказов не изменились.'));
    });
    document.getElementById('admin-products-tbody').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = Number(btn.dataset.id);
        const action = btn.dataset.action;
        if (action === 'edit') { loadEditForm(id); return; }
        if (action === 'archive' || action === 'restore') {
            const r = admin.setArchived(id, action === 'archive');
            if (!r.ok) { ui.showFormError('admin-products-error', r.error); return; }
            renderAll();
            ui.showMessage(r.archive
                ? `Товар ID ${id} архивирован и скрыт из каталога покупателя.` + (r.inCart ? ' Позиция в корзине помечена недоступной.' : '')
                : `Товар ID ${id} восстановлен и снова доступен для покупки.`);
            return;
        }
        if (action === 'delete') {
            const p = catalog.findProductAny(id);
            // проверку ссылок делает catalog.deleteProduct; confirm — только если удаление в принципе возможно
            const inCart = store.getCart().some(i => i.productId === id);
            const inOrders = store.getOrders().some(o => o.items.some(i => i.productId === id));
            if (p && !inCart && !inOrders && !ui.confirmDelete(id, p.name)) return;
            const r = admin.deleteProduct(id);
            if (!r.ok) { ui.showFormError('admin-products-error', r.error); return; }
            renderAll();
            ui.showMessage(`Товар ID ${id} удалён окончательно. ID повторно не используется.`);
        }
    });

    // Админ: категории
    document.getElementById('category-add-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('category-add-error');
        const r = admin.addCategory(ui.getCategoryAddInput());
        if (!r.ok) { ui.showFormError('category-add-error', r.error); return; }
        e.target.reset();
        renderAll();
        ui.showMessage(`Категория «${r.name}» добавлена. Категорий: ${r.count}.`);
    });
    document.getElementById('category-rename-form').addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError('category-rename-error');
        const { oldName, newName } = ui.getCategoryRenameInput();
        const r = admin.renameCategory(oldName, newName);
        if (!r.ok) { ui.showFormError('category-rename-error', r.error); return; }
        e.target.reset();
        renderAll();
        ui.showMessage(`Категория переименована: «${r.oldName}» → «${r.newName}». Товары обновлены, старые заказы не изменены.`);
    });
    document.getElementById('admin-categories-list').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-category-delete]');
        if (!btn) return;
        const r = admin.deleteCategory(btn.dataset.categoryDelete);
        if (!r.ok) { ui.showFormError('admin-categories-error', r.error); return; }
        renderAll();
        ui.showMessage(`Категория «${r.name}» удалена. Категорий: ${r.count}.`);
    });

    // Админ: заказы (фильтры + стадии)
    document.getElementById('admin-orders-payment-filter').addEventListener('change', renderAdminOrders);
    document.getElementById('admin-orders-stage-filter').addEventListener('change', renderAdminOrders);
    document.getElementById('admin-orders-list').addEventListener('click', (e) => {
        const btn = e.target.closest('.stage-apply-btn');
        if (!btn) return;
        const id = Number(btn.dataset.orderId);
        ui.hideError('stage-error-' + id);
        const target = ui.getStageSelect(id);
        const r = admin.applyStage(id, target);
        if (!r.ok) { ui.showFormError('stage-error-' + id, r.error); return; }
        renderAll();
        ui.showMessage(`Заказ №${id}: стадия ${r.from} → ${r.to}. Банковские операции и суммы не изменены.`);
    });
}

function wireBankForm(formId, inputId, errorId, operation, successText) {
    document.getElementById(formId).addEventListener('submit', (e) => {
        e.preventDefault();
        ui.hideError(errorId);
        const r = operation(document.getElementById(inputId).value);
        if (!r.ok) { ui.showFormError(errorId, r.error); return; }
        document.getElementById(inputId).value = '';
        renderAll();
        ui.showMessage(successText(r));
    });
}

function loadEditForm(idRaw) {
    ui.hideError('product-edit-error');
    const access = store.checkAdminAccess();
    if (!access.ok) { ui.showFormError('product-edit-error', access.error); return; }
    const parsed = parseId(idRaw);
    if (!parsed.ok) { ui.showFormError('product-edit-error', parsed.error); return; }
    const p = catalog.findProductAny(parsed.value);
    if (!p) { ui.showFormError('product-edit-error', `Товар с ID ${parsed.value} не найден. Изменения не выполнены.`); return; }
    ui.fillEditForm(p);
}

// После входа: инициализация банка один раз + перерисовка
function afterLogin() {
    const r = bank.ensureOnLogin();
    renderAll();
    if (r.ok && r.created) ui.showMessage('Учебные счета созданы: Debit 10 000 ₽, доступный кредит 30 000 ₽.');
    else if (!r.ok) ui.showMessage(r.error);
}

// ----- Запуск: восстановить данные → обработчики один раз → отрисовка -----
function init() {
    store.loadAll();
    store.ensureInitialCatalog();
    wireEvents();
    renderAll();
    goTo('section-catalog', 'nav-catalog');
    account.initGoogle(
        (isNewUser) => {
            afterLogin();
            const name = store.getProfile().name;
            ui.showMessage(isNewUser ? 'Регистрация через Google выполнена! Добро пожаловать, ' + name + '.' : 'Вход через Google выполнен. Добро пожаловать, ' + name + '!');
        },
        (err) => ui.showFormError('google-auth-error', err)
    );
}

init();
