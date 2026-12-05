
const denominations = [
    100000, 50000, 20000, 10000,
    5000, 2000, 1000, 500, 200, 100
];

let accounts = JSON.parse(
    localStorage.getItem("finoraAccounts")
) || [];

let savings = Number(
    localStorage.getItem("finoraSavings") || 0
);

let transactions = JSON.parse(
    localStorage.getItem("finoraTransactions")
) || [];

function rupiah(number) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(number);
}

function saveData() {
    localStorage.setItem("finoraAccounts", JSON.stringify(accounts));
    localStorage.setItem("finoraSavings", savings);
    localStorage.setItem("finoraTransactions", JSON.stringify(transactions));
}

// PROFILE
function saveName() {
    const name = document.getElementById("nameInput").value.trim();

    if (!name) return alert("Masukkan nama terlebih dahulu.");

    localStorage.setItem("finoraName", name);
    showName();
}

function showName() {
    const name = localStorage.getItem("finoraName") || "Pengguna";

    document.getElementById("userName").textContent = name;
    document.getElementById("nameInput").value =
        localStorage.getItem("finoraName") || "";
}

// ADD ACCOUNT
document.getElementById("accountForm").addEventListener("submit", e => {
    e.preventDefault();

    const type = document.getElementById("accountType").value;
    const name = document.getElementById("accountName").value.trim();
    const amount = Number(document.getElementById("accountAmount").value);

    if (!name || !Number.isSafeInteger(amount) || amount < 0) {
        return alert("Masukkan data akun dengan benar.");
    }

    accounts.push({
        id: crypto.randomUUID(),
        type,
        name,
        balance: amount
    });

    saveData();
    e.target.reset();
    updateDashboard();
});

// ACCOUNT DISPLAY

function renderAccounts() {
    const list = document.getElementById("accountList");
    list.innerHTML = "";

    accounts.forEach(account => {
        const card = document.createElement("div");
        card.className = "account-card";

        const type = document.createElement("p");
        type.className = "account-type";
        type.textContent = account.type;

        const name = document.createElement("h3");
        name.textContent = account.name;

        const balance = document.createElement("strong");
        balance.textContent = rupiah(account.balance);

        const actions = document.createElement("div");
        actions.className = "account-actions";

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.className = "edit-btn";

        edit.addEventListener("click", () => {
            editAccount(account.id);
        });

        const remove = document.createElement("button");
        remove.textContent = "Hapus";
        remove.className = "delete-btn";

        remove.addEventListener("click", () => {
            deleteAccount(account.id);
        });

        actions.append(edit, remove);
        card.append(type, name, balance, actions);
        list.appendChild(card);
    });

    if (accounts.length === 0) {
        list.textContent = "Belum ada dompet.";
    }
}

// EDIT ACCOUNT
function editAccount(id) {
    const account = accounts.find(a => a.id === id);

    if (!account) return;

    const newName = prompt(
        "Masukkan nama akun baru:",
        account.name
    );

    if (newName === null) return;

    if (!newName.trim()) {
        alert("Nama akun tidak boleh kosong.");
        return;
    }

    const newBalance = prompt(
        "Masukkan saldo terbaru:",
        account.balance
    );

    if (newBalance === null) return;

    const balance = Number(newBalance);

    if (!Number.isSafeInteger(balance) || balance < 0) {
        alert("Nominal saldo tidak valid.");
        return;
    }

    account.name = newName.trim();
    account.balance = balance;

    saveData();
    updateDashboard();

    alert("Akun berhasil diperbarui!");
}

// DELETE ACCOUNT
function deleteAccount(id) {
    const account = accounts.find(a => a.id === id);

    if (!account) return;

    if (account.balance !== 0) {
        alert(
            "Saldo akun harus dipindahkan atau dihabiskan sebelum akun dihapus."
        );
        return;
    }

    const confirmation = confirm(
        "Yakin ingin menghapus akun " + account.name + "?"
    );

    if (!confirmation) return;

    accounts = accounts.filter(a => a.id !== id);

    saveData();
    updateDashboard();
}


// UPDATE DROPDOWNS
function updateAccountOptions() {
    const selectors = [
        document.getElementById("savingAccount"),
        document.getElementById("transactionAccount")
    ];

    selectors.forEach(select => {
        const oldValue = select.value;
        select.innerHTML = "";

        accounts.forEach(account => {
            const option = document.createElement("option");
            option.value = account.id;
            option.textContent = `${account.name} (${rupiah(account.balance)})`;
            select.appendChild(option);
        });

        if (accounts.some(a => a.id === oldValue)) {
            select.value = oldValue;
        }
    });
}

// DASHBOARD
function updateDashboard() {
    const available = accounts.reduce(
        (sum, account) => sum + account.balance, 0
    );

    document.getElementById("availableBalance").textContent =
        rupiah(available);

    document.getElementById("savingBalance").textContent =
        rupiah(savings);

    document.getElementById("totalBalance").textContent =
        rupiah(available + savings);

    renderAccounts();
    updateAccountOptions();
    renderTransactions();
}

// SAVINGS
document.getElementById("savingForm").addEventListener("submit", e => {
    e.preventDefault();

    const action = document.getElementById("savingAction").value;
    const accountId = document.getElementById("savingAccount").value;
    const amount = Number(document.getElementById("savingAmount").value);

    const account = accounts.find(a => a.id === accountId);

    if (!account || !Number.isSafeInteger(amount) || amount <= 0) {
        return alert("Masukkan nominal dan akun yang valid.");
    }

    if (action === "deposit") {
        if (account.balance < amount) {
            return alert("Saldo dompet tidak mencukupi.");
        }

        account.balance -= amount;
        savings += amount;
    } else {
        if (savings < amount) {
            return alert("Tabungan tidak mencukupi.");
        }

        savings -= amount;
        account.balance += amount;
    }

    transactions.unshift({
        description: action === "deposit"
            ? "Menabung"
            : "Penarikan tabungan",
        amount,
        type: action === "deposit" ? "saving" : "withdraw",
        account: account.name,
        category: "Transfer tabungan",
        date: new Date().toLocaleDateString("id-ID")
    });

    saveData();
    e.target.reset();
    updateDashboard();
});

// NEW TRANSACTION
document.getElementById("transactionForm").addEventListener("submit", e => {
    e.preventDefault();

    const description = document.getElementById("description").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const accountId = document.getElementById("transactionAccount").value;
    const category = document.getElementById("category").value;

    const account = accounts.find(a => a.id === accountId);

    if (!description || !account ||
        !Number.isSafeInteger(amount) || amount <= 0) {
        return alert("Periksa data transaksi kamu.");
    }

    if (type === "expense" && account.balance < amount) {
        return alert("Saldo di akun ini tidak mencukupi.");
    }

    if (type === "income") {
        account.balance += amount;
    } else {
        account.balance -= amount;
    }

    transactions.unshift({
        description,
        amount,
        type,
        account: account.name,
        category,
        date: new Date().toLocaleDateString("id-ID")
    });

    saveData();
    e.target.reset();
    updateDashboard();
});

// TRANSACTION HISTORY
function renderTransactions() {
    const list = document.getElementById("transactionList");
    list.innerHTML = "";

    if (!transactions.length) {
        list.textContent = "Belum ada transaksi.";
        return;
    }

    transactions.forEach(t => {
        const item = document.createElement("div");
        item.className = "transaction-item";

        const info = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = t.description;

        const detail = document.createElement("small");
        detail.textContent =
            `${t.account} • ${t.category} • ${t.date}`;

        info.append(name, detail);

        const amount = document.createElement("strong");

        if (t.type === "income") {
            amount.className = "positive";
            amount.textContent = "+ " + rupiah(t.amount);
        } else if (t.type === "expense") {
            amount.className = "negative";
            amount.textContent = "- " + rupiah(t.amount);
        } else {
            amount.className = "positive";
            amount.textContent = rupiah(t.amount);
        }

        item.append(info, amount);
        list.appendChild(item);
    });
}

// CASH CALCULATOR
const moneyInputs = document.getElementById("moneyInputs");

denominations.forEach(value => {
    const row = document.createElement("div");
    row.className = "cash-row";

    const label = document.createElement("label");
    label.textContent = rupiah(value);

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "1";
    input.placeholder = "0";

    input.value = localStorage.getItem("cash_" + value) || "0";

    input.addEventListener("input", () => {
        if (input.value !== "" &&
            (!Number.isSafeInteger(Number(input.value)) ||
             Number(input.value) < 0)) {
            input.value = "0";
        }

        localStorage.setItem("cash_" + value, input.value || "0");
        calculateCash();
    });

    row.append(label, input);
    moneyInputs.appendChild(row);
});

function calculateCash() {
    let total = 0;
    let sheets = 0;

    denominations.forEach(value => {
        const quantity = Number(
            localStorage.getItem("cash_" + value) || 0
        );

        total += value * quantity;
        sheets += quantity;
    });

    document.getElementById("cashTotal").textContent = rupiah(total);
    document.getElementById("totalSheets").textContent =
        sheets + " lembar";
}
// PROFILE EDIT FIX
window.editName = function() {
    const editor = document.getElementById("profileEditor");
    const input = document.getElementById("nameInput");

    if (!editor || !input) {
        console.error("Elemen profil tidak ditemukan!");
        return;
    }

    editor.hidden = false;
    input.focus();
};

// INITIALIZE
showName();
calculateCash();
updateDashboard();
