import { Button, FormField, Notification, EmptyState, setEmpty, setNotification, clearNotification, money } from '../components/base.js';
import { BankAccountCard, TransactionRow } from '../components/bank-admin.js';

let built = false;
let A = null;

function opForm(id, inputId, label, onSubmit) {
    const form = document.createElement('form');
    form.id = id;
    form.noValidate = true;
    form.append(FormField({ id: inputId, label: 'Сумма, ₽:', inputmode: 'numeric', placeholder: 'например, 5000' }), Button({ text: label, type: 'submit' }));
    form.addEventListener('submit', e => { e.preventDefault(); onSubmit(); });
    return form;
}

function build(section, actions) {
    A = actions;
    const h2 = document.createElement('h2');
    h2.textContent = 'Банк — учебные счета';
    const guest = document.createElement('div');
    guest.id = 'bank-guest-block';
    const gp = document.createElement('p');
    gp.textContent = 'Банковские операции доступны только после учебного входа.';
    guest.append(gp, Button({ text: 'Перейти ко входу', onClick: () => A.onBankLogin() }));
    const content = document.createElement('div');
    content.id = 'bank-content';
    content.classList.add('hidden');
    const owner = document.createElement('p');
    owner.textContent = 'Владелец счетов: ';
    const oe = document.createElement('span');
    oe.id = 'bank-owner-email';
    owner.append(oe);
    const cards = document.createElement('div');
    cards.classList.add('bank-cards');
    const debitForm = opForm('topup-form', 'topup-amount', 'Пополнить', () => A.onTopUp());
    debitForm.append(Notification({ id: 'topup-error' }));
    cards.append(
        BankAccountCard({ title: 'Debit Account', lines: [{ label: 'Баланс', id: 'bank-debit-balance', value: '0 ₽', sum: true }], form: debitForm }),
        BankAccountCard({
            title: 'Credit Account',
            lines: [
                { label: 'Кредитный лимит', id: 'bank-credit-limit', value: '0 ₽' },
                { label: 'Задолженность', id: 'bank-credit-debt', value: '0 ₽' },
                { label: 'Доступный кредит', id: 'bank-credit-available', value: '0 ₽', sum: true }
            ],
            hint: 'При каждом новом использовании кредита начисляется разовая надбавка 10% (округляется до целого рубля и сразу входит в долг). Это учебная имитация, не реальный банк.'
        })
    );
    const transfers = document.createElement('div');
    transfers.classList.add('bank-transfers');
    const th3 = document.createElement('h3');
    th3.textContent = 'Переводы между счетами';
    const c2d = opForm('credit-to-debit-form', 'credit-to-debit-amount', 'Credit → Debit', () => A.onCreditToDebit());
    c2d.append(Notification({ id: 'credit-to-debit-error' }));
    const d2c = opForm('debit-to-credit-form', 'debit-to-credit-amount', 'Debit → Credit (погасить долг)', () => A.onDebitToCredit());
    d2c.append(Notification({ id: 'debit-to-credit-error' }));
    transfers.append(th3, c2d, d2c);
    const history = document.createElement('div');
    history.classList.add('bank-history');
    const hh3 = document.createElement('h3');
    hh3.textContent = 'История операций';
    const summary = document.createElement('p');
    summary.id = 'bank-tx-summary';
    summary.classList.add('hidden');
    const txlist = document.createElement('div');
    txlist.id = 'bank-tx-list';
    history.append(hh3, summary, txlist, EmptyState({ id: 'bank-tx-empty', text: 'Операций пока нет' }));
    content.append(owner, cards, transfers, history);
    section.append(h2, guest, Notification({ id: 'bank-error-block' }), content);
    built = true;
}

export function updateBank(section, actions, vm) {
    if (!built) build(section, actions);
    clearNotification('bank-error-block');
    document.getElementById('bank-guest-block').classList.toggle('hidden', vm.loggedIn);
    if (!vm.loggedIn) { document.getElementById('bank-content').classList.add('hidden'); return; }
    if (vm.error) {
        document.getElementById('bank-content').classList.add('hidden');
        setNotification('bank-error-block', vm.error);
        return;
    }
    document.getElementById('bank-content').classList.remove('hidden');
    document.getElementById('bank-owner-email').textContent = vm.bank.userEmail;
    document.getElementById('bank-debit-balance').textContent = money(vm.bank.debitBalance);
    document.getElementById('bank-credit-limit').textContent = money(vm.bank.creditLimit);
    document.getElementById('bank-credit-debt').textContent = money(vm.bank.creditDebt);
    document.getElementById('bank-credit-available').textContent = money(vm.available);
    const txs = vm.transactions.slice().sort((a, b) => b.id - a.id);
    setEmpty('bank-tx-empty', txs.length === 0);
    const summary = document.getElementById('bank-tx-summary');
    if (txs.length === 0) summary.classList.add('hidden');
    else {
        summary.classList.remove('hidden');
        summary.textContent = 'Всего операций: ' + txs.length + ' • Проценты всего: ' + money(txs.reduce((s, t) => s + t.interest, 0));
    }
    document.getElementById('bank-tx-list').replaceChildren(...txs.map(TransactionRow));
}
