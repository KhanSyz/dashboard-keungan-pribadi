const STORAGE_KEY = "keuanganku_transactions_v1";

const form = document.getElementById("transactionForm");
const typeInput = document.getElementById("type");
const descriptionInput = document.getElementById("description");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const dateInput = document.getElementById("date");
const transactionList = document.getElementById("transactionList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const formMessage = document.getElementById("formMessage");

let transactions = loadTransactions();

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Gagal membaca data transaksi:", error);
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    alert("Data tidak dapat disimpan. Periksa ruang penyimpanan browser.");
    console.error(error);
  }
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(`${dateString}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit", month: "short", year: "numeric"
  }).format(date);
}

function calculateSummary() {
  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expense = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  document.getElementById("incomeValue").textContent = formatRupiah(income);
  document.getElementById("expenseValue").textContent = formatRupiah(expense);
  document.getElementById("balanceValue").textContent = formatRupiah(income - expense);
  document.getElementById("countValue").textContent = transactions.length;
}

function renderTransactions() {
  const keyword = searchInput.value.trim().toLowerCase();
  const selectedType = filterType.value;

  const filtered = transactions
    .filter(item => selectedType === "all" || item.type === selectedType)
    .filter(item => {
      const text = `${item.description} ${item.category}`.toLowerCase();
      return text.includes(keyword);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  transactionList.innerHTML = "";

  filtered.forEach(item => {
    const row = document.createElement("tr");

    const descriptionCell = document.createElement("td");
    const title = document.createElement("span");
    title.className = "transaction-title";
    title.textContent = item.description;
    descriptionCell.appendChild(title);

    const categoryCell = document.createElement("td");
    const category = document.createElement("span");
    category.className = "category-pill";
    category.textContent = item.category;
    categoryCell.appendChild(category);

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(item.date);

    const typeCell = document.createElement("td");
    const type = document.createElement("span");
    type.className = `type-pill ${item.type === "income" ? "type-income" : "type-expense"}`;
    type.textContent = item.type === "income" ? "Pemasukan" : "Pengeluaran";
    typeCell.appendChild(type);

    const amountCell = document.createElement("td");
    amountCell.className = `align-right ${item.type === "income" ? "amount-income" : "amount-expense"}`;
    amountCell.textContent = `${item.type === "income" ? "+" : "-"} ${formatRupiah(item.amount)}`;

    const actionCell = document.createElement("td");
    actionCell.className = "align-right";
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Hapus";
    deleteButton.setAttribute("aria-label", `Hapus transaksi ${item.description}`);
    deleteButton.addEventListener("click", () => deleteTransaction(item.id));
    actionCell.appendChild(deleteButton);

    row.append(descriptionCell, categoryCell, dateCell, typeCell, amountCell, actionCell);
    transactionList.appendChild(row);
  });

  emptyState.style.display = filtered.length ? "none" : "block";
  document.getElementById("transactionCountLabel").textContent =
    `Menampilkan ${filtered.length} dari ${transactions.length} transaksi`;
}

function addTransaction(event) {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value;

  if (!description || !date || !Number.isFinite(amount) || amount <= 0) {
    formMessage.textContent = "Lengkapi semua data dan masukkan nominal lebih dari nol.";
    formMessage.style.color = "#e05b68";
    return;
  }

  const transaction = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: typeInput.value,
    description,
    category: categoryInput.value,
    amount,
    date,
    createdAt: Date.now()
  };

  transactions.push(transaction);
  saveTransactions();
  refreshDashboard();

  form.reset();
  dateInput.value = getToday();
  formMessage.textContent = "Transaksi berhasil disimpan.";
  formMessage.style.color = "#159b72";
  descriptionInput.focus();
}

function deleteTransaction(id) {
  const target = transactions.find(item => item.id === id);
  if (!target) return;

  if (!confirm(`Hapus transaksi "${target.description}"?`)) return;

  transactions = transactions.filter(item => item.id !== id);
  saveTransactions();
  refreshDashboard();
}

function clearAllTransactions() {
  if (!transactions.length) {
    alert("Belum ada data transaksi untuk dihapus.");
    return;
  }

  if (!confirm("Yakin ingin menghapus seluruh transaksi? Tindakan ini tidak dapat dibatalkan.")) return;

  transactions = [];
  saveTransactions();
  refreshDashboard();
}

function refreshDashboard() {
  calculateSummary();
  renderTransactions();
  drawChart();
}

function getToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/* Grafik batang sederhana menggunakan Canvas, tanpa library tambahan. */
function drawChart() {
  const canvas = document.getElementById("financeChart");
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;

  canvas.width = Math.max(1, rect.width * ratio);
  canvas.height = Math.max(1, rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const width = rect.width;
  const height = rect.height;
  ctx.clearRect(0, 0, width, height);

  const income = transactions.filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = transactions.filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const maxValue = Math.max(income, expense, 1);

  const top = 14;
  const bottom = height - 29;
  const chartHeight = bottom - top;
  const left = 38;
  const right = width - 12;

  ctx.font = "9px Arial";
  ctx.textAlign = "right";
  ctx.fillStyle = "#9aa5b6";
  ctx.strokeStyle = "#edf0f5";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 3; i++) {
    const y = top + (chartHeight / 3) * i;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    const value = maxValue * (1 - i / 3);
    ctx.fillText(shortMoney(value), left - 7, y + 3);
  }

  const barWidth = Math.min(58, Math.max(30, width * 0.12));
  const groupGap = Math.max(25, width * 0.14);
  const center = (left + right) / 2;
  const positions = [
    { x: center - groupGap / 2 - barWidth, value: income, color: "#3568d4", label: "Pemasukan" },
    { x: center + groupGap / 2, value: expense, color: "#e4a34b", label: "Pengeluaran" }
  ];

  positions.forEach(item => {
    const barHeight = (item.value / maxValue) * chartHeight;
    const y = bottom - barHeight;
    ctx.fillStyle = item.color;
    roundedRect(ctx, item.x, y, barWidth, Math.max(0, barHeight), 6);
    ctx.fill();
    ctx.fillStyle = "#758198";
    ctx.textAlign = "center";
    ctx.fillText(item.label, item.x + barWidth / 2, height - 9);
  });
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function shortMoney(value) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)} jt`;
  if (value >= 1000) return `${Math.round(value / 1000)} rb`;
  return String(Math.round(value));
}

function setupNavigation() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const toggle = () => {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");
  };
  document.getElementById("menuToggle").addEventListener("click", toggle);
  overlay.addEventListener("click", toggle);
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
      link.classList.add("active");
      sidebar.classList.remove("open");
      overlay.classList.remove("show");
    });
  });
}

form.addEventListener("submit", addTransaction);
searchInput.addEventListener("input", renderTransactions);
filterType.addEventListener("change", renderTransactions);
document.getElementById("clearAllButton").addEventListener("click", clearAllTransactions);
document.getElementById("quickAddButton").addEventListener("click", () => {
  document.getElementById("add-transaction").scrollIntoView({ behavior: "smooth" });
  descriptionInput.focus({ preventScroll: true });
});
window.addEventListener("resize", drawChart);

dateInput.value = getToday();
document.getElementById("todayLabel").textContent =
  new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toUpperCase();

setupNavigation();
refreshDashboard();
