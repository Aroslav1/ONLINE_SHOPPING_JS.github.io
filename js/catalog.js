import * as store from './store.js';
import { parseAmount, validateName } from './validators.js';

export async function fetchBaseProducts() {
    try {
        const response = await fetch('catalog.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const base = await response.json();
        if (!Array.isArray(base)) throw new Error('некорректный формат catalog.json');
        return { ok: true, base };
    } catch (err) {
        return { ok: false, error: 'Ошибка загрузки catalog.json: ' + err.message };
    }
}

export function findProductAny(id) {
    const cat = store.getCatalog();
    return cat ? cat.products.find(p => p.id === id) : undefined;
}

export function getActiveProducts() {
    const cat = store.getCatalog();
    return cat ? cat.products.filter(p => !p.isArchived) : [];
}

export function getCategories() {
    const cat = store.getCatalog();
    return cat ? cat.categories : [];
}

export function getFilteredCatalog() {
    const s = store.getSession();
    let result = getActiveProducts();
    if (s.currentCategory !== 'all') result = result.filter(p => p.category === s.currentCategory);
    if (s.currentSearch.trim() !== '') {
        const q = s.currentSearch.trim().toLowerCase();
        result = result.filter(p => p.name.toLowerCase().includes(q));
    }
    if (s.currentMinPrice !== null) result = result.filter(p => p.price >= s.currentMinPrice);
    if (s.currentMaxPrice !== null) result = result.filter(p => p.price <= s.currentMaxPrice);
    if (s.currentSort === 'asc') result = result.slice().sort((a, b) => a.price - b.price);
    else if (s.currentSort === 'desc') result = result.slice().sort((a, b) => b.price - a.price);
    return result;
}

export function getCounts() {
    const cat = store.getCatalog();
    if (!cat) return { active: 0, archived: 0, nextProductId: null };
    const active = cat.products.filter(p => !p.isArchived).length;
    return { active, archived: cat.products.length - active, nextProductId: cat.nextProductId };
}

function buildNext(mutator) {
    const cat = store.getCatalog();
    const next = {
        products: cat.products.map(p => ({ ...p })),
        categories: cat.categories.slice(),
        nextProductId: cat.nextProductId
    };
    const err = mutator(next);
    if (err) return { ok: false, error: err };
    return { ok: true, state: next };
}

function validateProductFields(nameRaw, category, priceRaw) {
    const name = validateName(nameRaw, 2);
    if (!name.ok) return { ok: false, error: 'Название: ' + name.error };
    if (!getCategories().includes(category)) return { ok: false, error: 'Выберите существующую категорию.' };
    const price = parseAmount(priceRaw);
    if (!price.ok) return { ok: false, error: 'Цена: ' + price.error };
    return { ok: true, name: name.value, category, price: price.value };
}

export function createProduct(nameRaw, category, priceRaw) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const v = validateProductFields(nameRaw, category, priceRaw);
    if (!v.ok) return v;
    const newId = store.getCatalog().nextProductId;
    const result = buildNext(next => {
        next.products.push({ id: next.nextProductId, name: v.name, category: v.category, price: v.price, isArchived: false });
        next.nextProductId += 1;
        return null;
    });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    return { ok: true, id: newId, name: v.name, price: v.price };
}

export function editProduct(id, nameRaw, category, priceRaw) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const v = validateProductFields(nameRaw, category, priceRaw);
    if (!v.ok) return v;
    const result = buildNext(next => {
        const p = next.products.find(p => p.id === id);
        if (!p) return `Товар с ID ${id} не найден. Изменения не выполнены.`;
        p.name = v.name;
        p.category = v.category;
        p.price = v.price;
        return null;
    });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    const inCart = store.getCart().some(i => i.productId === id);
    return { ok: true, id, price: v.price, inCart };
}

export function setArchived(id, archive) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const result = buildNext(next => {
        const p = next.products.find(p => p.id === id);
        if (!p) return `Товар с ID ${id} не найден.`;
        p.isArchived = archive;
        return null;
    });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    const inCart = store.getCart().some(i => i.productId === id);
    return { ok: true, id, archive, inCart };
}

export function deleteProduct(id) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const p = findProductAny(id);
    if (!p) return { ok: false, error: `Товар с ID ${id} не найден.` };
    const inCart = store.getCart().some(i => i.productId === id);
    const inOrders = store.getOrders().some(o => o.items.some(i => i.productId === id));
    if (inCart || inOrders) {
        const where = inCart && inOrders ? 'корзине и заказах' : (inOrders ? 'заказах' : 'корзине');
        return { ok: false, error: `Товар ID ${id} упоминается в ${where} (включая неоплаченные заказы). Удаление запрещено — используйте архив.` };
    }
    const result = buildNext(next => {
        next.products = next.products.filter(p => p.id !== id);
        return null;
    });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    return { ok: true, id };
}

function isDuplicateCategory(name, exclude = null) {
    return getCategories().some(c => c !== exclude && c.toLowerCase() === name.toLowerCase());
}

export function addCategory(nameRaw) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const v = validateName(nameRaw, 2);
    if (!v.ok) return { ok: false, error: 'Название категории: ' + v.error };
    if (isDuplicateCategory(v.value)) return { ok: false, error: `Категория «${v.value}» уже существует (дубли без учёта регистра запрещены).` };
    const result = buildNext(next => { next.categories.push(v.value); return null; });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    return { ok: true, name: v.value, count: getCategories().length };
}

export function renameCategory(oldName, newNameRaw) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const v = validateName(newNameRaw, 2);
    if (!v.ok) return { ok: false, error: 'Название категории: ' + v.error };
    if (!getCategories().includes(oldName)) return { ok: false, error: 'Исходная категория не найдена.' };
    if (isDuplicateCategory(v.value, oldName)) return { ok: false, error: `Категория «${v.value}» уже существует.` };
    const result = buildNext(next => {
        next.categories = next.categories.map(c => c === oldName ? v.value : c);
        next.products.forEach(p => { if (p.category === oldName) p.category = v.value; });
        return null;
    });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    return { ok: true, oldName, newName: v.value };
}

export function deleteCategory(name) {
    const access = store.checkAdminAccess();
    if (!access.ok) return access;
    if (!store.getCatalog() || store.getErrors().catalog) return { ok: false, error: store.getErrors().catalog || 'Каталог не загружен.' };
    const used = store.getCatalog().products.some(p => p.category === name);
    if (used) return { ok: false, error: `Категория «${name}» содержит товары (включая архивные). Удаление запрещено.` };
    const result = buildNext(next => { next.categories = next.categories.filter(c => c !== name); return null; });
    if (!result.ok) return result;
    const c = store.commitCatalog(result.state);
    if (!c.ok) return c;
    return { ok: true, name, count: getCategories().length };
}

export function getCategoryProductCount(name) {
    const cat = store.getCatalog();
    return cat ? cat.products.filter(p => p.category === name).length : 0;
}
