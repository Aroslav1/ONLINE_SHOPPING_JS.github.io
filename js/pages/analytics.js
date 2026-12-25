import { Notification, EmptyState, setEmpty, setNotification, clearNotification, money } from '../components/base.js';
import { MetricCard } from '../components/bank-admin.js';
import { formatMoney2 } from '../validators.js';

let built = false;

export function mount(section) {
    if (built || !section) return;
    const h2 = document.createElement('h2');
    h2.textContent = 'Админ • Аналитика (за всё время)';
    const content = document.createElement('div');
    content.id = 'analytics-content';
    const grid = document.createElement('div');
    grid.classList.add('stats-grid');
    grid.id = 'stats-grid';
    const h3 = document.createElement('h3');
    h3.textContent = 'Популярные товары (топ-5 по снимкам оплаченных заказов)';
    const top = document.createElement('div');
    top.id = 'analytics-top';
    const hint = document.createElement('p');
    hint.classList.add('bank-hint');
    hint.textContent = 'Считаются только оплаченные заказы по сохранённым снимкам items. Пополнения, переводы, погашения и проценты Credit в продажи не входят.';
    content.append(grid, h3, top, EmptyState({ id: 'analytics-no-sales', text: 'Продаж пока нет' }), hint);
    section.append(h2, Notification({ id: 'analytics-error' }), content);
    built = true;
}

export function updateAnalytics(section, result) {
    mount(section);
    clearNotification('analytics-error');
    const content = document.getElementById('analytics-content');
    if (!content) return;
    if (!result.ok) {
        content.classList.add('hidden');
        setNotification('analytics-error', 'Аналитика недоступна: ' + result.error);
        return;
    }
    content.classList.remove('hidden');
    const a = result;
    const grid = document.getElementById('stats-grid');
    if (grid) grid.replaceChildren(
        MetricCard({ id: 'stat-active', label: 'Активные товары', value: a.active }),
        MetricCard({ id: 'stat-archived', label: 'Архивные товары', value: a.archived }),
        MetricCard({ id: 'stat-total', label: 'Всего заказов', value: a.totalOrders }),
        MetricCard({ id: 'stat-paid', label: 'Оплаченные', value: a.paidCount }),
        MetricCard({ id: 'stat-unpaid', label: 'Неоплаченные', value: a.unpaidCount }),
        MetricCard({ id: 'stat-revenue', label: 'Сумма продаж', value: money(a.revenue) }),
        MetricCard({ id: 'stat-avg', label: 'Средний чек', value: formatMoney2(a.avg) + ' ₽' }),
        MetricCard({ id: 'stat-units', label: 'Продано единиц', value: a.units })
    );
    const top = document.getElementById('analytics-top');
    if (a.paidCount === 0) { setEmpty('analytics-no-sales', true); if (top) top.replaceChildren(); return; }
    setEmpty('analytics-no-sales', false);
    if (top) top.replaceChildren(...a.top.map((t, idx) => {
        const div = document.createElement('div');
        div.classList.add('top-item');
        const st = document.createElement('strong');
        st.textContent = (idx + 1) + '. ID ' + t.id;
        const q = document.createElement('strong');
        q.textContent = t.qty + ' шт.';
        div.append(st, ' — ' + t.name + ' • продано: ', q);
        return div;
    }));
}
