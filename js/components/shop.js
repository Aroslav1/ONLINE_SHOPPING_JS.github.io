import { Button, StatusBadge, Notification, money } from './base.js';

export function ProductCard(p, onAdd) {
    const card = document.createElement('div');
    card.classList.add('catalog-item');
    const id = document.createElement('strong');
    id.textContent = 'ID ' + p.id;
    const name = document.createElement('div');
    name.textContent = p.name;
    const cat = document.createElement('em');
    cat.textContent = p.category;
    const price = document.createElement('span');
    price.classList.add('price');
    price.textContent = money(p.price);
    card.append(id, document.createElement('br'), name, cat, document.createElement('br'), price, document.createElement('br'),
        Button({ text: 'В корзину', onClick: () => onAdd(p.id) }));
    return card;
}

export function CartItem({ item, product }, { onPlus, onMinus, onRemove }) {
    const row = document.createElement('div');
    row.classList.add('cart-item');
    const info = document.createElement('span');
    const controls = document.createElement('span');
    controls.classList.add('controls');
    if (!product) {
        info.textContent = 'ID ' + item.productId + ' — товар удалён из каталога ';
        info.append(StatusBadge({ text: '(недоступен)', kind: 'archive' }));
        controls.append(Button({ text: 'Удалить', variant: 'secondary', onClick: () => onRemove(item.productId) }));
        row.append(info, controls);
        return row;
    }
    info.textContent = 'ID ' + product.id + ' ';
    const nm = document.createElement('strong');
    nm.textContent = product.name;
    info.append(nm);
    if (product.isArchived) info.append(' ', StatusBadge({ text: '(архив — недоступен)', kind: 'archive' }));
    info.append(' ' + money(product.price) + ' × ' + item.quantity + ' = ');
    const sum = document.createElement('strong');
    sum.textContent = money(product.price * item.quantity);
    info.append(sum);
    controls.append(
        Button({ text: '−', variant: 'secondary', onClick: () => onMinus(product.id) }),
        Button({ text: '+', variant: 'secondary', disabled: product.isArchived, onClick: () => onPlus(product.id) }),
        Button({ text: 'Удалить', variant: 'secondary', onClick: () => onRemove(product.id) })
    );
    row.append(info, controls);
    return row;
}

export function CartSummary(totals, { onClear, onCheckout }) {
    const box = document.createElement('div');
    box.classList.add('cart-summary');
    const mk = (label, id, v) => {
        const s = document.createElement('span');
        s.textContent = label + ': ';
        const st = document.createElement('strong');
        st.id = id;
        st.textContent = v;
        s.append(st);
        return s;
    };
    box.append(
        mk('Позиций', 'cart-positions', totals.positions),
        mk('Единиц', 'cart-units', totals.units),
        mk('ИТОГО', 'cart-total', money(totals.total)),
        Button({ text: 'Очистить корзину', variant: 'secondary', onClick: onClear }),
        Button({ text: 'Оформить заказ', onClick: onCheckout })
    );
    return box;
}

export function OrderCard(vm, { onPay = null, onStageApply = null, admin = false, stages = [], stageLabels = {} }) {
    const { order, paid, status, stage = null, canEdit = true } = vm;
    const card = document.createElement('div');
    card.classList.add('order-card');
    const header = document.createElement('div');
    header.classList.add('order-header');
    const title = document.createElement('strong');
    title.textContent = 'Заказ №' + order.id;
    const date = document.createElement('span');
    date.textContent = new Date(order.createdAt).toLocaleString('ru-RU');
    header.append(title, date, StatusBadge({ text: status, kind: paid ? 'paid' : 'unpaid' }), StatusBadge({ text: order.paymentMethod, kind: 'payment' }));
    if (admin && stage) header.append(StatusBadge({ text: stage, kind: 'stage' }));
    card.append(header);
    if (admin) {
        const buyer = document.createElement('p');
        buyer.textContent = 'Покупатель: ' + order.userEmail;
        card.append(buyer);
    }
    const ul = document.createElement('ul');
    ul.classList.add('order-items');
    order.items.forEach(i => {
        const li = document.createElement('li');
        li.textContent = i.name + ' × ' + i.quantity + ' = ' + money(i.price * i.quantity);
        ul.append(li);
    });
    card.append(ul);
    const total = document.createElement('div');
    total.classList.add('order-total');
    total.textContent = 'Итого: ' + money(order.total);
    card.append(total);
    if (!admin && !paid && onPay) {
        card.append(Button({ text: 'Оплатить (' + order.paymentMethod + ')', variant: 'success', onClick: () => onPay(order.id) }));
        card.append(Notification({ id: 'pay-error-' + order.id }));
    }
    if (admin && canEdit && onStageApply) {
        const controls = document.createElement('div');
        controls.classList.add('stage-controls');
        const lab = document.createElement('label');
        lab.textContent = 'Стадия обработки: ';
        const sel = document.createElement('select');
        sel.id = 'stage-select-' + order.id;
        stages.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s;
            opt.textContent = s + ' — ' + (stageLabels[s] || s);
            if (s === stage) opt.selected = true;
            sel.append(opt);
        });
        lab.append(sel);
        controls.append(lab, Button({ text: 'Применить стадию', onClick: () => onStageApply(order.id) }));
        card.append(controls, Notification({ id: 'stage-error-' + order.id }));
    }
    return card;
}
