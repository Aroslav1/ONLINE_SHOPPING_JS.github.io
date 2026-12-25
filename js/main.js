let store, catalog, cart, account, orders, bank, admin, analytics, ui, parseId;

const REQUIRED = [
    'js/main.js', 'js/ui.js', 'js/constants.js', 'js/validators.js', 'js/storage.js', 'js/store.js',
    'js/catalog.js', 'js/cart.js', 'js/account.js', 'js/orders.js', 'js/bank.js', 'js/admin.js', 'js/analytics.js',
    'js/components/base.js', 'js/components/shop.js', 'js/components/bank-admin.js', 'js/components/shell.js',
    'js/pages/catalog.js', 'js/pages/cart.js', 'js/pages/account.js', 'js/pages/orders.js',
    'js/pages/bank.js', 'js/pages/admin.js', 'js/pages/analytics.js',
    'styles/main.css', 'catalog.json'
];

function fatal(err) {
    const main = document.getElementById('app-main');
    const header = document.getElementById('app-header');
    if (header && !header.childElementCount) {
        const h1 = document.createElement('h1');
        h1.textContent = 'Online Shopping v9.0';
        header.replaceChildren(h1);
    }
    const box = document.createElement('section');
    box.classList.add('boot-error');
    const h2 = document.createElement('h2');
    h2.textContent = 'Приложение не запустилось';
    const p = document.createElement('p');
    p.classList.add('error');
    p.textContent = String((err && err.message) || err);
    const hint = document.createElement('p');
    hint.textContent = 'Обычно причина: не создан один из файлов, опечатка в имени или регистре (Base.js ≠ base.js), либо проект открыт как file:// вместо Live Server. Проверьте список ниже и Console → Network.';
    const ul = document.createElement('ul');
    ul.classList.add('boot-files');
    REQUIRED.forEach(f => { const li = document.createElement('li'); li.textContent = f; ul.append(li); });
    box.append(h2, p, hint, ul);
    if (main) main.replaceChildren(box);
    else document.body.append(box);
}

async function loadModules() {
    const [s, ca, ct, ac, or, ba, ad, an, u, v] = await Promise.all([
        import('./store.js'), import('./catalog.js'), import('./cart.js'),
        import('./account.js'), import('./orders.js'), import('./bank.js'),
        import('./admin.js'), import('./analytics.js'), import('./ui.js'),
        import('./validators.js')
    ]);
    store = s; catalog = ca; cart = ct; account = ac; orders = or;
    bank = ba; admin = ad; analytics = an; ui = u; parseId = v.parseId;
}

function renderNav() {
    const profile = store.getProfile();
    ui.renderNavMeta((store.isLoggedIn() && profile) ? profile.name : 'Гость', cart.calcTotals().units);
    ui.setAdminNavVisible(store.isAdmin());
    ui.setAdminModeButton(store.isAdmin());
}

function renderCatalogSection() {
    const err = store.getErrors().catalog;
    const categories = catalog.getCategories();
    const s = store.getSession();
    if (s.currentCategory !== 'all' && !categories.includes(s.currentCategory)) store.setFilters({ currentCategory: 'all' });
    ui.renderCategoryButtons(categories, store.getSession().currentCategory);
    if (err || !store.getCatalog()) { ui.renderCatalog([], 0, err || 'Каталог не загружен.'); return; }
    const filtered = catalog.getFilteredCatalog();
    ui.renderCatalog(filtered, filtered.length, null);
}

function renderCartSection() {
    ui.renderCart(cart.getCart().map(item => ({ item, product: catalog.findProductAny(item.productId) })), cart.calcTotals());
}

function renderAccountSection() {
    const profile = store.getProfile();
    const loggedIn = store.isLoggedIn() && !!profile;
    ui.renderAccount({ loggedIn, profile, ordersCount: loggedIn ? orders.getUserOrders(profile.email).length : 0 });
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
    ui.renderHistory(orders.getUserOrders(store.getProfile().email).map(order => ({ order, status: bank.getOrderDisplayStatus(order), paid: bank.isOrderPaid(order) })), true);
}

function renderAdminProducts() {
    const err = store.getErrors().catalog;
    if (err || !store.getCatalog()) { ui.renderAdminProducts({ error: err || 'Каталог ещё не загружен.' }); return; }
    const c = catalog.getCounts();
    ui.renderAdminProducts({ error: null, active: c.active, archived: c.archived, nextProductId: c.nextProductId, products: store.getCatalog().products, categories: catalog.getCategories() });
}

function renderAdminCategories() {
    const err = store.getErrors().catalog;
    if (err || !store.getCatalog()) { ui.renderAdminCategories({ error: err || 'Каталог ещё не загружен.' }); return; }
    ui.renderAdminCategories({ error: null, categories: catalog.getCategories().map(name => ({ name, count: catalog.getCategoryProductCount(name) })) });
}

function renderAdminOrders() {
    const errs = store.getErrors();
    if (errs.orders) { ui.renderAdminOrders({ error: errs.orders, orders: [] }); return; }
    const f = ui.getAdminOrderFilters();
    ui.renderAdminOrders({
        error: null,
        warning: errs.bank ? errs.bank + ' Статусы оплаты могут быть неточны.' : null,
        orders: admin.getAdminOrders(f.payment, f.stage).map(order => ({ order, paid: bank.isOrderPaid(order), status: bank.getOrderDisplayStatus(order), stage: admin.getFulfillmentStatus(order.id), canEdit: !errs.orderAdmin }))
    });
}

function renderAdminAnalytics() { ui.renderAnalytics(analytics.computeAnalytics()); }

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

function goTo(sectionId, navId) { ui.switchSection(sectionId); ui.setNavActive(navId); }

function requireLoginRedirect() {
    ui.showMessage('Раздел доступен только после входа.');
    goTo('section-account', 'nav-account');
    renderAccountSection();
}

function openAdmin(sectionId, navId) {
    if (!store.checkAdminAccess().ok) { requireLoginRedirect(); return; }
    renderAll();
    goTo(sectionId, navId);
}

function loadEditForm(idRaw) {
    ui.hideError('product-edit-error');
    const access = store.checkAdminAccess();
    if (!access.ok) { ui.showFormError('product-edit-error', access.error); return; }
    const parsed = parseId(idRaw);
    if (!parsed.ok) { ui.showFormError('product-edit-error', parsed.error); return; }
    const p = catalog.findProductAny(parsed.value);
    if (!p) { ui.showFormError('product-edit-error', 'Товар с ID ' + parsed.value + ' не найден. Изменения не выполнены.'); return; }
    ui.fillEditForm(p);
}

function afterLogin() {
    const r = bank.ensureOnLogin();
    renderAll();
    if (r.ok && r.created) ui.showMessage('Учебные счета созданы: Debit 10 000 ₽, доступный кредит 30 000 ₽.');
    else if (!r.ok) ui.showMessage(r.error);
}

function bankOp(inputId, errorId, operation, successText) {
    ui.hideError(errorId);
    const el = document.getElementById(inputId);
    const r = operation(el ? el.value : '');
    if (!r.ok) { ui.showFormError(errorId, r.error); return; }
    if (el) el.value = '';
    renderAll();
    ui.showMessage(successText(r));
}

function inputValue(id) { const el = document.getElementById(id); return el ? el.value : ''; }

const actions = {
    onNav(sectionId, navId) {
        if (sectionId === 'section-history' || sectionId === 'section-bank') {
            if (!store.isLoggedIn()) { requireLoginRedirect(); return; }
            goTo(sectionId, navId);
            if (sectionId === 'section-history') renderHistorySection(); else renderBankSection();
            return;
        }
        if (sectionId.startsWith('section-admin')) { openAdmin(sectionId, navId); return; }
        goTo(sectionId, navId);
        if (sectionId === 'section-cart') renderCartSection();
        if (sectionId === 'section-account') renderAccountSection();
    },
    onSelectCategory(cat) { store.setFilters({ currentCategory: cat }); renderCatalogSection(); },
    onApplyFilters() {
        const search = inputValue('search-input').trim();
        const minRaw = inputValue('min-price').trim();
        const maxRaw = inputValue('max-price').trim();
        let min = null, max = null;
        if (minRaw !== '') { min = Number(minRaw); if (!Number.isFinite(min) || min < 0) { ui.showMessage('Минимальная цена должна быть неотрицательным числом.'); return; } }
        if (maxRaw !== '') { max = Number(maxRaw); if (!Number.isFinite(max) || max < 0) { ui.showMessage('Максимальная цена должна быть неотрицательным числом.'); return; } }
        if (min !== null && max !== null && min > max) { ui.showMessage('Минимальная цена не может быть больше максимальной.'); return; }
        store.setFilters({ currentSearch: search, currentMinPrice: min, currentMaxPrice: max });
        renderCatalogSection();
    },
    onResetFilters() {
        store.setFilters({ currentCategory: 'all', currentSearch: '', currentMinPrice: null, currentMaxPrice: null, currentSort: null });
        ['search-input', 'min-price', 'max-price'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        renderCatalogSection();
    },
    onSort(dir) { store.setFilters({ currentSort: dir }); renderCatalogSection(); },
    onShowDetail() {
        const parsed = parseId(inputValue('detail-id'));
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
    },
    onAddSelected() {
        const id = store.getSession().selectedProductId;
        if (id === null) { ui.showMessage('Сначала выберите товар (Подробнее).'); return; }
        actions.onAddProduct(id);
    },
    onAddProduct(id) {
        const r = cart.addToCart(id);
        if (!r.ok) { ui.showMessage(r.error); return; }
        renderCartSection(); renderNav();
        ui.showMessage('Товар добавлен в корзину.');
    },
    onCartPlus(id) { const r = cart.changeQuantity(id, +1); if (!r.ok) ui.showMessage(r.error); renderCartSection(); renderNav(); },
    onCartMinus(id) { const r = cart.changeQuantity(id, -1); if (!r.ok) ui.showMessage(r.error); renderCartSection(); renderNav(); },
    onCartRemove(id) { const r = cart.removeFromCart(id); if (!r.ok) ui.showMessage(r.error); renderCartSection(); renderNav(); },
    onClearCart() { cart.clearCart(); renderCartSection(); renderNav(); },
    onCheckoutOpen() {
        ui.hideError('checkout-error');
        if (cart.getCart().length === 0) { ui.showMessage('Добавьте товары в корзину.'); return; }
        if (!store.isLoggedIn()) { requireLoginRedirect(); return; }
        if (cart.getUnavailableItems().length > 0) { ui.showMessage('В корзине есть недоступные (архивные) товары. Удалите позиции или восстановите товары.'); return; }
        ui.renderCheckoutSummary(cart.getCart().map(item => ({ item, product: catalog.findProductAny(item.productId) })), cart.calcTotals().total);
        ui.resetCheckoutForm();
        ui.setCheckoutName(store.getProfile().name);
        ui.showCheckoutForm(true);
    },
    onBackToCart() { ui.showCheckoutForm(false); },
    onCheckoutSubmit() {
        ui.hideError('checkout-error');
        const r = orders.createOrder({ ...ui.getCheckoutInput(), items: cart.getCart() });
        if (!r.ok) { ui.showFormError('checkout-error', r.error); return; }
        ui.showCheckoutForm(false);
        ui.resetCheckoutForm();
        renderAll();
        ui.showMessage('Учебный заказ создан. Оплата не выполнялась. Заказ №' + r.order.id + ' на ' + r.order.total + ' ₽. Оплатите его ниже.');
        goTo('section-history', 'nav-history');
        renderHistorySection();
    },
    onRegister() {
        ui.hideError('register-error');
        const r = account.register(inputValue('reg-name'), inputValue('reg-email'));
        if (!r.ok) { ui.showFormError('register-error', r.error); return; }
        afterLogin();
        ui.showMessage('Регистрация успешна! Добро пожаловать, ' + r.name + '.');
        ui.resetForm('register-form');
    },
    onLogin() {
        ui.hideError('login-error');
        const r = account.login(inputValue('login-email'));
        if (!r.ok) { ui.showFormError('login-error', r.error); return; }
        afterLogin();
        ui.showMessage('Вход выполнен. Добро пожаловать, ' + r.name + '!');
        ui.resetForm('login-form');
    },
    onLogout() {
        account.logout();
        renderAll();
        const personal = ['section-bank', 'section-history', 'section-account', 'section-admin-products', 'section-admin-categories', 'section-admin-orders', 'section-admin-analytics'];
        if (personal.some(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); })) goTo('section-catalog', 'nav-catalog');
        ui.showMessage('Вы вышли из аккаунта.');
    },
    onToggleAdmin() {
        const r = account.toggleAdmin();
        if (!r.ok) { ui.showMessage(r.error); return; }
        renderAll();
        if (r.isAdmin) { ui.showMessage('Режим администратора включён (учебная имитация, не настоящая защита).'); openAdmin('section-admin-products', 'nav-admin-products'); }
        else { ui.showMessage('Режим администратора выключен.'); goTo('section-catalog', 'nav-catalog'); }
    },
    onAccountBank() { goTo('section-bank', 'nav-bank'); renderBankSection(); },
    onBankLogin() { goTo('section-account', 'nav-account'); renderAccountSection(); },
    onTopUp() { bankOp('topup-amount', 'topup-error', bank.topUp, r => 'Пополнение выполнено: +' + r.amount + ' ₽ на Debit.'); },
    onCreditToDebit() { bankOp('credit-to-debit-amount', 'credit-to-debit-error', bank.creditToDebit, r => 'Перевод выполнен: +' + r.amount + ' ₽ на Debit; долг +' + (r.amount + r.tx.interest) + ' ₽ (проценты ' + r.tx.interest + ' ₽).'); },
    onDebitToCredit() { bankOp('debit-to-credit-amount', 'debit-to-credit-error', bank.debitToCredit, r => 'Погашение выполнено: задолженность уменьшена на ' + r.amount + ' ₽.'); },
    onPayOrder(id) {
        ui.hideError('pay-error-' + id);
        const r = bank.payOrder(id);
        if (!r.ok) { ui.showFormError('pay-error-' + id, r.error); return; }
        renderAll();
        ui.showMessage('Учебная оплата выполнена. Заказ №' + r.order.id + ' • ' + r.amount + ' ₽ (' + r.order.paymentMethod + ').');
    },
    onCreateProduct() {
        ui.hideError('product-create-error');
        const input = ui.getProductFormInput('create');
        const r = admin.createProduct(input.name, input.category, input.price);
        if (!r.ok) { ui.showFormError('product-create-error', r.error); return; }
        ui.resetForm('product-create-form');
        renderAll();
        ui.showMessage('Товар добавлен: ID ' + r.id + ' «' + r.name + '», ' + r.price + ' ₽.');
    },
    onEditLoad(id) { loadEditForm(id); },
    onEditSubmit() {
        ui.hideError('product-edit-error');
        const parsed = parseId(ui.getEditId());
        if (!parsed.ok) { ui.showFormError('product-edit-error', parsed.error); return; }
        const input = ui.getProductFormInput('edit');
        const r = admin.editProduct(parsed.value, input.name, input.category, input.price);
        if (!r.ok) { ui.showFormError('product-edit-error', r.error); return; }
        renderAll();
        ui.showMessage('Товар ID ' + r.id + ' обновлён.' + (r.inCart ? ' Цена в корзине пересчитана: ' + r.price + ' ₽. Суммы старых заказов не изменились.' : ' Суммы старых заказов не изменились.'));
    },
    onArchive(id, archive) {
        const r = admin.setArchived(id, archive);
        if (!r.ok) { ui.showFormError('admin-products-error', r.error); return; }
        renderAll();
        ui.showMessage(archive
            ? 'Товар ID ' + id + ' архивирован и скрыт из каталога покупателя.' + (r.inCart ? ' Позиция в корзине помечена недоступной.' : '')
            : 'Товар ID ' + id + ' восстановлен и снова доступен для покупки.');
    },
    onDeleteProduct(id) {
        const p = catalog.findProductAny(id);
        const inCart = store.getCart().some(i => i.productId === id);
        const inOrders = store.getOrders().some(o => o.items.some(i => i.productId === id));
        if (p && !inCart && !inOrders && !ui.confirmDelete(id, p.name)) return;
        const r = admin.deleteProduct(id);
        if (!r.ok) { ui.showFormError('admin-products-error', r.error); return; }
        renderAll();
        ui.showMessage('Товар ID ' + id + ' удалён окончательно. ID повторно не используется.');
    },
    onAddCategory() {
        ui.hideError('category-add-error');
        const r = admin.addCategory(ui.getCategoryAddInput());
        if (!r.ok) { ui.showFormError('category-add-error', r.error); return; }
        ui.resetForm('category-add-form');
        renderAll();
        ui.showMessage('Категория «' + r.name + '» добавлена. Категорий: ' + r.count + '.');
    },
    onRenameCategory() {
        ui.hideError('category-rename-error');
        const { oldName, newName } = ui.getCategoryRenameInput();
        const r = admin.renameCategory(oldName, newName);
        if (!r.ok) { ui.showFormError('category-rename-error', r.error); return; }
        ui.resetForm('category-rename-form');
        renderAll();
        ui.showMessage('Категория переименована: «' + r.oldName + '» → «' + r.newName + '». Товары обновлены, старые заказы не изменены.');
    },
    onDeleteCategory(name) {
        const r = admin.deleteCategory(name);
        if (!r.ok) { ui.showFormError('admin-categories-error', r.error); return; }
        renderAll();
        ui.showMessage('Категория «' + r.name + '» удалена. Категорий: ' + r.count + '.');
    },
    onOrderFilters() { renderAdminOrders(); },
    onStageApply(id) {
        ui.hideError('stage-error-' + id);
        const r = admin.applyStage(id, ui.getStageSelect(id));
        if (!r.ok) { ui.showFormError('stage-error-' + id, r.error); return; }
        renderAll();
        ui.showMessage('Заказ №' + id + ': стадия ' + r.from + ' → ' + r.to + '. Банковские операции и суммы не изменены.');
    }
};

async function boot() {
    try {
        await loadModules();
    } catch (err) {
        fatal(err);
        return;
    }
    try {
        store.loadAll();
        ui.init(actions);
        if (store.getCatalog() === null && !store.getErrors().catalog) {
            const base = await catalog.fetchBaseProducts();
            store.ensureInitialCatalog(base.ok ? base.base : null);
            if (!base.ok) ui.showMessage(base.error);
        }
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
    } catch (err) {
        fatal(err);
    }
}

boot();
