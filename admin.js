/* ============================================================
   ТЗ №5 — ADMIN PANEL & ANALYTICS (учебная имитация)
   Разделение: проверки / расчёты / хранение / вывод.
   Общие данные из script.js: catalogState (os_catalog),
   orders (os_orders), bank (os_bank). Копии балансов не создаём.
   ============================================================ */

// Фиксированные стадии обработки (аналог Java Enums)
const FULFILLMENT_STAGES = Object.freeze(['NEW', 'PROCESSING', 'SHIPPED', 'COMPLETED']);
const FULFILLMENT_FLOW = Object.freeze({
    NEW: 'PROCESSING',
    PROCESSING: 'SHIPPED',
    SHIPPED: 'COMPLETED',
    COMPLETED: null
});
const FULFILLMENT_LABELS = Object.freeze({
    NEW: 'новый',
    PROCESSING: 'в обработке',
    SHIPPED: 'отправлен',
    COMPLETED: 'завершён'
});

let orderAdmin = [];            // массив {orderId, fulfillmentStatus}
let orderAdminLoadError = null; // повреждённые стадии не перезаписываем

// --- DOM админ-разделов ---
const adminModeBtn = document.getElementById('admin-mode-btn');
const navAdminProducts = document.getElementById('nav-admin-products');
const navAdminCategories = document.getElementById('nav-admin-categories');
const navAdminOrders = document.getElementById('nav-admin-orders');
const navAdminAnalytics = document.getElementById('nav-admin-analytics');
const sectionAdminProducts = document.getElementById('section-admin-products');
const sectionAdminCategories = document.getElementById('section-admin-categories');
const sectionAdminOrders = document.getElementById('section-admin-orders');
const sectionAdminAnalytics = document.getElementById('section-admin-analytics');
const adminNavButtons = [navAdminProducts, navAdminCategories, navAdminOrders, navAdminAnalytics];
const adminSections = [sectionAdminProducts, sectionAdminCategories, sectionAdminOrders, sectionAdminAnalytics];

/* ---------- Учебный доступ: проверка и в обработчиках тоже ---------- */

function checkAdminAccess() {
    if (!isLoggedIn || !profile) {
        return { ok: false, error: 'Админ-панель доступна только после учебного входа.' };
    }
    if (!isAdmin) {
        return { ok: false, error: 'Включите режим администратора в личном кабинете.' };
    }
    return { ok: true };
}

// Вызывается и из script.js при выходе (isAdmin уже false)
function onAdminModeChanged() {
    adminModeBtn.textContent = isAdmin ? 'Выключить админ-режим' : 'Режим администратора';
    adminNavButtons.forEach(b => b.classList.toggle('hidden', !isAdmin));
    if (!isAdmin && adminSections.some(s => !s.classList.contains('hidden'))) {
        switchSection(sectionCatalog);
        navCatalog.classList.add('active');
    }
    renderAdminAll();
}

adminModeBtn.addEventListener('click', () => {
    if (!isLoggedIn || !profile) {
        showMessage('Админ-режим доступен только после учебного входа.');
        return;
    }
    isAdmin = !isAdmin; // временный флаг: выход/перезагрузка сбрасывают
    onAdminModeChanged();
    if (isAdmin) {
        showMessage('Режим администратора включён (учебная имитация, не настоящая защита).');
        openAdminSection(sectionAdminProducts, navAdminProducts);
    } else {
        showMessage('Режим администратора выключен.');
    }
});

function openAdminSection(section, navBtn) {
    const access = checkAdminAccess();
    if (!access.ok) {
        showMessage(access.error);
        switchSection(sectionAccount);
        navAccount.classList.add('active');
        renderAccount();
        return;
    }
    renderAdminAll();
    switchSection(section);
    navBtn.classList.add('active');
}

navAdminProducts.addEventListener('click', () => openAdminSection(sectionAdminProducts, navAdminProducts));
navAdminCategories.addEventListener('click', () => openAdminSection(sectionAdminCategories, navAdminCategories));
navAdminOrders.addEventListener('click', () => openAdminSection(sectionAdminOrders, navAdminOrders));
navAdminAnalytics.addEventListener('click', () => openAdminSection(sectionAdminAnalytics, navAdminAnalytics));

/* ---------- Общее: копия каталога для изменений (текущий не мутируем) ---------- */

function buildNextCatalog(mutator) {
    const next = {
        products: catalogState.products.map(p => ({ ...p })),
        categories: catalogState.categories.slice(),
        nextProductId: catalogState.nextProductId
    };
    const err = mutator(next);
    if (err) return { ok: false, error: err };
    return { ok: true, state: next };
}

function checkCatalogReady(errEl) {
    const access = checkAdminAccess();
    if (!access.ok) { showFormError(errEl, access.error); return false; }
    if (catalogLoadError || !catalogState) {
        showFormError(errEl, catalogLoadError || 'Каталог не загружен.');
        return false;
    }
    return true;
}

/* ---------- Товары: таблица, создание, редактирование ---------- */

function fillCategorySelect(selectEl) {
    const prev = selectEl.value;
    selectEl.innerHTML = '';
    (catalogState ? catalogState.categories : []).forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        selectEl.appendChild(opt);
    });
    if (prev && catalogState && catalogState.categories.includes(prev)) selectEl.value = prev;
}

function renderCategorySelects() {
    fillCategorySelect(document.getElementById('create-category'));
    fillCategorySelect(document.getElementById('edit-category'));
    fillCategorySelect(document.getElementById('rename-old-category'));
}

function renderAdminProducts() {
    const errEl = document.getElementById('admin-products-error');
    const tbody = document.getElementById('admin-products-tbody');
    errEl.classList.add('hidden');
    tbody.innerHTML = '';
    if (catalogLoadError || !catalogState) {
        showFormError(errEl, catalogLoadError || 'Каталог ещё не загружен.');
        document.getElementById('admin-active-count').textContent = '—';
        document.getElementById('admin-archived-count').textContent = '—';
        document.getElementById('admin-next-id').textContent = '—';
        return;
    }
    const activeCount = catalogState.products.filter(p => !p.isArchived).length;
    document.getElementById('admin-active-count').textContent = activeCount;
    document.getElementById('admin-archived-count').textContent = catalogState.products.length - activeCount;
    document.getElementById('admin-next-id').textContent = catalogState.nextProductId;
    catalogState.products.forEach(p => {
        const tr = document.createElement('tr');
        if (p.isArchived) tr.classList.add('row-archived');
        tr.innerHTML = `
            <td>${p.id}</td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>${formatPrice(p.price)} ₽</td>
            <td>${p.isArchived ? 'АРХИВ' : 'активен'}</td>
            <td>
                <button data-action="edit" data-id="${p.id}">Изменить</button>
                <button data-action="${p.isArchived ? 'restore' : 'archive'}" data-id="${p.id}">${p.isArchived ? 'Восстановить' : 'Архив'}</button>
                <button data-action="delete" data-id="${p.id}">Удалить</button>
            </td>`;
        tbody.appendChild(tr);
    });
    renderCategorySelects();
}

// Проверка полей товара: название ≥2, существующая категория, цена — через общий parseAmount
function validateProductForm(nameRaw, category, priceRaw) {
    const name = String(nameRaw).trim();
    if (name.length < 2) return { ok: false, error: 'Название: минимум 2 символа после trim().' };
    if (!catalogState.categories.includes(category)) return { ok: false, error: 'Выберите существующую категорию.' };
    const price = parseAmount(priceRaw);
    if (!price.ok) return { ok: false, error: 'Цена: ' + price.error };
    return { ok: true, name: name, category: category, price: price.value };
}

document.getElementById('product-create-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('product-create-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const v = validateProductForm(
        document.getElementById('create-name').value,
        document.getElementById('create-category').value,
        document.getElementById('create-price').value
    );
    if (!v.ok) { showFormError(errEl, v.error); return; }
    const newId = catalogState.nextProductId; // ID вручную не вводится
    const result = buildNextCatalog(next => {
        next.products.push({ id: next.nextProductId, name: v.name, category: v.category, price: v.price, isArchived: false });
        next.nextProductId += 1;
        return null;
    });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (!commitCatalogState(result.state)) {
        showFormError(errEl, 'Не удалось сохранить каталог. Изменения отменены.');
        return;
    }
    e.target.reset();
    renderCategorySelects();
    showMessage(`Товар добавлен: ID ${newId} «${v.name}», ${formatPrice(v.price)} ₽.`);
});

function loadProductIntoEditForm(idRaw) {
    const errEl = document.getElementById('product-edit-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const id = Number(String(idRaw).trim());
    if (!Number.isSafeInteger(id) || id <= 0) {
        showFormError(errEl, 'Введите корректный ID товара.');
        return;
    }
    const p = findProductAny(id);
    if (!p) {
        showFormError(errEl, `Товар с ID ${id} не найден. Изменения не выполнены.`);
        return;
    }
    document.getElementById('edit-id').value = p.id;
    document.getElementById('edit-name').value = p.name;
    document.getElementById('edit-category').value = p.category;
    document.getElementById('edit-price').value = p.price;
}

document.getElementById('edit-load-btn').addEventListener('click', () => {
    loadProductIntoEditForm(document.getElementById('edit-id').value);
});

document.getElementById('product-edit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('product-edit-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const id = Number(String(document.getElementById('edit-id').value).trim());
    if (!Number.isSafeInteger(id) || id <= 0) {
        showFormError(errEl, 'Введите корректный ID товара.');
        return;
    }
    const v = validateProductForm(
        document.getElementById('edit-name').value,
        document.getElementById('edit-category').value,
        document.getElementById('edit-price').value
    );
    if (!v.ok) { showFormError(errEl, v.error); return; }
    const result = buildNextCatalog(next => {
        const p = next.products.find(p => p.id === id);
        if (!p) return `Товар с ID ${id} не найден. Изменения не выполнены.`;
        p.name = v.name;       // ID сохраняется
        p.category = v.category;
        p.price = v.price;
        return null;
    });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (!commitCatalogState(result.state)) {
        showFormError(errEl, 'Не удалось сохранить каталог. Изменения отменены.');
        return;
    }
    // Корзина пересчитана по новому каталогу; старые заказы не тронуты
    const inCart = cart.some(i => i.productId === id);
    showMessage(`Товар ID ${id} обновлён.` + (inCart
        ? ` Цена в корзине пересчитана: ${formatPrice(v.price)} ₽. Суммы старых заказов не изменились.`
        : ' Суммы старых заказов не изменились.'));
});

/* ---------- Товары: архив / восстановление / удаление ---------- */

function setProductArchived(id, archive) {
    const errEl = document.getElementById('admin-products-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const result = buildNextCatalog(next => {
        const p = next.products.find(p => p.id === id);
        if (!p) return `Товар с ID ${id} не найден.`;
        p.isArchived = archive;
        return null;
    });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (!commitCatalogState(result.state)) return;
    const inCart = cart.some(i => i.productId === id);
    showMessage(archive
        ? `Товар ID ${id} архивирован и скрыт из каталога покупателя.` + (inCart ? ' Позиция в корзине помечена недоступной.' : '')
        : `Товар ID ${id} восстановлен и снова доступен для покупки.`);
}

function deleteProductForever(id) {
    const errEl = document.getElementById('admin-products-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const p = findProductAny(id);
    if (!p) { showFormError(errEl, `Товар с ID ${id} не найден.`); return; }
    const inCart = cart.some(i => i.productId === id);
    const inOrders = orders.some(o => o.items.some(i => i.productId === id));
    if (inCart || inOrders) {
        const where = inCart && inOrders ? 'корзине и заказах' : (inOrders ? 'заказах' : 'корзине');
        showFormError(errEl, `Товар ID ${id} упоминается в ${where} (включая неоплаченные заказы). Удаление запрещено — используйте архив.`);
        return;
    }
    // Подтверждение: отмена ничего не меняет
    if (!confirm(`Удалить товар ID ${id} «${p.name}» окончательно? Действие необратимо.`)) return;
    const result = buildNextCatalog(next => {
        next.products = next.products.filter(p => p.id !== id);
        // nextProductId НЕ уменьшается: удалённый ID больше не используется
        return null;
    });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (commitCatalogState(result.state)) {
        showMessage(`Товар ID ${id} удалён окончательно. ID повторно не используется.`);
    }
}

document.getElementById('admin-products-tbody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;
    if (action === 'edit') { loadProductIntoEditForm(id); return; }
    if (action === 'archive') { setProductArchived(id, true); return; }
    if (action === 'restore') { setProductArchived(id, false); return; }
    if (action === 'delete') { deleteProductForever(id); }
});

/* ---------- Категории ---------- */

function renderAdminCategories() {
    const errEl = document.getElementById('admin-categories-error');
    const listEl = document.getElementById('admin-categories-list');
    errEl.classList.add('hidden');
    listEl.innerHTML = '';
    if (catalogLoadError || !catalogState) {
        showFormError(errEl, catalogLoadError || 'Каталог ещё не загружен.');
        return;
    }
    catalogState.categories.forEach(c => {
        const count = catalogState.products.filter(p => p.category === c).length; // включая архивные
        const div = document.createElement('div');
        div.className = 'category-row';
        div.innerHTML = `
            <span><strong>${c}</strong> — товаров: ${count}</span>
            <button data-category-delete="${c}">Удалить</button>`;
        listEl.appendChild(div);
    });
    renderCategorySelects();
}

function validateCategoryName(raw) {
    const name = String(raw).trim();
    if (name.length < 2) return { ok: false, error: 'Название категории: минимум 2 символа после trim().' };
    return { ok: true, name: name };
}

function isDuplicateCategory(name, exclude = null) {
    return catalogState.categories.some(c =>
        c !== exclude && c.toLowerCase() === name.toLowerCase());
}

document.getElementById('category-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('category-add-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const v = validateCategoryName(document.getElementById('category-add-name').value);
    if (!v.ok) { showFormError(errEl, v.error); return; }
    if (isDuplicateCategory(v.name)) {
        showFormError(errEl, `Категория «${v.name}» уже существует (дубли без учёта регистра запрещены).`);
        return;
    }
    const result = buildNextCatalog(next => { next.categories.push(v.name); return null; });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (!commitCatalogState(result.state)) { showFormError(errEl, 'Не удалось сохранить. Изменения отменены.'); return; }
    e.target.reset();
    showMessage(`Категория «${v.name}» добавлена. Категорий: ${catalogState.categories.length}.`);
});

document.getElementById('category-rename-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('category-rename-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const oldName = document.getElementById('rename-old-category').value;
    const v = validateCategoryName(document.getElementById('rename-new-name').value);
    if (!v.ok) { showFormError(errEl, v.error); return; }
    if (!catalogState.categories.includes(oldName)) { showFormError(errEl, 'Исходная категория не найдена.'); return; }
    if (isDuplicateCategory(v.name, oldName)) {
        showFormError(errEl, `Категория «${v.name}» уже существует.`);
        return;
    }
    // Одна запись os_catalog: категории + все связанные товары (включая архивные)
    const result = buildNextCatalog(next => {
        next.categories = next.categories.map(c => c === oldName ? v.name : c);
        next.products.forEach(p => { if (p.category === oldName) p.category = v.name; });
        return null;
    });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (!commitCatalogState(result.state)) { showFormError(errEl, 'Не удалось сохранить. Изменения отменены.'); return; }
    e.target.reset();
    renderCategorySelects();
    showMessage(`Категория переименована: «${oldName}» → «${v.name}». Товары обновлены, старые заказы не изменены.`);
});

document.getElementById('admin-categories-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-category-delete]');
    if (!btn) return;
    const name = btn.dataset.categoryDelete;
    const errEl = document.getElementById('admin-categories-error');
    errEl.classList.add('hidden');
    if (!checkCatalogReady(errEl)) return;
    const used = catalogState.products.some(p => p.category === name); // включая архивные
    if (used) {
        showFormError(errEl, `Категория «${name}» содержит товары (включая архивные). Удаление запрещено.`);
        return;
    }
    const result = buildNextCatalog(next => {
        next.categories = next.categories.filter(c => c !== name);
        return null;
    });
    if (!result.ok) { showFormError(errEl, result.error); return; }
    if (!commitCatalogState(result.state)) return;
    showMessage(`Категория «${name}» удалена. Категорий: ${catalogState.categories.length}.`);
});

/* ---------- Стадии обработки: os_order_admin ---------- */

function getOrderAdminError(arr) {
    if (!Array.isArray(arr)) return 'ожидался массив';
    const seen = new Set();
    for (const r of arr) {
        if (!r || typeof r !== 'object') return 'запись стадии повреждена';
        if (!Number.isSafeInteger(r.orderId) || r.orderId <= 0 || seen.has(r.orderId)) return 'некорректный orderId стадии';
        seen.add(r.orderId);
        if (!FULFILLMENT_STAGES.includes(r.fulfillmentStatus)) return 'неизвестная стадия';
    }
    return null;
}

function loadOrderAdmin() {
    orderAdmin = [];
    orderAdminLoadError = null;
    let raw = null;
    try {
        raw = localStorage.getItem(STORAGE_KEYS.orderAdmin);
    } catch (e) {
        orderAdminLoadError = 'Нет доступа к localStorage: ' + e.message;
        return;
    }
    if (raw === null) return; // нет записей — стадии считаются NEW
    try {
        const parsed = JSON.parse(raw);
        const err = getOrderAdminError(parsed);
        if (err) throw new Error(err);
        orderAdmin = parsed;
    } catch (e) {
        orderAdmin = [];
        orderAdminLoadError = 'Данные os_order_admin повреждены (' + e.message + '). Сохранённые стадии не изменены.';
        showMessage('Ошибка чтения стадий заказов. Данные не перезаписаны.');
    }
}

function getFulfillmentStatus(orderId) {
    const rec = orderAdmin.find(r => r.orderId === orderId);
    return rec ? rec.fulfillmentStatus : 'NEW';
}

function commitOrderAdmin(next) {
    const err = getOrderAdminError(next);
    if (err) { showMessage('Изменение стадии отклонено: ' + err); return false; }
    try {
        localStorage.setItem(STORAGE_KEYS.orderAdmin, JSON.stringify(next));
    } catch (e) {
        showMessage('Ошибка сохранения стадий: ' + e.message + '. Изменения отменены.');
        return false;
    }
    orderAdmin = next;
    renderAdminOrders();
    return true;
}

function applyStage(orderId) {
    const errEl = document.getElementById('stage-error-' + orderId);
    if (errEl) errEl.classList.add('hidden');
    const fail = (m) => { if (errEl) showFormError(errEl, m); else showMessage(m); };

    const access = checkAdminAccess();
    if (!access.ok) { fail(access.error); return; }
    if (orderAdminLoadError) { fail(orderAdminLoadError); return; }
    if (ordersLoadError) { fail(ordersLoadError); return; }

    const order = orders.find(o => o.id === orderId);
    if (!order) { fail('Заказ не найден.'); return; }

    const select = document.getElementById('stage-select-' + orderId);
    const target = select ? select.value : null;
    if (!FULFILLMENT_STAGES.includes(target)) { fail('Неизвестная стадия.'); return; }

    const current = getFulfillmentStatus(orderId);
    if (target === current) { fail(`Заказ уже в стадии ${current}.`); return; }
    const allowedNext = FULFILLMENT_FLOW[current];
    if (allowedNext === null) { fail('Заказ завершён (COMPLETED). Дальнейшие и обратные переходы запрещены.'); return; }
    if (target !== allowedNext) {
        fail(`Переход ${current} → ${target} запрещён. Разрешён только ${current} → ${allowedNext}. Обратные переходы и пропуск стадий запрещены.`);
        return;
    }
    // PROCESSING — только после оплаты; оплата вычисляется по os_bank, вручную не назначается
    if (target === 'PROCESSING' && !isOrderPaid(order)) {
        fail('Заказ не оплачен (DEMO_CREATED). Стадия PROCESSING доступна только после оплаты.');
        return;
    }

    const next = orderAdmin.map(r => ({ ...r }));
    const rec = next.find(r => r.orderId === orderId);
    if (rec) rec.fulfillmentStatus = target;
    else next.push({ orderId: orderId, fulfillmentStatus: target });
    if (!commitOrderAdmin(next)) { fail('Не удалось сохранить стадию. Изменения отменены.'); return; }
    showMessage(`Заказ №${orderId}: стадия ${current} → ${target}. Банковские операции и суммы не изменены.`);
}

document.getElementById('admin-orders-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.stage-apply-btn');
    if (!btn) return;
    applyStage(Number(btn.dataset.orderId));
});

document.getElementById('admin-orders-payment-filter').addEventListener('change', renderAdminOrders);
document.getElementById('admin-orders-stage-filter').addEventListener('change', renderAdminOrders);

function renderAdminOrders() {
    const listEl = document.getElementById('admin-orders-list');
    const emptyEl = document.getElementById('admin-orders-empty');
    const errEl = document.getElementById('admin-orders-error');
    listEl.innerHTML = '';
    errEl.classList.add('hidden');
    if (ordersLoadError) {
        showFormError(errEl, ordersLoadError);
        emptyEl.classList.add('hidden');
        return;
    }
    if (bankLoadError) {
        showFormError(errEl, bankLoadError + ' Статусы оплаты могут быть неточны.');
    }
    const payFilter = document.getElementById('admin-orders-payment-filter').value;
    const stageFilter = document.getElementById('admin-orders-stage-filter').value;
    let list = orders.slice().sort((a, b) => b.id - a.id);
    if (payFilter === 'paid') list = list.filter(o => isOrderPaid(o));
    if (payFilter === 'unpaid') list = list.filter(o => !isOrderPaid(o));
    if (stageFilter !== 'all') list = list.filter(o => getFulfillmentStatus(o.id) === stageFilter);
    if (list.length === 0) {
        emptyEl.classList.remove('hidden');
        return;
    }
    emptyEl.classList.add('hidden');
    list.forEach(o => {
        const card = document.createElement('div');
        card.className = 'order-card';
        const paid = isOrderPaid(o);
        const st = getFulfillmentStatus(o.id);
        const itemsHtml = o.items.map(i =>
            `<li>${i.name} × ${i.quantity} = ${formatPrice(i.price * i.quantity)} ₽</li>`).join('');
        const options = FULFILLMENT_STAGES.map(s =>
            `<option value="${s}"${s === st ? ' selected' : ''}>${s} — ${FULFILLMENT_LABELS[s]}</option>`).join('');
        const controls = orderAdminLoadError ? '' : `
            <div class="stage-controls">
                <label>Стадия обработки: <select id="stage-select-${o.id}">${options}</select></label>
                <button class="stage-apply-btn" data-order-id="${o.id}">Применить стадию</button>
            </div>
            <div id="stage-error-${o.id}" class="error hidden"></div>`;
        card.innerHTML = `
            <div class="order-header">
                <strong>Заказ №${o.id}</strong>
                <span>${new Date(o.createdAt).toLocaleString('ru-RU')}</span>
                <span class="order-status ${paid ? 'paid' : 'unpaid'}">${getOrderDisplayStatus(o)}</span>
                <span class="order-payment">${o.paymentMethod}</span>
                <span class="stage-badge">${st}</span>
            </div>
            <p><strong>Покупатель:</strong> ${o.userEmail}</p>
            <ul class="order-items">${itemsHtml}</ul>
            <div class="order-total">Итого: ${formatPrice(o.total)} ₽</div>
            ${controls}`;
        listEl.appendChild(card);
    });
}

/* ---------- Аналитика: расчёты только по оплаченным снимкам ---------- */

function computeAnalytics() {
    // При ошибках чтения не показываем вымышленные нули как успешный расчёт
    if (catalogLoadError) return { ok: false, error: catalogLoadError };
    if (ordersLoadError) return { ok: false, error: ordersLoadError };
    if (bankLoadError) return { ok: false, error: bankLoadError };
    if (!catalogState) return { ok: false, error: 'Каталог не загружен.' };

    // Один заказ учитывается один раз (Set), операции без заказа не считаются
    const paidIds = new Set();
    if (bank) {
        bank.transactions.forEach(t => {
            if (t.type === TX_TYPES.PAYMENT_DEBIT || t.type === TX_TYPES.PAYMENT_CREDIT) {
                paidIds.add(t.orderId);
            }
        });
    }
    let paidCount = 0;
    let revenue = 0;
    let units = 0;
    const soldByProductId = new Map();
    const nameByProductId = new Map();
    orders.forEach(o => {
        if (!paidIds.has(o.id)) return;
        paidCount += 1;
        revenue += o.total; // сохранённый total, не текущие цены каталога
        o.items.forEach(i => {
            units += i.quantity;
            soldByProductId.set(i.productId, (soldByProductId.get(i.productId) || 0) + i.quantity);
            if (!nameByProductId.has(i.productId)) nameByProductId.set(i.productId, i.name); // имя из снимка
        });
    });
    const top = Array.from(soldByProductId.entries())
        .map(([id, qty]) => ({ id: id, qty: qty, name: nameByProductId.get(id) }))
        .sort((a, b) => b.qty - a.qty || a.id - b.id) // qty убыв., при равенстве id возр.
        .slice(0, 5);
    const activeCount = catalogState.products.filter(p => !p.isArchived).length;
    return {
        ok: true,
        active: activeCount,
        archived: catalogState.products.length - activeCount,
        totalOrders: orders.length,
        paidCount: paidCount,
        unpaidCount: orders.length - paidCount,
        revenue: revenue,
        avg: paidCount > 0 ? revenue / paidCount : 0,
        units: units,
        top: top
    };
}

// До 2 знаков после запятой
function formatMoney2(n) {
    const rounded = Math.round(n * 100) / 100;
    if (Number.isInteger(rounded)) return formatPrice(rounded);
    return rounded.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function renderAdminAnalytics() {
    const errEl = document.getElementById('analytics-error');
    const content = document.getElementById('analytics-content');
    errEl.classList.add('hidden');
    const a = computeAnalytics();
    if (!a.ok) {
        content.classList.add('hidden');
        showFormError(errEl, 'Аналитика недоступна: ' + a.error);
        return;
    }
    content.classList.remove('hidden');
    document.getElementById('stat-active').textContent = a.active;
    document.getElementById('stat-archived').textContent = a.archived;
    document.getElementById('stat-total').textContent = a.totalOrders;
    document.getElementById('stat-paid').textContent = a.paidCount;
    document.getElementById('stat-unpaid').textContent = a.unpaidCount;
    document.getElementById('stat-revenue').textContent = formatPrice(a.revenue) + ' ₽';
    document.getElementById('stat-avg').textContent = formatMoney2(a.avg) + ' ₽';
    document.getElementById('stat-units').textContent = a.units;
    const topEl = document.getElementById('analytics-top');
    const noSalesEl = document.getElementById('analytics-no-sales');
    topEl.innerHTML = '';
    if (a.paidCount === 0) {
        noSalesEl.classList.remove('hidden');
        return;
    }
    noSalesEl.classList.add('hidden');
    a.top.forEach((t, idx) => {
        const div = document.createElement('div');
        div.className = 'top-item';
        div.innerHTML = `<strong>${idx + 1}. ID ${t.id}</strong> — ${t.name} • продано: <strong>${t.qty} шт.</strong>`;
        topEl.appendChild(div);
    });
}

/* ---------- Общий рендер и инициализация ---------- */

function renderAdminAll() {
    renderAdminProducts();
    renderAdminCategories();
    renderAdminOrders();
    renderAdminAnalytics();
}

loadOrderAdmin();
onAdminModeChanged(); // isAdmin=false: админ-навигация скрыта, разделы отрендерены
