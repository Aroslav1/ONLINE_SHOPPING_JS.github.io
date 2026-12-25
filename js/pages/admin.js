import { Button, FormField, SelectField, Notification, EmptyState, setEmpty, setNotification, clearNotification, fillSelect } from '../components/base.js';
import { AdminProductRow } from '../components/bank-admin.js';
import { OrderCard } from '../components/shop.js';
import { FULFILLMENT_STAGES, FULFILLMENT_LABELS } from '../constants.js';

let builtP = false, builtC = false, builtO = false;
let A = null;

function buildProducts(section, actions) {
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Админ • Товары';
    const counts = document.createElement('p');
    counts.textContent = 'Активных: ';
    const ac = document.createElement('strong'); ac.id = 'admin-active-count'; ac.textContent = '0';
    const ar = document.createElement('strong'); ar.id = 'admin-archived-count'; ar.textContent = '0';
    const nx = document.createElement('strong'); nx.id = 'admin-next-id'; nx.textContent = '—';
    counts.append(ac, ' • Архивных: ', ar, ' • Следующий ID: ', nx);
    const scroll = document.createElement('div');
    scroll.classList.add('table-scroll');
    const table = document.createElement('table');
    table.classList.add('admin-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['ID', 'Название', 'Категория', 'Цена', 'Состояние', 'Действия'].forEach(t => { const th = document.createElement('th'); th.textContent = t; hr.append(th); });
    thead.append(hr);
    const tbody = document.createElement('tbody');
    tbody.id = 'admin-products-tbody';
    table.append(thead, tbody);
    scroll.append(table);
    const ch3 = document.createElement('h3');
    ch3.textContent = 'Добавить товар (ID выдаётся автоматически)';
    const cform = document.createElement('form');
    cform.id = 'product-create-form';
    cform.noValidate = true;
    cform.append(FormField({ id: 'create-name', label: '', placeholder: 'Название' }).querySelector('input'),
        SelectField({ id: 'create-category' }),
        FormField({ id: 'create-price', label: '', inputmode: 'numeric', placeholder: 'Цена, ₽' }).querySelector('input'),
        Button({ text: 'Добавить', type: 'submit' }));
    cform.addEventListener('submit', e => { e.preventDefault(); A.onCreateProduct(); });
    const eh3 = document.createElement('h3');
    eh3.textContent = 'Редактировать товар';
    const eform = document.createElement('form');
    eform.id = 'product-edit-form';
    eform.noValidate = true;
    eform.append(FormField({ id: 'edit-id', label: 'ID:', inputmode: 'numeric', className: 'short-input' }),
        Button({ text: 'Выбрать', onClick: () => A.onEditLoad(document.getElementById('edit-id').value) }),
        FormField({ id: 'edit-name', label: '', placeholder: 'Название' }).querySelector('input'),
        SelectField({ id: 'edit-category' }),
        FormField({ id: 'edit-price', label: '', inputmode: 'numeric', placeholder: 'Цена, ₽' }).querySelector('input'),
        Button({ text: 'Сохранить', type: 'submit' }));
    eform.addEventListener('submit', e => { e.preventDefault(); A.onEditSubmit(); });
    const hint = document.createElement('p');
    hint.classList.add('bank-hint');
    hint.textContent = 'Удаление разрешено только для товаров, которых нет ни в корзине, ни в заказах. Иначе используйте архив. Удалённые ID повторно не используются.';
    section.append(h2, Notification({ id: 'admin-products-error' }), counts, scroll, ch3, cform, Notification({ id: 'product-create-error' }), eh3, eform, Notification({ id: 'product-edit-error' }), hint);
    builtP = true;
}

export function updateProducts(section, actions, vm) {
    if (!builtP) buildProducts(section, actions);
    clearNotification('admin-products-error');
    if (vm.error) {
        setNotification('admin-products-error', vm.error);
        document.getElementById('admin-active-count').textContent = '—';
        document.getElementById('admin-archived-count').textContent = '—';
        document.getElementById('admin-next-id').textContent = '—';
        document.getElementById('admin-products-tbody').replaceChildren();
        return;
    }
    document.getElementById('admin-active-count').textContent = vm.active;
    document.getElementById('admin-archived-count').textContent = vm.archived;
    document.getElementById('admin-next-id').textContent = vm.nextProductId;
    document.getElementById('admin-products-tbody').replaceChildren(...vm.products.map(p => AdminProductRow(p, {
        onEdit: A.onEditLoad, onArchive: id => A.onArchive(id, true), onRestore: id => A.onArchive(id, false), onDelete: A.onDeleteProduct
    })));
    fillSelect(document.getElementById('create-category'), vm.categories);
    fillSelect(document.getElementById('edit-category'), vm.categories);
    fillSelect(document.getElementById('rename-old-category'), vm.categories);
}

export function fillEditForm(p) {
    document.getElementById('edit-id').value = p.id;
    document.getElementById('edit-name').value = p.name;
    document.getElementById('edit-category').value = p.category;
    document.getElementById('edit-price').value = p.price;
}

export function getProductFormInput(prefix) {
    return {
        name: document.getElementById(prefix + '-name').value,
        category: document.getElementById(prefix + '-category').value,
        price: document.getElementById(prefix + '-price').value
    };
}
export function getEditId() { return document.getElementById('edit-id').value; }
export function resetForm(id) { const f = document.getElementById(id); if (f) f.reset(); }

function buildCategories(section, actions) {
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Админ • Категории';
    const list = document.createElement('div');
    list.id = 'admin-categories-list';
    const ah3 = document.createElement('h3');
    ah3.textContent = 'Добавить категорию';
    const aform = document.createElement('form');
    aform.id = 'category-add-form';
    aform.noValidate = true;
    aform.append(FormField({ id: 'category-add-name', label: '', placeholder: 'Название категории' }).querySelector('input'), Button({ text: 'Добавить', type: 'submit' }));
    aform.addEventListener('submit', e => { e.preventDefault(); A.onAddCategory(); });
    const rh3 = document.createElement('h3');
    rh3.textContent = 'Переименовать категорию';
    const rform = document.createElement('form');
    rform.id = 'category-rename-form';
    rform.noValidate = true;
    rform.append(SelectField({ id: 'rename-old-category' }), FormField({ id: 'rename-new-name', label: '', placeholder: 'Новое название' }).querySelector('input'), Button({ text: 'Переименовать', type: 'submit' }));
    rform.addEventListener('submit', e => { e.preventDefault(); A.onRenameCategory(); });
    const hint = document.createElement('p');
    hint.classList.add('bank-hint');
    hint.textContent = 'Переименование обновляет категорию у всех связанных товаров (включая архивные). Старые заказы не изменяются. Удаление — только для пустых категорий.';
    section.append(h2, Notification({ id: 'admin-categories-error' }), list, ah3, aform, Notification({ id: 'category-add-error' }), rh3, rform, Notification({ id: 'category-rename-error' }), hint);
    builtC = true;
}

export function updateCategories(section, actions, vm) {
    if (!builtC) buildCategories(section, actions);
    clearNotification('admin-categories-error');
    const list = document.getElementById('admin-categories-list');
    if (vm.error) { setNotification('admin-categories-error', vm.error); list.replaceChildren(); return; }
    list.replaceChildren(...vm.categories.map(({ name, count }) => {
        const row = document.createElement('div');
        row.classList.add('category-row');
        const span = document.createElement('span');
        const st = document.createElement('strong');
        st.textContent = name;
        span.append(st, ' — товаров: ' + count);
        row.append(span, Button({ text: 'Удалить', variant: 'danger', onClick: () => A.onDeleteCategory(name) }));
        return row;
    }));
    fillSelect(document.getElementById('rename-old-category'), vm.categories.map(c => c.name));
}

export function getCategoryAddInput() { return document.getElementById('category-add-name').value; }
export function getCategoryRenameInput() { return { oldName: document.getElementById('rename-old-category').value, newName: document.getElementById('rename-new-name').value }; }

function buildOrders(section, actions) {
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Админ • Заказы';
    const filters = document.createElement('div');
    filters.classList.add('filters');
    const paySel = SelectField({ id: 'admin-orders-payment-filter', label: 'Оплата:', options: [{ value: 'all', label: 'Все' }, { value: 'paid', label: 'Оплаченные' }, { value: 'unpaid', label: 'Неоплаченные' }] });
    const stageSel = SelectField({ id: 'admin-orders-stage-filter', label: 'Стадия:', options: [{ value: 'all', label: 'Все стадии' }].concat(FULFILLMENT_STAGES.map(s => ({ value: s, label: s }))) });
    paySel.addEventListener('change', () => A.onOrderFilters());
    stageSel.addEventListener('change', () => A.onOrderFilters());
    filters.append(paySel, stageSel);
    const list = document.createElement('div');
    list.id = 'admin-orders-list';
    const hint = document.createElement('p');
    hint.classList.add('bank-hint');
    hint.textContent = 'Оплата вычисляется по банковским операциям (os_bank). Вручную пометить заказ оплаченным нельзя. Переходы: NEW → PROCESSING (только после оплаты) → SHIPPED → COMPLETED.';
    section.append(h2, Notification({ id: 'admin-orders-error' }), filters, list, EmptyState({ id: 'admin-orders-empty', text: 'Заказов не найдено' }), hint);
    builtO = true;
}

export function updateOrders(section, actions, vm) {
    if (!builtO) buildOrders(section, actions);
    clearNotification('admin-orders-error');
    const list = document.getElementById('admin-orders-list');
    if (vm.error) { setNotification('admin-orders-error', vm.error); setEmpty('admin-orders-empty', false); list.replaceChildren(); return; }
    if (vm.warning) setNotification('admin-orders-error', vm.warning);
    if (vm.orders.length === 0) { setEmpty('admin-orders-empty', true); list.replaceChildren(); return; }
    setEmpty('admin-orders-empty', false);
    list.replaceChildren(...vm.orders.map(o => OrderCard(o, { onStageApply: A.onStageApply, admin: true, stages: FULFILLMENT_STAGES, stageLabels: FULFILLMENT_LABELS })));
}

export function getAdminOrderFilters() { return { payment: document.getElementById('admin-orders-payment-filter').value, stage: document.getElementById('admin-orders-stage-filter').value }; }
export function getStageSelect(id) { const s = document.getElementById('stage-select-' + id); return s ? s.value : null; }
