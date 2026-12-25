import { Button, FormField, Notification, EmptyState, setEmpty, setText } from '../components/base.js';

let built = false;
let A = null;

export function mount(section, actions) {
    if (built || !section) return;
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Личный кабинет';
    const guest = document.createElement('div');
    guest.id = 'guest-block';
    const rh3 = document.createElement('h3');
    rh3.textContent = 'Регистрация';
    const rform = document.createElement('form');
    rform.id = 'register-form';
    rform.noValidate = true;
    rform.append(FormField({ id: 'reg-name', label: 'Имя:' }), FormField({ id: 'reg-email', label: 'Email:', type: 'email' }), Button({ text: 'Зарегистрироваться', type: 'submit' }));
    rform.addEventListener('submit', e => { e.preventDefault(); A.onRegister(); });
    const lh3 = document.createElement('h3');
    lh3.textContent = 'Вход';
    const lform = document.createElement('form');
    lform.id = 'login-form';
    lform.noValidate = true;
    lform.append(FormField({ id: 'login-email', label: 'Email:', type: 'email' }), Button({ text: 'Войти', type: 'submit' }));
    lform.addEventListener('submit', e => { e.preventDefault(); A.onLogin(); });
    const gh3 = document.createElement('h3');
    gh3.textContent = 'Вход через Google';
    const gbtn = document.createElement('div');
    gbtn.id = 'google-btn';
    guest.append(rh3, rform, Notification({ id: 'register-error' }), document.createElement('hr'),
        lh3, lform, Notification({ id: 'login-error' }), document.createElement('hr'),
        gh3, gbtn, Notification({ id: 'google-auth-error' }));
    const user = document.createElement('div');
    user.id = 'user-block';
    user.classList.add('hidden');
    const avatar = document.createElement('img');
    avatar.id = 'account-avatar';
    avatar.classList.add('avatar', 'hidden');
    avatar.alt = 'Аватар';
    avatar.referrerPolicy = 'no-referrer';
    const mk = (label, id) => {
        const p = document.createElement('p');
        const st = document.createElement('strong');
        st.textContent = label + ': ';
        const sp = document.createElement('span');
        sp.id = id;
        p.append(st, sp);
        return p;
    };
    const bankBtn = Button({ text: 'Банк', onClick: () => A.onAccountBank() });
    bankBtn.id = 'account-bank-btn';
    const adminBtn = Button({ text: 'Режим администратора', onClick: () => A.onToggleAdmin() });
    adminBtn.id = 'admin-mode-btn';
    const logoutBtn = Button({ text: 'Выйти', variant: 'secondary', onClick: () => A.onLogout() });
    logoutBtn.id = 'logout-btn';
    user.append(avatar, mk('Имя', 'account-name'), mk('Email', 'account-email'), mk('Заказов', 'account-orders-count'),
        EmptyState({ id: 'account-no-orders', text: 'У вас пока нет заказов' }), bankBtn, adminBtn, logoutBtn);
    section.append(h2, guest, user);
    built = true;
}

export function updateAccount(section, actions, vm) {
    mount(section, actions);
    const g = document.getElementById('guest-block');
    const u = document.getElementById('user-block');
    if (g) g.classList.toggle('hidden', vm.loggedIn);
    if (u) u.classList.toggle('hidden', !vm.loggedIn);
    if (!vm.loggedIn) return;
    setText('account-name', vm.profile.name);
    setText('account-email', vm.profile.email);
    const avatar = document.getElementById('account-avatar');
    if (avatar) {
        if (vm.profile.picture) { avatar.src = vm.profile.picture; avatar.classList.remove('hidden'); }
        else { avatar.removeAttribute('src'); avatar.classList.add('hidden'); }
    }
    setText('account-orders-count', vm.ordersCount);
    setEmpty('account-no-orders', vm.ordersCount === 0);
}
