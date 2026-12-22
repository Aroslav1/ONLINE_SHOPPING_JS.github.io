// ТЗ №7: учебная регистрация, вход, выход, временное состояние доступа, Google.
// Импортирует store, validators, constants. НЕ импортирует bank (инициализацию банка вызывает main).

import * as store from './store.js';
import { validateName, isValidEmail } from './validators.js';
import { GOOGLE_CLIENT_ID } from './constants.js';

export function register(nameRaw, emailRaw) {
    const name = validateName(nameRaw, 2);
    if (!name.ok) return { ok: false, error: 'Имя должно содержать не менее 2 символов.' };
    const email = String(emailRaw).trim().toLowerCase();
    if (!email || !isValidEmail(email)) return { ok: false, error: 'Введите корректный email.' };
    if (store.getProfile() !== null) return { ok: false, error: 'Профиль уже создан. Пожалуйста, войдите.' };
    const s = store.setProfile({ name: name.value, email });
    if (!s.ok) return s;
    store.setLoggedIn(true);
    return { ok: true, name: name.value };
}

export function login(emailRaw) {
    const email = String(emailRaw).trim().toLowerCase();
    if (!email) return { ok: false, error: 'Введите email.' };
    const profile = store.getProfile();
    if (!profile) return { ok: false, error: 'Профиль не найден. Зарегистрируйтесь.' };
    if (email !== profile.email) return { ok: false, error: 'Профиль не найден.' };
    store.setLoggedIn(true);
    return { ok: true, name: profile.name };
}

export function logout() {
    const profile = store.getProfile();
    if (profile && profile.authProvider === 'google' &&
        window.google && google.accounts && google.accounts.id) {
        google.accounts.id.disableAutoSelect();
    }
    store.resetSessionAccess(); // сбрасывает isLoggedIn и isAdmin
    return { ok: true };
}

export function toggleAdmin() {
    if (!store.isLoggedIn() || !store.getProfile()) {
        return { ok: false, error: 'Админ-режим доступен только после учебного входа.' };
    }
    store.setAdmin(!store.isAdmin());
    return { ok: true, isAdmin: store.isAdmin() };
}

// ----- Google Identity Services -----
function decodeJwtPayload(jwt) {
    const base64Url = jwt.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
    const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
}

// onLogin — колбэк из main (после входа: инициализация банка + перерисовка).
// onError — колбэк для вывода ошибки в блок google-auth-error.
export function initGoogle(onLogin, onError) {
    const btnEl = document.getElementById('google-btn');

    function handleCredential(response) {
        try {
            if (!response || !response.credential) throw new Error('Google не вернул ID-токен.');
            const payload = decodeJwtPayload(response.credential);
            // Учебный frontend без backend: подпись токена обязан проверять сервер!
            const validIssuer = payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
            if (!validIssuer) throw new Error('Неверный издатель токена.');
            if (payload.aud !== GOOGLE_CLIENT_ID) throw new Error('Токен выдан для другого приложения.');
            if (!payload.exp || payload.exp * 1000 < Date.now()) throw new Error('Токен истёк, попробуйте ещё раз.');
            if (!payload.email || !payload.email_verified) throw new Error('Email аккаунта Google не подтверждён.');
            const email = payload.email.trim().toLowerCase();
            const prev = store.getProfile();
            const isNewUser = !prev || prev.email !== email;
            const s = store.setProfile({
                name: payload.name || payload.given_name || email.split('@')[0],
                email,
                picture: payload.picture || null,
                googleId: payload.sub,
                authProvider: 'google'
            });
            if (!s.ok) { onError(s.error); return; }
            store.setLoggedIn(true);
            onLogin(isNewUser);
        } catch (err) {
            onError('Ошибка входа через Google: ' + err.message);
        }
    }

    if (location.protocol === 'file:') {
        onError('Вход через Google работает только через http(s). Запустите Live Server или python -m http.server.');
        return;
    }
    let attempts = 0;
    const timer = setInterval(() => {
        attempts += 1;
        if (window.google && google.accounts && google.accounts.id) {
            clearInterval(timer);
            try {
                google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: handleCredential,
                    auto_select: false,
                    cancel_on_tap_outside: true
                });
                google.accounts.id.renderButton(btnEl, {
                    type: 'standard', theme: 'outline', size: 'large', text: 'signin_with',
                    shape: 'rectangular', logo_alignment: 'left', width: 260, locale: 'ru'
                });
            } catch (err) {
                onError('Не удалось инициализировать Google Sign-In: ' + err.message);
            }
        } else if (attempts >= 50) {
            clearInterval(timer);
            onError('Не удалось загрузить Google Sign-In. Проверьте интернет или блокировщик рекламы.');
        }
    }, 200);
}
