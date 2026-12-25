import { EmptyState, setEmpty } from '../components/base.js';
import { OrderCard } from '../components/shop.js';

let built = false;
let A = null;

function build(section, actions) {
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'История заказов';
    const list = document.createElement('div');
    list.id = 'history-list';
    section.append(h2, list, EmptyState({ id: 'history-empty', text: 'У вас пока нет заказов' }));
    built = true;
}

export function updateHistory(section, actions, list, loggedIn) {
    if (!built) build(section, actions);
    const el = document.getElementById('history-list');
    if (!loggedIn) {
        setEmpty('history-empty', true, 'Войдите, чтобы просмотреть историю.');
        el.replaceChildren();
        return;
    }
    if (list.length === 0) {
        setEmpty('history-empty', true, 'У вас пока нет заказов');
        el.replaceChildren();
        return;
    }
    setEmpty('history-empty', false);
    el.replaceChildren(...list.map(vm => OrderCard(vm, { onPay: A.onPayOrder })));
}
