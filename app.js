const STORAGE_KEY = "budget_monitor_data_v2";
const STORAGE_FALLBACK_KEY = "budget_monitor_data_fallback_v2";
const OUNCE_TO_GRAM = 31.1034768;
const DB_JSON_PATH = "./db.json";

const defaultData = {
  transactions: [],
  settings: {
    weeklyExpenseLimit: 0,
    goldPricePerGramIdr: 0,
    goldPriceUpdatedAt: "",
    firestoreSync: {
      enabled: true,
      apiKey: "AIzaSyAErMqf2_S1-E1V0lHLKVzx0ETkvhs7srw",
      authDomain: "budget-c714b.firebaseapp.com",
      projectId: "budget-c714b",
      storageBucket: "budget-c714b.firebasestorage.app",
      messagingSenderId: "1018419587748",
      appId: "1:1018419587748:web:f2b1e85c334d62cee95431",
      collection: "budgetMonitor",
      docId: "main",
    },
  },
  assets: {
    bankA: 0,
    bankB: 0,
    bankC: 0,
    bankD: 0,
    cash: 0,
    emasGram: 0,
    reksadana: 0,
    sbn: 0,
  },
};

const activeStorage = getActiveStorage();
let hasShownStorageWarning = false;
let appData = loadData();
let dbFileHandle = null;
let firestoreDb = null;
let firestoreSignature = "";
let firestoreSyncInProgress = false;

const elements = {
  navButtons: document.querySelectorAll(".nav-btn"),
  tabs: document.querySelectorAll(".tab-content"),

  expenseForm: document.getElementById("expense-form"),
  expenseDate: document.getElementById("expense-date"),
  expenseAmount: document.getElementById("expense-amount"),
  expenseSource: document.getElementById("expense-source"),
  expenseCategory: document.getElementById("expense-category"),
  expenseNotes: document.getElementById("expense-notes"),

  weeklyBudgetForm: document.getElementById("weekly-budget-form"),
  weeklyBudgetLimit: document.getElementById("weekly-budget-limit"),
  weeklyBudgetStatus: document.getElementById("weekly-budget-status"),

  transactionList: document.getElementById("transaction-list"),
  clearTransactions: document.getElementById("clear-transactions"),

  expenseMonthTotal: document.getElementById("expense-month-total"),
  incomeMonthTotal: document.getElementById("income-month-total"),
  monthTransactionCount: document.getElementById("month-transaction-count"),
  heroIncome: document.getElementById("hero-income"),
  heroExpense: document.getElementById("hero-expense"),
  heroNet: document.getElementById("hero-net"),
  headerMasterTotal: document.getElementById("header-master-total"),

  asetBankA: document.getElementById("aset-bank-a"),
  asetBankB: document.getElementById("aset-bank-b"),
  asetBankC: document.getElementById("aset-bank-c"),
  asetBankD: document.getElementById("aset-bank-d"),
  asetBankTotal: document.getElementById("aset-bank-total"),
  asetEmasGram: document.getElementById("aset-emas-gram"),
  asetEmasValue: document.getElementById("aset-emas-value"),
  asetReksadana: document.getElementById("aset-reksadana"),
  asetSbn: document.getElementById("aset-sbn"),
  asetInvestTotal: document.getElementById("aset-invest-total"),
  asetCash: document.getElementById("aset-cash"),
  goldPriceInfo: document.getElementById("gold-price-info"),

  totalBank: document.getElementById("total-bank"),
  totalInvestasi: document.getElementById("total-investasi"),
  totalCash: document.getElementById("total-cash"),
  totalMaster: document.getElementById("total-master"),
  weeklyRemaining: document.getElementById("weekly-remaining"),
  weeklyRemainingCard: document.getElementById("weekly-remaining-card"),

  reportPeriod: document.getElementById("report-period"),
  reportIncome: document.getElementById("report-income"),
  reportExpense: document.getElementById("report-expense"),
  reportBalance: document.getElementById("report-balance"),
  reportPie: document.getElementById("report-pie"),
  legendIncome: document.getElementById("legend-income"),
  legendExpense: document.getElementById("legend-expense"),

  incomeForm: document.getElementById("income-form"),
  incomeDate: document.getElementById("income-date"),
  incomeAmount: document.getElementById("income-amount"),
  incomeDestination: document.getElementById("income-destination"),
  incomeCategory: document.getElementById("income-category"),
  incomeNotes: document.getElementById("income-notes"),

  balanceForm: document.getElementById("balance-form"),
  balanceBankA: document.getElementById("balance-bank-a"),
  balanceBankB: document.getElementById("balance-bank-b"),
  balanceBankC: document.getElementById("balance-bank-c"),
  balanceBankD: document.getElementById("balance-bank-d"),
  balanceCash: document.getElementById("balance-cash"),

  investmentForm: document.getElementById("investment-form"),
  invEmasGram: document.getElementById("inv-emas-gram"),
  invReksadana: document.getElementById("inv-reksadana"),
  invSbn: document.getElementById("inv-sbn"),
  goldPriceLive: document.getElementById("gold-price-live"),
  refreshGoldPrice: document.getElementById("refresh-gold-price"),

  growthIncomeChart: document.getElementById("growth-income-chart"),
  growthExpenseChart: document.getElementById("growth-expense-chart"),
  growthIncomeCaption: document.getElementById("growth-income-caption"),
  growthExpenseCaption: document.getElementById("growth-expense-caption"),

  exportBtn: document.getElementById("export-json"),
  importInput: document.getElementById("import-json"),
  connectDbFile: document.getElementById("connect-db-file"),
  saveDbFile: document.getElementById("save-db-file"),
  dbFileStatus: document.getElementById("db-file-status"),
  firebaseSyncForm: document.getElementById("firebase-sync-form"),
  fbApiKey: document.getElementById("fb-api-key"),
  fbAuthDomain: document.getElementById("fb-auth-domain"),
  fbProjectId: document.getElementById("fb-project-id"),
  fbStorageBucket: document.getElementById("fb-storage-bucket"),
  fbMessagingSenderId: document.getElementById("fb-messaging-sender-id"),
  fbAppId: document.getElementById("fb-app-id"),
  fbCollection: document.getElementById("fb-collection"),
  fbDocId: document.getElementById("fb-doc-id"),
  fbEnabled: document.getElementById("fb-enabled"),
  fbSyncNow: document.getElementById("fb-sync-now"),
  fbPullNow: document.getElementById("fb-pull-now"),
  fbSyncStatus: document.getElementById("fb-sync-status"),
};

init();

async function init() {
  const today = toDateInputValue(new Date());
  elements.expenseDate.value = today;
  elements.incomeDate.value = today;

  bindEvents();
  fillSettingsInputs();
  fillReportInputFormsFromAssets();
  renderAll();
  const pulledFromCloud = await pullFromFirestore(false);
  if (!pulledFromCloud) {
    await loadSeedFromDbJsonIfNeeded();
    fillSettingsInputs();
    fillReportInputFormsFromAssets();
    renderAll();
  }
  refreshGoldPrice(false);
}

function bindEvents() {
  elements.navButtons.forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  elements.expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTransaction("expense", {
      date: elements.expenseDate.value,
      amount: Number(elements.expenseAmount.value || 0),
      source: elements.expenseSource.value,
      category: elements.expenseCategory.value,
      notes: elements.expenseNotes.value.trim(),
    });
    elements.expenseAmount.value = "";
    elements.expenseNotes.value = "";
  });

  elements.incomeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTransaction("income", {
      date: elements.incomeDate.value,
      amount: Number(elements.incomeAmount.value || 0),
      destination: elements.incomeDestination.value,
      category: elements.incomeCategory.value,
      notes: elements.incomeNotes.value.trim(),
    });
    elements.incomeAmount.value = "";
    elements.incomeNotes.value = "";
  });

  elements.balanceForm.addEventListener("submit", (event) => {
    event.preventDefault();
    appData.assets.bankA = Number(elements.balanceBankA.value || 0);
    appData.assets.bankB = Number(elements.balanceBankB.value || 0);
    appData.assets.bankC = Number(elements.balanceBankC.value || 0);
    appData.assets.bankD = Number(elements.balanceBankD.value || 0);
    appData.assets.cash = Number(elements.balanceCash.value || 0);
    saveData();
    renderAll();
    alert("Saldo bank & cash tersimpan");
  });

  elements.investmentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    appData.assets.emasGram = Number(elements.invEmasGram.value || 0);
    appData.assets.reksadana = Number(elements.invReksadana.value || 0);
    appData.assets.sbn = Number(elements.invSbn.value || 0);
    saveData();
    renderAll();
    alert("Data investasi tersimpan");
  });

  elements.refreshGoldPrice.addEventListener("click", async () => {
    await refreshGoldPrice(true);
  });

  elements.weeklyBudgetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const limit = Number(elements.weeklyBudgetLimit.value || 0);
    if (limit < 0) {
      alert("Target mingguan tidak boleh minus");
      return;
    }

    appData.settings.weeklyExpenseLimit = limit;
    saveData();
    renderAll();
    alert("Target mingguan tersimpan");
  });

  elements.clearTransactions.addEventListener("click", () => {
    const ok = confirm("Hapus semua riwayat transaksi?");
    if (!ok) return;

    appData.transactions.forEach((transaction) => {
      applyTransactionImpact(transaction, -1, false);
    });

    appData.transactions = [];
    saveData();
    renderAll();
  });

  elements.transactionList.addEventListener("click", (event) => {
    const targetButton = event.target.closest("button[data-action]");
    if (!targetButton) return;

    const transactionId = targetButton.dataset.id;
    const action = targetButton.dataset.action;
    if (!transactionId || !action) return;

    if (action === "delete") {
      deleteTransaction(transactionId);
      return;
    }

    if (action === "edit") {
      editTransaction(transactionId);
    }
  });

  elements.reportPeriod.addEventListener("change", renderReports);
}

function switchTab(tabName) {
  elements.tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.id === `tab-${tabName}`);
  });

  elements.navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });
}

function addTransaction(type, payload) {
  if (!payload.date || payload.amount <= 0) {
    alert("Tanggal dan nominal harus valid");
    return;
  }

  const transaction = {
    id: crypto.randomUUID(),
    type,
    date: payload.date,
    amount: Number(payload.amount || 0),
    source: normalizeFundValue(payload.source) || "",
    destination: normalizeFundValue(payload.destination) || "",
    category: normalizeCategory(type, payload.category),
    notes: payload.notes || "",
  };

  const success = applyTransactionImpact(transaction, 1, true);
  if (!success) return;

  appData.transactions.unshift(transaction);
  saveData();
  renderAll();

  if (type === "expense") {
    const { expense } = getReportTotals("week");
    const limit = Number(appData.settings.weeklyExpenseLimit || 0);
    if (limit > 0 && expense > limit) {
      alert(`Warning: pengeluaran minggu ini melebihi target sebesar ${formatRupiah(expense - limit)}`);
    }
  }
}

function editTransaction(transactionId) {
  const index = appData.transactions.findIndex((item) => item.id === transactionId);
  if (index < 0) return;

  const current = appData.transactions[index];

  const nextDate = prompt("Edit tanggal (YYYY-MM-DD)", current.date);
  if (nextDate === null) return;

  const nextAmountInput = prompt("Edit nominal", String(current.amount));
  if (nextAmountInput === null) return;

  const nextAmount = Number(nextAmountInput);
  if (!nextDate || nextAmount <= 0) {
    alert("Tanggal dan nominal harus valid");
    return;
  }

  const defaultFund = current.type === "expense" ? current.source : current.destination;
  const nextFund = prompt(
    current.type === "expense"
      ? "Edit source (mandiri/ocbc/permata/lainnya/cash)"
      : "Edit tujuan masuk (mandiri/ocbc/permata/lainnya/cash)",
    defaultFund || "cash"
  );
  if (nextFund === null) return;

  const normalizedFund = normalizeFundValue(nextFund);
  if (!normalizedFund) {
    alert("Sumber/tujuan dana tidak valid");
    return;
  }

  const nextCategory = prompt("Edit kategori", current.category || "lainnya");
  if (nextCategory === null) return;

  const nextNotes = prompt("Edit notes", current.notes || "") ?? "";

  const updated = {
    ...current,
    date: nextDate,
    amount: nextAmount,
    category: normalizeCategory(current.type, nextCategory),
    source: current.type === "expense" ? normalizedFund : "",
    destination: current.type === "income" ? normalizedFund : "",
    notes: nextNotes.trim(),
  };

  applyTransactionImpact(current, -1, false);
  const applied = applyTransactionImpact(updated, 1, true);

  if (!applied) {
    applyTransactionImpact(current, 1, false);
    renderAll();
    return;
  }

  appData.transactions[index] = updated;
  saveData();
  renderAll();
}

function deleteTransaction(transactionId) {
  const index = appData.transactions.findIndex((item) => item.id === transactionId);
  if (index < 0) return;

  const selected = appData.transactions[index];
  const ok = confirm("Hapus transaksi ini?");
  if (!ok) return;

  applyTransactionImpact(selected, -1, false);
  appData.transactions.splice(index, 1);
  saveData();
  renderAll();
}

function applyTransactionImpact(transaction, direction, strictBalanceCheck) {
  const amount = Number(transaction.amount || 0);
  if (amount <= 0) return false;

  if (transaction.type === "income") {
    const destination = normalizeFundValue(transaction.destination);
    if (!destination) return false;
    const delta = direction === 1 ? amount : -amount;
    adjustAssetByFund(destination, delta);
    return true;
  }

  if (transaction.type === "expense") {
    const source = normalizeFundValue(transaction.source);
    if (!source) return false;

    if (strictBalanceCheck && direction === 1) {
      const currentBalance = getAssetValueByFund(source);
      if (currentBalance < amount) {
        alert(`Saldo ${formatSourceLabel(source)} tidak cukup untuk transaksi ini.`);
        return false;
      }
    }

    const delta = direction === 1 ? -amount : amount;
    adjustAssetByFund(source, delta);
    return true;
  }

  return false;
}

function getAssetKeyByFund(fund) {
  if (fund === "mandiri") return "bankA";
  if (fund === "ocbc") return "bankB";
  if (fund === "permata") return "bankC";
  if (fund === "lainnya") return "bankD";
  if (fund === "cash") return "cash";
  return "";
}

function getAssetValueByFund(fund) {
  const key = getAssetKeyByFund(fund);
  if (!key) return 0;
  return Number(appData.assets[key] || 0);
}

function adjustAssetByFund(fund, deltaAmount) {
  const key = getAssetKeyByFund(fund);
  if (!key) return;
  appData.assets[key] = Number(appData.assets[key] || 0) + Number(deltaAmount || 0);
}

function renderAll() {
  fillReportInputFormsFromAssets();
  renderTransactions();
  renderMonthlyQuickSummary();
  renderAssetsSummary();
  renderWeeklyBudgetStatus();
  renderReports();
  renderGrowthCharts();
}

function renderTransactions() {
  const list = elements.transactionList;
  list.innerHTML = "";

  if (!appData.transactions.length) {
    list.innerHTML = "<li class='transaction-item'><small>Belum ada transaksi</small></li>";
    return;
  }

  appData.transactions.slice(0, 30).forEach((item) => {
    const li = document.createElement("li");
    const fundInfo =
      item.type === "expense"
        ? `Sumber: ${formatSourceLabel(item.source)}`
        : `Masuk ke: ${formatSourceLabel(item.destination)}`;

    li.className = "transaction-item";
    li.innerHTML = `
      <strong>${item.notes || "Tanpa catatan"}</strong>
      <small>${formatDate(item.date)} • ${item.type === "expense" ? "Keluar" : "Masuk"} • ${fundInfo}</small>
      <small>Kategori: ${formatCategoryLabel(item.type, item.category)}</small>
      <span class="amount ${item.type}">${item.type === "expense" ? "-" : "+"}${formatRupiah(item.amount)}</span>
      <div class="transaction-actions">
        <button type="button" class="secondary" data-action="edit" data-id="${item.id}">Edit</button>
        <button type="button" class="danger" data-action="delete" data-id="${item.id}">Hapus</button>
      </div>
    `;

    list.appendChild(li);
  });
}

function renderMonthlyQuickSummary() {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();

  let totalExpense = 0;
  let totalIncome = 0;
  let totalTransaction = 0;

  appData.transactions.forEach((transaction) => {
    const date = new Date(transaction.date);
    if (Number.isNaN(date.getTime())) return;
    if (date.getMonth() !== month || date.getFullYear() !== year) return;

    totalTransaction += 1;
    if (transaction.type === "expense") totalExpense += Number(transaction.amount || 0);
    if (transaction.type === "income") totalIncome += Number(transaction.amount || 0);
  });

  elements.expenseMonthTotal.textContent = formatRupiah(totalExpense);
  elements.incomeMonthTotal.textContent = formatRupiah(totalIncome);
  elements.monthTransactionCount.textContent = `${totalTransaction} transaksi`;
  elements.heroIncome.textContent = formatRupiah(totalIncome);
  elements.heroExpense.textContent = formatRupiah(totalExpense);
  elements.heroNet.textContent = formatRupiah(totalIncome - totalExpense);
}

function renderAssetsSummary() {
  const bankA = Number(appData.assets.bankA || 0);
  const bankB = Number(appData.assets.bankB || 0);
  const bankC = Number(appData.assets.bankC || 0);
  const bankD = Number(appData.assets.bankD || 0);
  const cash = Number(appData.assets.cash || 0);
  const reksadana = Number(appData.assets.reksadana || 0);
  const sbn = Number(appData.assets.sbn || 0);
  const emasGram = Number(appData.assets.emasGram || 0);
  const emasValue = getGoldValue();

  const totalBank = bankA + bankB + bankC + bankD;
  const totalInvestasi = emasValue + reksadana + sbn;
  const totalMaster = totalBank + totalInvestasi + cash;

  elements.totalBank.textContent = formatRupiah(totalBank);
  elements.totalInvestasi.textContent = formatRupiah(totalInvestasi);
  elements.totalCash.textContent = formatRupiah(cash);
  elements.totalMaster.textContent = formatRupiah(totalMaster);
  elements.headerMasterTotal.textContent = `Master ${formatRupiah(totalMaster)}`;

  elements.asetBankA.textContent = formatRupiah(bankA);
  elements.asetBankB.textContent = formatRupiah(bankB);
  elements.asetBankC.textContent = formatRupiah(bankC);
  elements.asetBankD.textContent = formatRupiah(bankD);
  elements.asetBankTotal.textContent = formatRupiah(totalBank);
  elements.asetCash.textContent = formatRupiah(cash);

  elements.asetEmasGram.textContent = `${formatGram(emasGram)} gr`;
  elements.asetEmasValue.textContent = formatRupiah(emasValue);
  elements.asetReksadana.textContent = formatRupiah(reksadana);
  elements.asetSbn.textContent = formatRupiah(sbn);
  elements.asetInvestTotal.textContent = formatRupiah(totalInvestasi);

  const goldInfoText = appData.settings.goldPricePerGramIdr > 0
    ? `${formatRupiah(appData.settings.goldPricePerGramIdr)} / gr`
    : "Harga belum tersedia";

  elements.goldPriceInfo.textContent = goldInfoText;

  const updatedText = appData.settings.goldPriceUpdatedAt
    ? `Update: ${formatDateTime(appData.settings.goldPriceUpdatedAt)}`
    : "Belum pernah update";

  elements.goldPriceLive.textContent = `${goldInfoText} • ${updatedText}`;
}

function renderWeeklyBudgetStatus() {
  const { expense: weeklyExpense } = getReportTotals("week");
  const weeklyLimit = Number(appData.settings.weeklyExpenseLimit || 0);

  if (weeklyLimit <= 0) {
    elements.weeklyBudgetStatus.textContent = "Belum ada target mingguan. Silakan set target.";
    elements.weeklyBudgetStatus.className = "budget-status";
    elements.weeklyRemaining.textContent = "Belum diset";
    elements.weeklyRemainingCard.classList.remove("warning");
    return;
  }

  const remaining = weeklyLimit - weeklyExpense;
  elements.weeklyRemaining.textContent = formatRupiah(remaining);

  if (remaining >= 0) {
    elements.weeklyBudgetStatus.textContent = `Aman: sisa budget minggu ini ${formatRupiah(remaining)} dari target ${formatRupiah(weeklyLimit)}.`;
    elements.weeklyBudgetStatus.className = "budget-status safe";
    elements.weeklyRemainingCard.classList.remove("warning");
    return;
  }

  elements.weeklyBudgetStatus.textContent = `Warning: budget mingguan terlampaui ${formatRupiah(Math.abs(remaining))}.`;
  elements.weeklyBudgetStatus.className = "budget-status danger";
  elements.weeklyRemainingCard.classList.add("warning");
}

function renderReports() {
  const period = elements.reportPeriod.value;
  const reportTotals = getReportTotals(period);

  elements.reportIncome.textContent = formatRupiah(reportTotals.income);
  elements.reportExpense.textContent = formatRupiah(reportTotals.expense);
  elements.reportBalance.textContent = formatRupiah(reportTotals.income - reportTotals.expense);
  elements.legendIncome.textContent = formatRupiah(reportTotals.income);
  elements.legendExpense.textContent = formatRupiah(reportTotals.expense);

  renderPieChart(reportTotals.income, reportTotals.expense);
}

function renderGrowthCharts() {
  const monthlySeries = getMonthlySeries(12);
  renderMonthlyBarChart(elements.growthIncomeChart, monthlySeries, "income", "#10b981");
  renderMonthlyBarChart(elements.growthExpenseChart, monthlySeries, "expense", "#ef4444");

  const peakIncome = getPeakByType(monthlySeries, "income");
  const peakExpense = getPeakByType(monthlySeries, "expense");

  elements.growthIncomeCaption.textContent =
    peakIncome.value > 0
      ? `Puncak pemasukan: ${formatRupiah(peakIncome.value)} (${peakIncome.label})`
      : "Belum ada data pemasukan.";

  elements.growthExpenseCaption.textContent =
    peakExpense.value > 0
      ? `Puncak pengeluaran: ${formatRupiah(peakExpense.value)} (${peakExpense.label})`
      : "Belum ada data pengeluaran.";
}

function getMonthlySeries(monthCount) {
  const now = new Date();
  const months = [];

  for (let offset = monthCount - 1; offset >= 0; offset -= 1) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      key,
      label: monthDate.toLocaleDateString("id-ID", { month: "short", year: "2-digit" }),
      income: 0,
      expense: 0,
    });
  }

  const monthMap = new Map(months.map((item) => [item.key, item]));

  appData.transactions.forEach((transaction) => {
    const transactionDate = new Date(transaction.date);
    if (Number.isNaN(transactionDate.getTime())) return;

    const key = `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthMap.get(key);
    if (!bucket) return;

    if (transaction.type === "income") bucket.income += Number(transaction.amount || 0);
    if (transaction.type === "expense") bucket.expense += Number(transaction.amount || 0);
  });

  return months;
}

function getPeakByType(monthlySeries, type) {
  return monthlySeries.reduce(
    (peak, item) => {
      const value = type === "income" ? item.income : item.expense;
      if (value > peak.value) return { value, label: item.label };
      return peak;
    },
    { value: 0, label: "-" }
  );
}

function renderMonthlyBarChart(svgElement, monthlySeries, type, color) {
  if (!svgElement) return;

  const width = 320;
  const height = 180;
  const padding = { top: 12, right: 8, bottom: 34, left: 28 };
  const values = monthlySeries.map((item) => (type === "income" ? item.income : item.expense));
  const maxValue = Math.max(0, ...values);

  if (maxValue <= 0) {
    svgElement.innerHTML = `
      <rect x="0" y="0" width="320" height="180" fill="#f8fafc"></rect>
      <line x1="28" y1="146" x2="312" y2="146" stroke="#cbd5e1" stroke-width="1"></line>
      <text x="160" y="96" text-anchor="middle" font-size="11" fill="#64748b">Belum ada data</text>
    `;
    return;
  }

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const stepX = plotWidth / monthlySeries.length;
  const barWidth = Math.max(8, stepX * 0.58);

  let bars = "";
  let labels = "";

  monthlySeries.forEach((item, index) => {
    const value = type === "income" ? item.income : item.expense;
    const barHeight = (value / maxValue) * plotHeight;
    const x = padding.left + index * stepX + (stepX - barWidth) / 2;
    const y = padding.top + (plotHeight - barHeight);
    const labelX = padding.left + index * stepX + stepX / 2;
    const showLabel = index % 2 === 0 || index === monthlySeries.length - 1;

    bars += `
      <rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barWidth.toFixed(2)}" height="${Math.max(barHeight, 1).toFixed(2)}" rx="4" fill="${color}">
        <title>${item.label}: ${formatRupiah(value)}</title>
      </rect>
    `;

    if (showLabel) {
      labels += `<text x="${labelX.toFixed(2)}" y="160" text-anchor="middle" font-size="8" fill="#64748b">${item.label}</text>`;
    }
  });

  svgElement.innerHTML = `
    <rect x="0" y="0" width="320" height="180" fill="#f8fafc"></rect>
    <line x1="28" y1="12" x2="28" y2="146" stroke="#cbd5e1" stroke-width="1"></line>
    <line x1="28" y1="146" x2="312" y2="146" stroke="#cbd5e1" stroke-width="1"></line>
    ${bars}
    ${labels}
  `;
}

function getReportTotals(period) {
  const now = new Date();
  let start;

  if (period === "week") {
    const currentDay = now.getDay();
    const mondayDiff = currentDay === 0 ? -6 : 1 - currentDay;
    start = new Date(now);
    start.setDate(now.getDate() + mondayDiff);
    start.setHours(0, 0, 0, 0);
  } else {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  let income = 0;
  let expense = 0;

  appData.transactions.forEach((transaction) => {
    const transactionDate = new Date(transaction.date);
    if (Number.isNaN(transactionDate.getTime())) return;
    if (transactionDate < start) return;

    if (period === "month") {
      if (
        transactionDate.getMonth() !== now.getMonth() ||
        transactionDate.getFullYear() !== now.getFullYear()
      ) {
        return;
      }
    }

    if (transaction.type === "income") income += Number(transaction.amount || 0);
    if (transaction.type === "expense") expense += Number(transaction.amount || 0);
  });

  return { income, expense };
}

function renderPieChart(income, expense) {
  const chart = elements.reportPie;
  if (!chart) return;

  const total = income + expense;
  const radius = 46;
  const circumference = 2 * Math.PI * radius;

  if (total <= 0) {
    chart.innerHTML = `
      <circle cx="60" cy="60" r="46" fill="none" stroke="#e2e8f0" stroke-width="18"></circle>
      <text x="60" y="57" text-anchor="middle" font-size="8" fill="#64748b">Belum ada</text>
      <text x="60" y="68" text-anchor="middle" font-size="8" fill="#64748b">data</text>
    `;
    return;
  }

  const incomeRatio = income / total;
  const expenseRatio = expense / total;
  const incomeLength = incomeRatio * circumference;
  const expenseLength = expenseRatio * circumference;

  chart.innerHTML = `
    <g transform="rotate(-90 60 60)">
      <circle cx="60" cy="60" r="46" fill="none" stroke="#e2e8f0" stroke-width="18"></circle>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#10b981" stroke-width="18" stroke-dasharray="${incomeLength} ${circumference - incomeLength}"></circle>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#ef4444" stroke-width="18" stroke-dasharray="${expenseLength} ${circumference - expenseLength}" stroke-dashoffset="-${incomeLength}"></circle>
    </g>
    <text x="60" y="56" text-anchor="middle" font-size="8" fill="#475569">Masuk</text>
    <text x="60" y="67" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">${Math.round(incomeRatio * 100)}%</text>
  `;
}

function getGoldValue() {
  const gram = Number(appData.assets.emasGram || 0);
  const pricePerGram = Number(appData.settings.goldPricePerGramIdr || 0);
  return gram * pricePerGram;
}

async function refreshGoldPrice(showAlertOnSuccess) {
  elements.goldPriceLive.textContent = "Mengambil harga emas realtime...";

  const nextPrice = await fetchGoldPricePerGramIdr();
  if (!nextPrice || nextPrice <= 0) {
    renderAll();
    return;
  }

  appData.settings.goldPricePerGramIdr = nextPrice;
  appData.settings.goldPriceUpdatedAt = new Date().toISOString();
  saveData();
  renderAll();

  if (showAlertOnSuccess) {
    alert(`Harga emas ter-update: ${formatRupiah(nextPrice)} / gram`);
  }
}

async function fetchGoldPricePerGramIdr() {
  const usdIdr = await fetchUsdIdrRate();
  if (!usdIdr || usdIdr <= 0) return 0;

  const xauUsdPerOunce = await fetchXauUsdPrice();
  if (!xauUsdPerOunce || xauUsdPerOunce <= 0) return 0;

  return (xauUsdPerOunce * usdIdr) / OUNCE_TO_GRAM;
}

async function fetchXauUsdPrice() {
  const candidates = [
    async () => {
      const data = await fetchJsonWithTimeout("https://api.gold-api.com/price/XAU", 9000);
      return Number(data?.price || 0);
    },
    async () => {
      const data = await fetchJsonWithTimeout("https://api.metals.live/v1/spot", 9000);
      if (!Array.isArray(data) || !data.length) return 0;
      const first = data[0];
      if (typeof first === "object" && first !== null) {
        return Number(first.gold || first.xau || 0);
      }
      return 0;
    },
  ];

  for (const candidate of candidates) {
    try {
      const value = await candidate();
      if (value > 0) return value;
    } catch {
      continue;
    }
  }

  return 0;
}

async function fetchUsdIdrRate() {
  const candidates = [
    async () => {
      const data = await fetchJsonWithTimeout("https://open.er-api.com/v6/latest/USD", 9000);
      return Number(data?.rates?.IDR || 0);
    },
    async () => {
      const data = await fetchJsonWithTimeout("https://api.exchangerate-api.com/v4/latest/USD", 9000);
      return Number(data?.rates?.IDR || 0);
    },
  ];

  for (const candidate of candidates) {
    try {
      const value = await candidate();
      if (value > 0) return value;
    } catch {
      continue;
    }
  }

  return 0;
}

async function fetchJsonWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("HTTP error");
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function fillReportInputFormsFromAssets() {
  elements.balanceBankA.value = Number(appData.assets.bankA || 0);
  elements.balanceBankB.value = Number(appData.assets.bankB || 0);
  elements.balanceBankC.value = Number(appData.assets.bankC || 0);
  elements.balanceBankD.value = Number(appData.assets.bankD || 0);
  elements.balanceCash.value = Number(appData.assets.cash || 0);

  elements.invEmasGram.value = Number(appData.assets.emasGram || 0);
  elements.invReksadana.value = Number(appData.assets.reksadana || 0);
  elements.invSbn.value = Number(appData.assets.sbn || 0);
}

function fillSettingsInputs() {
  const weeklyLimit = Number(appData.settings.weeklyExpenseLimit || 0);
  elements.weeklyBudgetLimit.value = weeklyLimit > 0 ? weeklyLimit : "";
}

function exportData() {
  const blob = new Blob([JSON.stringify(appData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "db.json";
  anchor.click();

  URL.revokeObjectURL(url);
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || !Array.isArray(parsed.transactions) || !parsed.assets) {
        throw new Error("Format tidak sesuai");
      }

      appData = normalizeImportedData(parsed);

      saveData();
      fillSettingsInputs();
      renderAll();
      alert("Import berhasil");
    } catch {
      alert("Gagal import JSON. Pastikan format benar.");
    }
  };

  reader.readAsText(file);
  event.target.value = "";
}

function loadData() {
  try {
    if (!activeStorage) return structuredClone(defaultData);

    const raw =
      activeStorage.getItem(STORAGE_KEY) ||
      activeStorage.getItem(STORAGE_FALLBACK_KEY) ||
      activeStorage.getItem("budget_monitor_data_v1");

    if (!raw) return structuredClone(defaultData);

    const parsed = JSON.parse(raw);
    const parsedAssets = parsed.assets || {};
    const parsedSettings = parsed.settings || {};
    const loadedGoldPricePerGram = Number(parsedSettings.goldPricePerGramIdr || 0);

    let loadedEmasGram = Number(parsedAssets.emasGram || 0);
    if (loadedEmasGram <= 0 && parsedAssets.emas !== undefined) {
      const legacyEmasValue = Number(parsedAssets.emas || 0);
      if (loadedGoldPricePerGram > 0) {
        loadedEmasGram = legacyEmasValue / loadedGoldPricePerGram;
      }
    }

    const parsedFirestoreSync = parsedSettings.firestoreSync || {};

    return {
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions.map((transaction) => ({
            id: transaction.id || crypto.randomUUID(),
            type: transaction.type === "income" ? "income" : "expense",
            date: transaction.date,
            amount: Number(transaction.amount || 0),
            source: normalizeFundValue(transaction.source) || "",
            destination: normalizeFundValue(transaction.destination) || "",
            category: normalizeCategory(
              transaction.type === "income" ? "income" : "expense",
              transaction.category
            ),
            notes: transaction.notes || "",
          }))
        : [],
      settings: {
        ...defaultData.settings,
        ...parsedSettings,
        weeklyExpenseLimit: Number(parsedSettings.weeklyExpenseLimit || 0),
        goldPricePerGramIdr: loadedGoldPricePerGram,
        goldPriceUpdatedAt: String(parsedSettings.goldPriceUpdatedAt || ""),
        firestoreSync: {
          ...defaultData.settings.firestoreSync,
          ...parsedFirestoreSync,
          enabled: true,
          apiKey: String(parsedFirestoreSync.apiKey || defaultData.settings.firestoreSync.apiKey).trim(),
          authDomain: String(parsedFirestoreSync.authDomain || defaultData.settings.firestoreSync.authDomain).trim(),
          projectId: String(parsedFirestoreSync.projectId || defaultData.settings.firestoreSync.projectId).trim(),
          storageBucket: String(parsedFirestoreSync.storageBucket || defaultData.settings.firestoreSync.storageBucket).trim(),
          messagingSenderId: String(
            parsedFirestoreSync.messagingSenderId || defaultData.settings.firestoreSync.messagingSenderId
          ).trim(),
          appId: String(parsedFirestoreSync.appId || defaultData.settings.firestoreSync.appId).trim(),
          collection:
            String(parsedFirestoreSync.collection || defaultData.settings.firestoreSync.collection).trim() ||
            defaultData.settings.firestoreSync.collection,
          docId:
            String(parsedFirestoreSync.docId || defaultData.settings.firestoreSync.docId).trim() ||
            defaultData.settings.firestoreSync.docId,
        },
      },
      assets: {
        ...defaultData.assets,
        ...parsedAssets,
        bankA: Number(parsedAssets.bankA || 0),
        bankB: Number(parsedAssets.bankB || 0),
        bankC: Number(parsedAssets.bankC || 0),
        bankD: Number(parsedAssets.bankD || 0),
        cash: Number(parsedAssets.cash || 0),
        reksadana: Number(parsedAssets.reksadana || 0),
        sbn: Number(parsedAssets.sbn || 0),
        emasGram: Number(loadedEmasGram || 0),
      },
    };
  } catch {
    return structuredClone(defaultData);
  }
}

function saveData() {
  try {
    if (!activeStorage) {
      showStorageWarning();
      return;
    }

    const payload = JSON.stringify(appData);
    activeStorage.setItem(STORAGE_KEY, payload);
    activeStorage.setItem(STORAGE_FALLBACK_KEY, payload);
    void syncToFirestore(false);
  } catch {
    showStorageWarning();
  }
}

function getFirestoreConfigFromInputs() {
  return {
    enabled: Boolean(elements.fbEnabled.checked),
    apiKey: String(elements.fbApiKey.value || "").trim(),
    authDomain: String(elements.fbAuthDomain.value || "").trim(),
    projectId: String(elements.fbProjectId.value || "").trim(),
    storageBucket: String(elements.fbStorageBucket.value || "").trim(),
    messagingSenderId: String(elements.fbMessagingSenderId.value || "").trim(),
    appId: String(elements.fbAppId.value || "").trim(),
    collection: String(elements.fbCollection.value || "budgetMonitor").trim() || "budgetMonitor",
    docId: String(elements.fbDocId.value || "main").trim() || "main",
  };
}

function getFirestoreSyncConfig() {
  const config = appData.settings?.firestoreSync || {};
  return {
    enabled: true,
    apiKey: String(config.apiKey || "").trim(),
    authDomain: String(config.authDomain || "").trim(),
    projectId: String(config.projectId || "").trim(),
    storageBucket: String(config.storageBucket || "").trim(),
    messagingSenderId: String(config.messagingSenderId || "").trim(),
    appId: String(config.appId || "").trim(),
    collection: String(config.collection || "budgetMonitor").trim() || "budgetMonitor",
    docId: String(config.docId || "main").trim() || "main",
  };
}

function fillFirestoreSyncInputs() {
  const config = getFirestoreSyncConfig();
  if (!elements.fbEnabled) return;
  elements.fbEnabled.checked = config.enabled;
  elements.fbApiKey.value = config.apiKey;
  elements.fbAuthDomain.value = config.authDomain;
  elements.fbProjectId.value = config.projectId;
  elements.fbStorageBucket.value = config.storageBucket;
  elements.fbMessagingSenderId.value = config.messagingSenderId;
  elements.fbAppId.value = config.appId;
  elements.fbCollection.value = config.collection;
  elements.fbDocId.value = config.docId;
}

function isFirestoreConfigComplete(config) {
  return Boolean(
    config.enabled &&
    config.apiKey &&
    config.authDomain &&
    config.projectId &&
    config.storageBucket &&
    config.messagingSenderId &&
    config.appId &&
    config.collection &&
    config.docId
  );
}

function getFirestoreSignature(config) {
  return [
    config.apiKey,
    config.authDomain,
    config.projectId,
    config.storageBucket,
    config.messagingSenderId,
    config.appId,
  ].join("|");
}

function hashString(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return `h${Math.abs(hash)}`;
}

function ensureFirestoreClient(showWarning) {
  const config = getFirestoreSyncConfig();
  if (!isFirestoreConfigComplete(config)) {
    if (showWarning) updateFirestoreSyncStatus("Konfigurasi Firestore belum lengkap atau belum aktif.");
    return null;
  }

  if (!window.firebase || !window.firebase.firestore) {
    if (showWarning) updateFirestoreSyncStatus("SDK Firebase belum termuat.");
    return null;
  }

  const signature = getFirestoreSignature(config);
  if (firestoreDb && firestoreSignature === signature) {
    return firestoreDb;
  }

  try {
    const appName = `budget-monitor-${hashString(signature)}`;
    let firebaseApp;

    try {
      firebaseApp = window.firebase.app(appName);
    } catch {
      firebaseApp = window.firebase.initializeApp(
        {
          apiKey: config.apiKey,
          authDomain: config.authDomain,
          projectId: config.projectId,
          storageBucket: config.storageBucket,
          messagingSenderId: config.messagingSenderId,
          appId: config.appId,
        },
        appName
      );
    }

    firestoreDb = firebaseApp.firestore();
    firestoreSignature = signature;
    return firestoreDb;
  } catch {
    if (showWarning) updateFirestoreSyncStatus("Gagal inisialisasi Firestore.");
    return null;
  }
}

async function pullFromFirestore(showWarning) {
  const db = ensureFirestoreClient(showWarning);
  if (!db) return false;

  const config = getFirestoreSyncConfig();
  try {
    updateFirestoreSyncStatus("Mengambil data cloud...");
    const snap = await db.collection(config.collection).doc(config.docId).get();

    if (!snap.exists) {
      updateFirestoreSyncStatus("Dokumen cloud belum ada. Akan dibuat saat sync pertama.");
      return false;
    }

    const data = snap.data() || {};
    if (!Array.isArray(data.transactions) || !data.assets) {
      updateFirestoreSyncStatus("Data cloud tidak valid.");
      return false;
    }

    const localFirestoreConfig = getFirestoreSyncConfig();
    appData = normalizeImportedData(data);
    appData.settings.firestoreSync = localFirestoreConfig;
    saveData();
    fillSettingsInputs();
    fillReportInputFormsFromAssets();
    fillFirestoreSyncInputs();
    renderAll();
    updateFirestoreSyncStatus(`Cloud loaded (${new Date().toLocaleTimeString("id-ID")})`);
    return true;
  } catch {
    updateFirestoreSyncStatus("Gagal tarik data cloud.");
    if (showWarning) {
      alert("Gagal tarik data Firestore. Cek konfigurasi dan Firestore Rules.");
    }
    return false;
  }
}

async function syncToFirestore(showWarning) {
  if (firestoreSyncInProgress) return false;
  const db = ensureFirestoreClient(showWarning);
  if (!db) return false;

  const config = getFirestoreSyncConfig();
  firestoreSyncInProgress = true;

  try {
    updateFirestoreSyncStatus("Sync ke Firestore...");
    await db.collection(config.collection).doc(config.docId).set({
      ...toCloudPayload(appData),
      _meta: {
        updatedAtClient: new Date().toISOString(),
      },
    });

    updateFirestoreSyncStatus(`Sync berhasil (${new Date().toLocaleTimeString("id-ID")})`);
    return true;
  } catch {
    updateFirestoreSyncStatus("Sync gagal.");
    if (showWarning) {
      alert("Sync Firestore gagal. Pastikan config benar dan Firestore Rules mengizinkan write.");
    }
    return false;
  } finally {
    firestoreSyncInProgress = false;
  }
}

function toCloudPayload(data) {
  return {
    transactions: data.transactions,
    settings: {
      weeklyExpenseLimit: Number(data.settings?.weeklyExpenseLimit || 0),
      goldPricePerGramIdr: Number(data.settings?.goldPricePerGramIdr || 0),
      goldPriceUpdatedAt: String(data.settings?.goldPriceUpdatedAt || ""),
    },
    assets: {
      bankA: Number(data.assets?.bankA || 0),
      bankB: Number(data.assets?.bankB || 0),
      bankC: Number(data.assets?.bankC || 0),
      bankD: Number(data.assets?.bankD || 0),
      cash: Number(data.assets?.cash || 0),
      emasGram: Number(data.assets?.emasGram || 0),
      reksadana: Number(data.assets?.reksadana || 0),
      sbn: Number(data.assets?.sbn || 0),
    },
  };
}

function updateFirestoreSyncStatus(message) {
  if (elements.fbSyncStatus) {
    elements.fbSyncStatus.textContent = message;
  }
}

async function loadSeedFromDbJsonIfNeeded() {
  if (!isDataEffectivelyEmpty()) return;

  try {
    const response = await fetch(DB_JSON_PATH, { cache: "no-store" });
    if (!response.ok) return;

    const parsed = await response.json();
    if (!parsed || !Array.isArray(parsed.transactions) || !parsed.assets) return;

    appData = normalizeImportedData(parsed);
    saveData();
    fillSettingsInputs();
    renderAll();
  } catch {
    // ignore seed load failures
  }
}

function isDataEffectivelyEmpty() {
  const hasTransactions = Array.isArray(appData.transactions) && appData.transactions.length > 0;
  const assets = appData.assets || {};
  const assetTotal =
    Number(assets.bankA || 0) +
    Number(assets.bankB || 0) +
    Number(assets.bankC || 0) +
    Number(assets.bankD || 0) +
    Number(assets.cash || 0) +
    Number(assets.emasGram || 0) +
    Number(assets.reksadana || 0) +
    Number(assets.sbn || 0);
  const hasWeeklyLimit = Number(appData.settings?.weeklyExpenseLimit || 0) > 0;

  return !hasTransactions && assetTotal === 0 && !hasWeeklyLimit;
}

async function connectDbFile() {
  if (!window.showOpenFilePicker) {
    updateDbFileStatus("Browser belum mendukung koneksi file langsung. Gunakan Export/Import JSON.");
    alert("Browser ini belum mendukung akses file langsung. Gunakan Chrome/Edge terbaru untuk fitur ini.");
    return;
  }

  try {
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [
        {
          description: "JSON Database",
          accept: { "application/json": [".json"] },
        },
      ],
      excludeAcceptAllOption: false,
    });

    if (!handle) return;

    dbFileHandle = handle;
    updateDbFileStatus(`Terhubung ke file: ${handle.name}`);

    const readOk = await tryLoadFromConnectedDbFile();
    if (readOk) {
      saveData();
      renderAll();
    }
  } catch {
    updateDbFileStatus("Koneksi file dibatalkan.");
  }
}

async function tryLoadFromConnectedDbFile() {
  if (!dbFileHandle) return false;

  try {
    const file = await dbFileHandle.getFile();
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.transactions) || !parsed.assets) return false;

    appData = normalizeImportedData(parsed);
    fillSettingsInputs();
    return true;
  } catch {
    return false;
  }
}

async function writeToConnectedDbFile(showWarning) {
  if (!dbFileHandle) {
    if (showWarning) {
      updateDbFileStatus("Belum ada file db.json yang terhubung.");
      alert("Hubungkan file db.json dulu melalui tombol 'Hubungkan db.json'.");
    }
    return false;
  }

  try {
    const writable = await dbFileHandle.createWritable();
    await writable.write(JSON.stringify(appData, null, 2));
    await writable.close();
    updateDbFileStatus(`Tersimpan ke: ${dbFileHandle.name} (${new Date().toLocaleTimeString("id-ID")})`);
    return true;
  } catch {
    if (showWarning) {
      updateDbFileStatus("Gagal menyimpan ke file db.json.");
      alert("Gagal menulis ke file. Pastikan izin file diberikan oleh browser.");
    }
    return false;
  }
}

function updateDbFileStatus(message) {
  if (elements.dbFileStatus) {
    elements.dbFileStatus.textContent = message;
  }
}

function normalizeImportedData(parsed) {
  const firestoreSync = parsed.settings?.firestoreSync || {};

  return {
    transactions: parsed.transactions.map((transaction) => ({
      id: transaction.id || crypto.randomUUID(),
      type: transaction.type === "income" ? "income" : "expense",
      date: transaction.date,
      amount: Number(transaction.amount || 0),
      source: normalizeFundValue(transaction.source) || "",
      destination: normalizeFundValue(transaction.destination) || "",
      category: normalizeCategory(transaction.type === "income" ? "income" : "expense", transaction.category),
      notes: transaction.notes || "",
    })),
    settings: {
      weeklyExpenseLimit: Number(parsed.settings?.weeklyExpenseLimit || 0),
      goldPricePerGramIdr: Number(parsed.settings?.goldPricePerGramIdr || 0),
      goldPriceUpdatedAt: String(parsed.settings?.goldPriceUpdatedAt || ""),
      firestoreSync: {
        enabled: true,
        apiKey: String(firestoreSync.apiKey || defaultData.settings.firestoreSync.apiKey).trim(),
        authDomain: String(firestoreSync.authDomain || defaultData.settings.firestoreSync.authDomain).trim(),
        projectId: String(firestoreSync.projectId || defaultData.settings.firestoreSync.projectId).trim(),
        storageBucket: String(firestoreSync.storageBucket || defaultData.settings.firestoreSync.storageBucket).trim(),
        messagingSenderId: String(
          firestoreSync.messagingSenderId || defaultData.settings.firestoreSync.messagingSenderId
        ).trim(),
        appId: String(firestoreSync.appId || defaultData.settings.firestoreSync.appId).trim(),
        collection:
          String(firestoreSync.collection || defaultData.settings.firestoreSync.collection).trim() ||
          defaultData.settings.firestoreSync.collection,
        docId:
          String(firestoreSync.docId || defaultData.settings.firestoreSync.docId).trim() ||
          defaultData.settings.firestoreSync.docId,
      },
    },
    assets: {
      bankA: Number(parsed.assets.bankA || 0),
      bankB: Number(parsed.assets.bankB || 0),
      bankC: Number(parsed.assets.bankC || 0),
      bankD: Number(parsed.assets.bankD || 0),
      cash: Number(parsed.assets.cash || 0),
      emasGram: Number(parsed.assets.emasGram || 0),
      reksadana: Number(parsed.assets.reksadana || 0),
      sbn: Number(parsed.assets.sbn || 0),
    },
  };
}

function getActiveStorage() {
  try {
    const testKey = "__budget_monitor_test__";
    window.localStorage.setItem(testKey, "ok");
    window.localStorage.removeItem(testKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

function showStorageWarning() {
  if (hasShownStorageWarning) return;
  hasShownStorageWarning = true;
  alert("Penyimpanan browser tidak aktif. Coba nonaktifkan mode private/incognito atau gunakan browser biasa agar data tersimpan setelah refresh.");
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatGram(value) {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeFundValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["mandiri", "ocbc", "permata", "lainnya", "cash"].includes(normalized)) return normalized;
  return "";
}

function formatSourceLabel(source) {
  if (source === "mandiri") return "Bank Mandiri";
  if (source === "ocbc") return "Bank OCBC";
  if (source === "permata") return "Bank Permata";
  if (source === "lainnya") return "Bank Lainnya";
  if (source === "cash") return "Cash";
  return "-";
}

function normalizeCategory(type, value) {
  const normalized = String(value || "lainnya").trim().toLowerCase();

  const expenseCategories = ["makan", "transport", "tagihan", "belanja", "hiburan", "lainnya"];
  const incomeCategories = ["gaji", "bonus", "usaha", "investasi", "hadiah", "lainnya"];

  if (type === "income") {
    return incomeCategories.includes(normalized) ? normalized : "lainnya";
  }

  return expenseCategories.includes(normalized) ? normalized : "lainnya";
}

function formatCategoryLabel(type, category) {
  const value = normalizeCategory(type, category);

  if (type === "income") {
    if (value === "gaji") return "Gaji";
    if (value === "bonus") return "Bonus";
    if (value === "usaha") return "Usaha";
    if (value === "investasi") return "Hasil Investasi";
    if (value === "hadiah") return "Hadiah";
    return "Lainnya";
  }

  if (value === "makan") return "Makan & Minum";
  if (value === "transport") return "Transport";
  if (value === "tagihan") return "Tagihan";
  if (value === "belanja") return "Belanja";
  if (value === "hiburan") return "Hiburan";
  return "Lainnya";
}
