import { Button, money } from './base.js';
import { TX_LABELS } from '../constants.js';

export function BankAccountCard({ title, lines = [], form = null, hint = null }) {
    const card = document.createElement('div');
    card.classList.add('bank-card');
    const h = document.createElement('h3');
    h.textContent = title;
    card.append(h);
    lines.forEach(l => {
        const p = document.createElement('p');
        p.textContent = l.label + ': ';
        const st = document.createElement('strong');
        if (l.id) st.id = l.id;
        if (l.sum) st.classList.add('bank-sum');
        st.textContent = l.value;
        p.append(st);
        card.append(p);
    });
    if (form) card.append(form);
    if (hint) {
        const p = document.createElement('p');
        p.classList.add('bank-hint');
        p.textContent = hint;
        card.append(p);
    }
    return card;
}

export function TransactionRow(t) {
    const row = document.createElement('div');
    row.classList.add('bank-tx');
    const head = document.createElement('span');
    head.classList.add('tx-type');
    head.textContent = '№' + t.id + ' ' + t.type;
    row.append(head, ' — ' + (TX_LABELS[t.type] || t.type), document.createElement('br'));
    const sum = document.createElement('strong');
    sum.textContent = money(t.amount);
    row.append('Сумма: ', sum, ' • Проценты: ' + money(t.interest));
    if (t.orderId !== null) row.append(' • заказ №' + t.orderId);
    const meta = document.createElement('div');
    meta.classList.add('tx-meta');
    meta.textContent = new Date(t.createdAt).toLocaleString('ru-RU') + ' • Debit после: ' + money(t.debitAfter) + ' • Долг после: ' + money(t.debtAfter);
    row.append(meta);
    return row;
}

export function AdminProductRow(p, { onEdit, onArchive, onRestore, onDelete }) {
    const tr = document.createElement('tr');
    if (p.isArchived) tr.classList.add('row-archived');
    const td = v => { const c = document.createElement('td'); c.textContent = v; return c; };
    const actions = document.createElement('td');
    actions.append(
        Button({ text: 'Изменить', onClick: () => onEdit(p.id) }),
        p.isArchived
            ? Button({ text: 'Восстановить', onClick: () => onRestore(p.id) })
            : Button({ text: 'Архив', onClick: () => onArchive(p.id) }),
        Button({ text: 'Удалить', variant: 'danger', onClick: () => onDelete(p.id) })
    );
    tr.append(td(p.id), td(p.name), td(p.category), td(money(p.price)), td(p.isArchived ? 'АРХИВ' : 'активен'), actions);
    return tr;
}

export function MetricCard({ id, label, value }) {
    const card = document.createElement('div');
    card.classList.add('stat-card');
    card.textContent = label;
    const st = document.createElement('strong');
    if (id) st.id = id;
    st.textContent = value;
    card.append(st);
    return card;
}
