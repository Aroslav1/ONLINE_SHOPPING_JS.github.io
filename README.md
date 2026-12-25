# Online Shopping v9.0 — ТЗ №9 (Component-Based Architecture)

Интерфейс собран из переиспользуемых функций-компонентов (js/components + js/pages).
Логика ТЗ1–6, ES-модули ТЗ7 и дизайн-система ТЗ8 сохранены; шесть ключей совместимы.

## Запуск
Live Server / python -m http.server. Точка входа JS: js/main.js (type="module"); CSS: styles/main.css.

## Учебный email
student@example.com ← ЗАМЕНИ на свой.

## Дерево
index.html (оболочка: header/main/footer контейнеры)
styles/ (ТЗ8, без изменений + варианты кнопок)
js/ main.js ui.js components/{base,shop,bank-admin,shell}.js pages/{catalog,cart,account,orders,bank,admin,analytics}.js
    constants validators storage store catalog cart account orders bank admin analytics (без изменений)
catalog.json (fetch только при первом запуске)

## Направление зависимостей
main → ui → pages → components → (base/constants/validators). Компоненты и pages не импортируют main и модули записи данных. Функциональные модули не импортируют UI. Циклов нет.

## Контракты компонентов (данные → результат / действие)
Button{text,variant,type,disabled,onClick}→кнопка; catalog,cart,forms,admin,bank,nav.
StatusBadge{text,kind}→метка; orders,admin,cart(архив).
Notification{id,type,text}→сообщение; ошибки форм/банка/админки + глобальный toast.
EmptyState{id,text}→пустое состояние; catalog,cart,history,bank,admin,analytics.
FormField{id,label,type,value,...}→поле с подписью; account,checkout,bank,admin.
ProductCard(p,onAdd)→карточка+кнопка, передаёт productId; catalog.
CartItem({item,product},{onPlus,onMinus,onRemove})→строка корзины; cart.
CartSummary(totals,{onClear,onCheckout})→итоги+кнопки; cart.
OrderCard(vm,{onPay,onStageApply,admin})→карточка заказа; history и admin-orders.
BankAccountCard{title,lines,form,hint}→карточка счёта; Debit и Credit.
TransactionRow(tx)→строка истории; bank.
AdminProductRow(p,{onEdit,onArchive,onRestore,onDelete})→строка таблицы; admin.
MetricCard{id,label,value}→показатель; analytics (8 штук).
Header/Navigation/Footer→оболочка; один экземпляр.

## Правила обновления
Постоянные контейнеры и навигация: слушатели один раз (ui.init / build). Новые узлы: слушатели при создании.
Списки обновляются replaceChildren(); формы не пересоздаются при render (фокус и ввод сохраняются).
Пользовательские строки выводятся textContent (К15). Два вызова компонента = два независимых узла (К5/К6).

## Обоснованные исключения
.hidden !important (служебное скрытие, ТЗ8). Подтверждение удаления — window.confirm (ТЗ5).# Online Shopping v8.0 — ТЗ №8 (CSS Refactoring & Design System)

CSS-рефакторинг v7.0: оформление разделено по назначению, введены дизайн-токены и
единые семейства элементов, все разделы адаптированы под 375/768/1440 px.
Логика, данные и ES-модули ТЗ №7 не изменены; шесть ключей localStorage совместимы.

## Запуск
Live Server (`http://127.0.0.1:5500`) или `python -m http.server 8080`.
Точка входа JS: `js/main.js` (type="module"). Точка входа CSS: `styles/main.css`.
Старый style.css НЕ подключён (резерв в backup_v7/).

## Учебный email
student@example.com ← ЗАМЕНИ на свой.

## Дерево
index.html
styles/ main.css tokens.css base.css layout.css components.css pages.css responsive.css utilities.css
js/ main constants validators storage store catalog cart account orders bank admin analytics ui
catalog.json (стартовые 9 товаров, fetch только при первом запуске)
backup_v7/ style.css script.js admin.js (резерв, не подключены)

## Порядок подключения CSS (styles/main.css)
tokens → base → layout → components → pages → responsive → utilities.
Все @import в начале файла; пути относительны styles/.

## Токены (styles/tokens.css)
Цвета: primary/bg/surface/text/border/success/danger/warning/info/accent/nav/disabled/focus/panel…
Типографика: font-family, размеры sm/base/md/lg/h1/h2.
Отступы: space-xs/sm/md/lg/xl. Форма: radius-xs/sm/md, container-max, shadow-card, focus-width.
Изменение токена меняет все элементы роли (проверка С5).

## Правила имён
Существующие классы-роли сохранены (catalog-item, cart-item, order-card, bank-tx, stat-card,
order-status paid/unpaid, stage-badge, error, message, hidden, active…).
Общее правило карточки одно (групповой селектор в components.css), различия — в pages.css.
ID, data-* и классы, используемые ui.js, не переименовывались; JS не изменялся.

## Карта переноса селекторов (старый style.css → новый файл)
* / body(шрифт,цвет) / h1-h3 / hr / img / :focus-visible → base.css
body(контейнер) / section / .main-nav / .nav-meta / .filters>div / #catalog-list /
.bank-cards / .stats-grid / .table-scroll → layout.css
button(+hover,disabled) / .nav-btn / .admin-nav / .pay-order-btn /
button[data-category].active / input,select / .form-group / карточки(группа) /
.cart-item .controls / .admin-table(+row-archived) / .order-status(+unpaid) /
.order-payment / .stage-badge / .cart-unavailable / .error / .message / .avatar → components.css
.price / #detail-block / .details-controls / .cart-summary / #cart-total /
#checkout-form-block / #checkout-summary / .order-header/items/total / .bank-sum /
.bank-hint / .bank-transfers / .bank-history / #bank-tx-summary / .tx-type / .tx-meta /
.stage-controls / .stat-card strong / #google-btn → pages.css
медиа-пороги 768/1024/1280 и мобильные правки → responsive.css
.hidden(!important) / input.short-input → utilities.css

## Обоснованные исключения
1) .hidden !important — согласованное служебное скрытие (иначе flex/grid покажет закрытые панели).
2) input.short-input — побеждает порядком загрузки при равной специфичности, без !important.
Inline-стилей нет; иных !important нет.

## Доступ
Скрытие — только визуальное; проверки входа/isAdmin остаются в JS (store/catalog/bank/admin).
