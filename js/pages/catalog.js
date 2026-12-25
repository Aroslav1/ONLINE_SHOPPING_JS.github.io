import { Button, FormField, Notification, EmptyState, setEmpty, setText, money } from '../components/base.js';
import { ProductCard } from '../components/shop.js';

let built = false;
let A = null;

export function mount(section, actions) {
    if (built || !section) return;
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Каталог товаров';
    const filters = document.createElement('div');
    filters.classList.add('filters');
    const f1 = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = 'Категории: ';
    const catWrap = document.createElement('span');
    catWrap.id = 'category-buttons';
    f1.append(strong, catWrap);
    const f2 = document.createElement('div');
    f2.append(
        FormField({ id: 'search-input', label: '', placeholder: 'Поиск:' }).querySelector('input'),
        FormField({ id: 'min-price', label: '', type: 'number', placeholder: 'Цена от:' }).querySelector('input'),
        FormField({ id: 'max-price', label: '', type: 'number', placeholder: 'до:' }).querySelector('input'),
        Button({ text: 'Применить', onClick: () => A.onApplyFilters() }),
        Button({ text: 'Сбросить фильтры', variant: 'secondary', onClick: () => A.onResetFilters() })
    );
    const f3 = document.createElement('div');
    f3.append(
        Button({ text: 'По возрастанию цены', onClick: () => A.onSort('asc') }),
        Button({ text: 'По убыванию цены', onClick: () => A.onSort('desc') })
    );
    filters.append(f1, f2, f3);
    const found = document.createElement('p');
    found.textContent = 'Найдено: ';
    const fc = document.createElement('span');
    fc.id = 'found-count';
    fc.textContent = '0';
    found.append(fc);
    const list = document.createElement('div');
    list.id = 'catalog-list';
    const details = document.createElement('div');
    details.classList.add('details-controls');
    const h3 = document.createElement('h3');
    h3.textContent = 'Информация о товаре';
    const detailBlock = document.createElement('div');
    detailBlock.id = 'detail-block';
    detailBlock.classList.add('hidden');
    details.append(h3,
        FormField({ id: 'detail-id', label: 'ID:', type: 'number' }),
        Button({ text: 'Подробнее', onClick: () => A.onShowDetail() }),
        Button({ text: 'Добавить в корзину', onClick: () => A.onAddSelected() }));
    section.append(h2, filters, found, list,
        EmptyState({ id: 'catalog-empty', text: 'Товары не найдены' }),
        details, Notification({ id: 'detail-error' }), detailBlock);
    built = true;
}

export function updateCategories(section, actions, categories, current) {
    mount(section, actions);
    const wrap = document.getElementById('category-buttons');
    if (!wrap) return;
    const items = [{ key: 'all', label: 'Все товары' }].concat(categories.map(c => ({ key: c, label: c })));
    wrap.replaceChildren(...items.map(c => {
        const b = Button({ text: c.label, onClick: () => A.onSelectCategory(c.key) });
        b.dataset.category = c.key;
        if (current === c.key) b.classList.add('active');
        return b;
    }));
}

export function updateCatalog(section, actions, products, count, error) {
    mount(section, actions);
    setText('found-count', count);
    const list = document.getElementById('catalog-list');
    if (!list) return;
    if (error) {
        setEmpty('catalog-empty', false);
        const p = document.createElement('p');
        p.classList.add('error');
        p.textContent = error;
        list.replaceChildren(p);
        return;
    }
    setEmpty('catalog-empty', products.length === 0);
    list.replaceChildren(...products.map(p => ProductCard(p, A.onAddProduct)));
}

export function updateDetail(product, error) {
    const block = document.getElementById('detail-block');
    const err = document.getElementById('detail-error');
    if (!block || !err) return;
    err.classList.add('hidden');
    if (error) {
        block.classList.add('hidden');
        err.textContent = error;
        err.classList.remove('hidden');
        return;
    }
    block.classList.remove('hidden');
    const st = document.createElement('strong');
    st.textContent = product.name;
    const pr = document.createElement('strong');
    pr.textContent = money(product.price);
    block.replaceChildren(st, ' • ID ' + product.id + ' • ' + product.category + ' • ', pr);
}

export function hideDetail() {
    const b = document.getElementById('detail-block');
    if (b) b.classList.add('hidden');
}
