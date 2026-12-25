import { Button, FormField, Notification, EmptyState, setEmpty, money } from '../components/base.js';
import { CartItem, CartSummary } from '../components/shop.js';

let built = false;
let A = null;

function build(section, actions) {
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Корзина';
    const list = document.createElement('div');
    list.id = 'cart-list';
    const summary = CartSummary({ positions: 0, units: 0, total: 0 }, { onClear: () => A.onClearCart(), onCheckout: () => A.onCheckoutOpen() });
    const block = document.createElement('div');
    block.id = 'checkout-form-block';
    block.classList.add('hidden');
    const h3 = document.createElement('h3');
    h3.textContent = 'Оформление заказа';
    const sum = document.createElement('div');
    sum.id = 'checkout-summary';
    const form = document.createElement('form');
    form.id = 'checkout-form';
    form.noValidate = true;
    form.append(
        FormField({ id: 'checkout-name', label: 'Имя получателя:' }),
        FormField({ id: 'checkout-address', label: 'Адрес доставки:' })
    );
    const payGroup = document.createElement('div');
    payGroup.classList.add('form-group');
    const payStrong = document.createElement('strong');
    payStrong.textContent = 'Способ оплаты: ';
    payGroup.append(payStrong);
    ['Debit', 'Credit'].forEach(m => {
        const lab = document.createElement('label');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'payment';
        radio.value = m;
        lab.append(radio, ' ' + m);
        payGroup.append(lab);
    });
    const btns = document.createElement('div');
    btns.classList.add('form-group');
    btns.append(
        Button({ text: 'Подтвердить заказ', type: 'submit' }),
        Button({ text: 'Назад в корзину', variant: 'secondary', onClick: () => A.onBackToCart() })
    );
    form.append(payGroup, btns);
    form.addEventListener('submit', e => { e.preventDefault(); A.onCheckoutSubmit(); });
    block.append(h3, sum, form, Notification({ id: 'checkout-error' }));
    section.append(h2, list, EmptyState({ id: 'cart-empty', text: 'Корзина пуста' }), summary, block);
    built = true;
}

export function updateCart(section, actions, items, totals) {
    if (!built) build(section, actions);
    const list = document.getElementById('cart-list');
    setEmpty('cart-empty', items.length === 0);
    list.replaceChildren(...items.map(it => CartItem(it, { onPlus: A.onCartPlus, onMinus: A.onCartMinus, onRemove: A.onCartRemove })));
    document.getElementById('cart-positions').textContent = totals.positions;
    document.getElementById('cart-units').textContent = totals.units;
    document.getElementById('cart-total').textContent = money(totals.total);
}

export function updateCheckoutSummary(items, total) {
    const sum = document.getElementById('checkout-summary');
    if (!sum) return;
    const st = document.createElement('strong');
    st.textContent = 'Ваш заказ:';
    const ul = document.createElement('ul');
    items.forEach(({ item, product }) => {
        if (!product) return;
        const li = document.createElement('li');
        li.textContent = product.name + (product.isArchived ? ' (архив — недоступен)' : '') + ' × ' + item.quantity + ' = ' + money(product.price * item.quantity);
        ul.append(li);
    });
    const tot = document.createElement('strong');
    tot.textContent = 'Итого: ' + money(total);
    sum.replaceChildren(st, ul, tot);
}

export function showCheckoutForm(show) { const b = document.getElementById('checkout-form-block'); if (b) b.classList.toggle('hidden', !show); }
export function setCheckoutName(name) { const i = document.getElementById('checkout-name'); if (i) i.value = name; }
export function resetCheckoutForm() { const f = document.getElementById('checkout-form'); if (f) f.reset(); }
export function getCheckoutInput() {
    const checked = document.querySelector('#checkout-form input[name="payment"]:checked');
    return {
        recipientName: (document.getElementById('checkout-name') || {}).value || '',
        address: (document.getElementById('checkout-address') || {}).value || '',
        paymentMethod: checked ? checked.value : null
    };
}
