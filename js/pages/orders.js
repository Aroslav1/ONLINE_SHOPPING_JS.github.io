import { EmptyState, setEmpty } from '../components/base.js';
import { OrderCard } from '../components/shop.js';

let built = false;
let A = null;

export function mount(section, actions) {
    if (built || !section) return;
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'История заказов';
    const list = document.createElement('div');
    list.id = 'history-list';
    section.append(h2, list, EmptyState({ id: 'history-empty', text: 'У вас пока нет заказов' }));
    built = true;
}

export function updateHistory(section, actions, list, loggedIn) {
    mount(section, actions);
    const el = document.getElementById('history-list');
    if (!loggedIn) {
        setEmpty('history-empty', true, 'Войдите, чтобы просмотреть историю.');
        if (el) el.replaceChildren();
        return;
    }
    if (list.length === 0) {
        setEmpty('history-empty', true, 'У вас пока нет заказов');
        if (el) el.replaceChildren();
        return;
    }
    setEmpty('history-empty', false);
    if (el) el.replaceChildren(...list.map(vm => OrderCard(vm, { onPay: A.onPayOrder })));
}
