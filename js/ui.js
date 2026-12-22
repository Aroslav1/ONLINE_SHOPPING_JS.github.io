// ТЗ №7: отрисовка DOM и сообщения. Показывает переданные данные.
// НЕ выполняет финансовые операции, не выдаёт ID, не сохраняет состояние.
// Импортирует только constants (метки). Данные получает из main.

import { TX_LABELS, FULFILLMENT_STAGES, FULFILLMENT_LABELS } from './constants.js';
import { formatPrice, formatMoney2 } from './validators.js';

const $ = id => document.getElementById(id);

// ----- Сообщения -----
let messageTimer = null;
export function showMessage(text) {
    const el = $('message');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => el.classList.add('hidden'), 3000);
}

export function showFormError(id, text) {
    const el = $(id);
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
}

export function hideError(id) {
    const el = $(id);
    if (el) el.classList.add('hidden');
}

// ----- Навигация -----
export function switchSection(sectionId) {
    document.querySelectorAll('body > section').forEach(s => s.classList.add('hidden'));
    document.querySelectorAll('.main-nav .nav-btn').forEach(b => b.classList.remove('active'));
    const section = $(sectionId);
    if (section) section.classList.remove('hidden');
}

export function setNavActive(navId) {
    const el = $(navId);
    if (el) el.classList.add('active');
}

export function renderNavMeta(userName, cartUnits) {
    $('nav-user').textContent = userName;
    $('cart-badge').textContent = cartUnits;
}

export function setAdminNavVisible(visible) {
    document.querySelectorAll('.admin-nav').forEach(b => b.classList.toggle('hidden', !visible));
}

export function setAdminModeButton(isAdmin) {
    $('admin-mode-btn').textContent = isAdmin ? 'Выключить админ-режим' : 'Режим администратора';
}

// ----- Каталог -----
export function renderCategoryButtons(categories, currentCategory) {
    const wrap = $('category-buttons');
    wrap.innerHTML = '';
    [{ key: 'all', label: 'Все товары' }].concat(categories.map(c => ({ key: c, label: c }))).forEach(c => {
        const btn = document.createElement('button');
        btn.dataset.category = c.key;
        btn.textContent = c.label;
        if (currentCategory === c.key) btn.classList.add('active');
        wrap.appendChild(btn);
    });
}

export function renderCatalog(products, foundCount, errorMessage) {
    const list = $('catalog-list');
    list.innerHTML = '';
    $('found-count').textContent = foundCount;
    if (errorMessage) {
        $('catalog-empty').classList.add('hidden');
        list.innerHTML = '<p class="error">' + errorMessage + '</p>';
        return;
    }
    $('catalog-empty').classList.toggle('hidden', products.length !== 0);
    products.forEach(p => {
        const div = document.createElement('div');
        div.className = 'catalog-item';
        div.innerHTML = `<strong>ID ${p.id}</strong><br>${p.name}<br><em>${p.category}</em><br><span class="price">${formatPrice(p.price)} ₽</span>`;
        list.appendChild(div);
    });
}

export function renderDetail(product, errorMessage) {
    const block = $('detail-block');
    const err = $('detail-error');
    err.classList.add('hidden');
    if (errorMessage) {
        block.classList.add('hidden');
        err.textContent = errorMessage;
        err.classList.remove('hidden');
        return;
    }
    block.classList.remove('hidden');
    block.innerHTML = `<strong>${product.name}</strong> • ID ${product.id} • ${product.category} • <strong>${formatPrice(product.price)} ₽</strong>`;
}

export function hideDetail() { $('detail-block').classList.add('hidden'); }

// ----- Корзина -----
export function renderCart(items, totals) {
    const list = $('cart-list');
    list.innerHTML = '';
    if (items.length === 0) {
        $('cart-empty').classList.remove('hidden');
        $('cart-positions').textContent = '0';
        $('cart-units').textContent = '0';
        $('cart-total').textContent = '0 ₽';
        return;
    }
    $('cart-empty').classList.add('hidden');
    items.forEach(({ item, product }) => {
        const div = document.createElement('div');
        div.className = 'cart-item';
        if (!product) {
            div.innerHTML = `<span>ID ${item.productId} — товар удалён из каталога <span class="cart-unavailable">(недоступен)</span></span>
                <span class="controls"><button data-action="remove" data-id="${item.productId}">Удалить</button></span>`;
            list.appendChild(div);
            return;
        }
        const itemTotal = product.price * item.quantity;
        const mark = product.isArchived ? ' <span class="cart-unavailable">(архив — недоступен)</span>' : '';
        const plusDisabled = product.isArchived ? ' disabled' : '';
        div.innerHTML = `<span>ID ${product.id} <strong>${product.name}</strong>${mark}
            ${formatPrice(product.price)} × ${item.quantity} = <strong>${formatPrice(itemTotal)} ₽</strong></span>
            <span class="controls">
                <button data-action="minus" data-id="${product.id}">−</button>
                <button data-action="plus" data-id="${product.id}"${plusDisabled}>+</button>
                <button data-action="remove" data-id="${product.id}">Удалить</button>
            </span>`;
        list.appendChild(div);
    });
    $('cart-positions').textContent = totals.positions;
    $('cart-units').textContent = totals.units;
    $('cart-total').textContent = formatPrice(totals.total) + ' ₽';
}

export function renderCheckoutSummary(items, total) {
    let html = '<strong>Ваш заказ:</strong><ul>';
    items.forEach(({ item, product }) => {
        if (!product) return;
        const mark = product.isArchived ? ' (архив — недоступен)' : '';
        html += `<li>${product.name}${mark} × ${item.quantity} = ${formatPrice(product.price * item.quantity)} ₽</li>`;
    });
    html += `</ul><strong>Итого: ${formatPrice(total)} ₽</strong>`;
    $('checkout-summary').innerHTML = html;
}

export function showCheckoutForm(show) { $('checkout-form-block').classList.toggle('hidden', !show); }
export function setCheckoutName(name) { $('checkout-name').value = name; }
export function resetCheckoutForm() { $('checkout-form').reset(); }
export function getCheckoutInput() {
    return {
        recipientName: $('checkout-name').value,
        address: $('checkout-address').value,
        paymentMethod: (document.querySelector('#checkout-form input[name="payment"]:checked') || {}).value || null
    };
}

// ----- Кабинет -----
export function renderAccount(vm) {
    if (vm.loggedIn) {
        $('guest-block').classList.add('hidden');
        $('user-block').classList.remove('hidden');
        $('account-name').textContent = vm.profile.name;
        $('account-email').textContent = vm.profile.email;
        const avatar = $('account-avatar');
        if (vm.profile.picture) { avatar.src = vm.profile.picture; avatar.classList.remove('hidden'); }
        else { avatar.removeAttribute('src'); avatar.classList.add('hidden'); }
        $('account-orders-count').textContent = vm.ordersCount;
        $('account-no-orders').classList.toggle('hidden', vm.ordersCount !== 0);
    } else {
        $('guest-block').classList.remove('hidden');
        $('user-block').classList.add('hidden');
    }
}

// ----- Банк -----
export function renderBank(vm) {
    $('bank-error-block').classList.add('hidden');
    if (!vm.loggedIn) {
        $('bank-guest-block').classList.remove('hidden');
        $('bank-content').classList.add('hidden');
        return;
    }
    $('bank-guest-block').classList.add('hidden');
    if (vm.error) {
        $('bank-content').classList.add('hidden');
        showFormError('bank-error-block', vm.error);
        return;
    }
    $('bank-content').classList.remove('hidden');
    $('bank-owner-email').textContent = vm.bank.userEmail;
    $('bank-debit-balance').textContent = formatPrice(vm.bank.debitBalance) + ' ₽';
    $('bank-credit-limit').textContent = formatPrice(vm.bank.creditLimit) + ' ₽';
    $('bank-credit-debt').textContent = formatPrice(vm.bank.creditDebt) + ' ₽';
    $('bank-credit-available').textContent = formatPrice(vm.available) + ' ₽';
    renderBankTransactions(vm.transactions);
}

function renderBankTransactions(transactions) {
    const list = $('bank-tx-list');
    list.innerHTML = '';
    const txs = transactions.slice().sort((a, b) => b.id - a.id);
    if (txs.length === 0) {
        $('bank-tx-empty').classList.remove('hidden');
        $('bank-tx-summary').classList.add('hidden');
        return;
    }
    $('bank-tx-empty').classList.add('hidden');
    const totalInterest = txs.reduce((sum, t) => sum + t.interest, 0);
    $('bank-tx-summary').textContent = `Всего операций: ${txs.length} • Проценты всего: ${formatPrice(totalInterest)} ₽`;
    $('bank-tx-summary').classList.remove('hidden');
    txs.forEach(t => {
        const div = document.createElement('div');
        div.className = 'bank-tx';
        const dateStr = new Date(t.createdAt).toLocaleString('ru-RU');
        const orderPart = t.orderId !== null ? ` • заказ №${t.orderId}` : '';
        div.innerHTML = `<span class="tx-type">№${t.id} ${t.type}</span> — ${TX_LABELS[t.type]}<br>
            Сумма: <strong>${formatPrice(t.amount)} ₽</strong> • Проценты: ${formatPrice(t.interest)} ₽${orderPart}
            <div class="tx-meta">${dateStr} • Debit после: ${formatPrice(t.debitAfter)} ₽ • Долг после: ${formatPrice(t.debtAfter)} ₽</div>`;
        list.appendChild(div);
    });
}

// ----- История заказов -----
export function renderHistory(orders, loggedIn) {
    const list = $('history-list');
    list.innerHTML = '';
    if (!loggedIn) {
        $('history-empty').classList.remove('hidden');
        $('history-empty').textContent = 'Войдите, чтобы просмотреть историю.';
        return;
    }
    if (orders.length === 0) {
        $('history-empty').classList.remove('hidden');
        $('history-empty').textContent = 'У вас пока нет заказов';
        return;
    }
    $('history-empty').classList.add('hidden');
    orders.forEach(({ order, status, paid }) => {
        const card = document.createElement('div');
        card.className = 'order-card';
        const dateStr = new Date(order.createdAt).toLocaleString('ru-RU');
        const itemsHtml = order.items.map(i => `<li>${i.name} × ${i.quantity} = ${formatPrice(i.price * i.quantity)} ₽</li>`).join('');
        const payBtn = paid ? '' : `<button class="pay-order-btn" data-order-id="${order.id}">Оплатить (${order.paymentMethod})</button>`;
        card.innerHTML = `<div class="order-header">
                <strong>Заказ №${order.id}</strong><span>${dateStr}</span>
                <span class="order-status ${paid ? 'paid' : 'unpaid'}">${status}</span>
                <span class="order-payment">${order.paymentMethod}</span>
            </div>
            <ul class="order-items">${itemsHtml}</ul>
            <div class="order-total">Итого: ${formatPrice(order.total)} ₽</div>
            ${payBtn}
            <div id="pay-error-${order.id}" class="error hidden"></div>`;
        list.appendChild(card);
    });
}

// ----- Админ: товары -----
export function renderAdminProducts(vm) {
    $('admin-products-error').classList.add('hidden');
    const tbody = $('admin-products-tbody');
    tbody.innerHTML = '';
    if (vm.error) {
        showFormError('admin-products-error', vm.error);
        $('admin-active-count').textContent = '—';
        $('admin-archived-count').textContent = '—';
        $('admin-next-id').textContent = '—';
        return;
    }
    $('admin-active-count').textContent = vm.active;
    $('admin-archived-count').textContent = vm.archived;
    $('admin-next-id').textContent = vm.nextProductId;
    vm.products.forEach(p => {
        const tr = document.createElement('tr');
        if (p.isArchived) tr.classList.add('row-archived');
        tr.innerHTML = `<td>${p.id}</td><td>${p.name}</td><td>${p.category}</td>
            <td>${formatPrice(p.price)} ₽</td><td>${p.isArchived ? 'АРХИВ' : 'активен'}</td>
            <td>
                <button data-action="edit" data-id="${p.id}">Изменить</button>
                <button data-action="${p.isArchived ? 'restore' : 'archive'}" data-id="${p.id}">${p.isArchived ? 'Восстановить' : 'Архив'}</button>
                <button data-action="delete" data-id="${p.id}">Удалить</button>
            </td>`;
        tbody.appendChild(tr);
    });
    fillCategorySelect('create-category', vm.categories);
    fillCategorySelect('edit-category', vm.categories);
    fillCategorySelect('rename-old-category', vm.categories);
}

function fillCategorySelect(id, categories) {
    const sel = $(id);
    const prev = sel.value;
    sel.innerHTML = '';
    categories.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        sel.appendChild(opt);
    });
    if (prev && categories.includes(prev)) sel.value = prev;
}

export function fillEditForm(p) {
    $('edit-id').value = p.id;
    $('edit-name').value = p.name;
    $('edit-category').value = p.category;
    $('edit-price').value = p.price;
}

export function getProductFormInput(prefix) {
    return {
        name: $(prefix + '-name').value,
        category: $(prefix + '-category').value,
        price: $(prefix + '-price').value
    };
}
export function getEditId() { return $('edit-id').value; }
export function resetForm(id) { $(id).reset(); }

// ----- Админ: категории -----
export function renderAdminCategories(vm) {
    $('admin-categories-error').classList.add('hidden');
    const list = $('admin-categories-list');
    list.innerHTML = '';
    if (vm.error) { showFormError('admin-categories-error', vm.error); return; }
    vm.categories.forEach(({ name, count }) => {
        const div = document.createElement('div');
        div.className = 'category-row';
        div.innerHTML = `<span><strong>${name}</strong> — товаров: ${count}</span>
            <button data-category-delete="${name}">Удалить</button>`;
        list.appendChild(div);
    });
}
export function getCategoryAddInput() { return $('category-add-name').value; }
export function getCategoryRenameInput() { return { oldName: $('rename-old-category').value, newName: $('rename-new-name').value }; }

// ----- Админ: заказы -----
export function renderAdminOrders(vm) {
    const list = $('admin-orders-list');
    list.innerHTML = '';
    $('admin-orders-error').classList.add('hidden');
    if (vm.error) {
        showFormError('admin-orders-error', vm.error);
        $('admin-orders-empty').classList.add('hidden');
        return;
    }
    if (vm.warning) showFormError('admin-orders-error', vm.warning);
    if (vm.orders.length === 0) { $('admin-orders-empty').classList.remove('hidden'); return; }
    $('admin-orders-empty').classList.add('hidden');
    vm.orders.forEach(({ order, paid, status, stage, canEdit }) => {
        const card = document.createElement('div');
        card.className = 'order-card';
        const itemsHtml = order.items.map(i => `<li>${i.name} × ${i.quantity} = ${formatPrice(i.price * i.quantity)} ₽</li>`).join('');
        const options = FULFILLMENT_STAGES.map(s => `<option value="${s}"${s === stage ? ' selected' : ''}>${s} — ${FULFILLMENT_LABELS[s]}</option>`).join('');
        const controls = canEdit ? `<div class="stage-controls">
                <label>Стадия обработки: <select id="stage-select-${order.id}">${options}</select></label>
                <button class="stage-apply-btn" data-order-id="${order.id}">Применить стадию</button>
            </div>
            <div id="stage-error-${order.id}" class="error hidden"></div>` : '';
        card.innerHTML = `<div class="order-header">
                <strong>Заказ №${order.id}</strong>
                <span>${new Date(order.createdAt).toLocaleString('ru-RU')}</span>
                <span class="order-status ${paid ? 'paid' : 'unpaid'}">${status}</span>
                <span class="order-payment">${order.paymentMethod}</span>
                <span class="stage-badge">${stage}</span>
            </div>
            <p><strong>Покупатель:</strong> ${order.userEmail}</p>
            <ul class="order-items">${itemsHtml}</ul>
            <div class="order-total">Итого: ${formatPrice(order.total)} ₽</div>
            ${controls}`;
        list.appendChild(card);
    });
}
export function getAdminOrderFilters() {
    return { payment: $('admin-orders-payment-filter').value, stage: $('admin-orders-stage-filter').value };
}
export function getStageSelect(orderId) {
    const sel = $('stage-select-' + orderId);
    return sel ? sel.value : null;
}

// ----- Админ: аналитика -----
export function renderAnalytics(result) {
    $('analytics-error').classList.add('hidden');
    const content = $('analytics-content');
    if (!result.ok) {
        content.classList.add('hidden');
        showFormError('analytics-error', 'Аналитика недоступна: ' + result.error);
        return;
    }
    content.classList.remove('hidden');
    const a = result;
    $('stat-active').textContent = a.active;
    $('stat-archived').textContent = a.archived;
    $('stat-total').textContent = a.totalOrders;
    $('stat-paid').textContent = a.paidCount;
    $('stat-unpaid').textContent = a.unpaidCount;
    $('stat-revenue').textContent = formatPrice(a.revenue) + ' ₽';
    $('stat-avg').textContent = formatMoney2(a.avg) + ' ₽';
    $('stat-units').textContent = a.units;
    const top = $('analytics-top');
    top.innerHTML = '';
    if (a.paidCount === 0) { $('analytics-no-sales').classList.remove('hidden'); return; }
    $('analytics-no-sales').classList.add('hidden');
    a.top.forEach((t, idx) => {
        const div = document.createElement('div');
        div.className = 'top-item';
        div.innerHTML = `<strong>${idx + 1}. ID ${t.id}</strong> — ${t.name} • продано: <strong>${t.qty} шт.</strong>`;
        top.appendChild(div);
    });
}

export function confirmDelete(id, name) {
    return confirm(`Удалить товар ID ${id} «${name}» окончательно? Действие необратимо.`);
}
