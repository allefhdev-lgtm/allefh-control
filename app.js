const STORAGE_KEY = "controleEconomiaData";
const DAYS_IN_MS = 1000 * 60 * 60 * 24;

const state = {
  goal: 0,
  entries: []
};

const goalForm = document.getElementById("goal-form");
const goalInput = document.getElementById("goal-input");
const entryForm = document.getElementById("entry-form");
const entryDate = document.getElementById("entry-date");
const entryValue = document.getElementById("entry-value");
const entryDescription = document.getElementById("entry-description");
const totalSavedEl = document.getElementById("total-saved");
const remainingValueEl = document.getElementById("remaining-value");
const progressPercentEl = document.getElementById("progress-percent");
const progressBarEl = document.getElementById("progress-bar");
const entriesTableBody = document.getElementById("entries-table-body");
const summaryCardEl = document.getElementById("summary-card");
const heroCardEl = document.getElementById("hero-card");
const dashboardTotalEl = document.getElementById("dashboard-total");
const dashboardPercentEl = document.getElementById("dashboard-percent");
const dashboardRemainingEl = document.getElementById("dashboard-remaining");
const dashboardStreakEl = document.getElementById("dashboard-streak");
const dashboardProgressBarEl = document.getElementById("dashboard-progress-bar");
const streakBadgeEl = document.getElementById("streak-badge");
const smartPlanTextEl = document.getElementById("smart-plan-text");
const weeklySaveInput = document.getElementById("weekly-save-input");
const monthlyInterestInput = document.getElementById("monthly-interest-input");
const interestFieldWrap = document.getElementById("interest-field-wrap");
const simTabs = [...document.querySelectorAll(".sim-tab")];
const simulatorTitleEl = document.getElementById("simulator-title");
const simMonthEl = document.getElementById("sim-month");
const simSixMonthsEl = document.getElementById("sim-six-months");
const simYearEl = document.getElementById("sim-year");
const simYearProgressPercentEl = document.getElementById("sim-year-progress-percent");
const simYearProgressBarEl = document.getElementById("sim-year-progress-bar");
const growthChartEl = document.getElementById("growth-chart");
const growthChartEmptyEl = document.getElementById("growth-chart-empty");
const reportCurrentMonthEl = document.getElementById("report-current-month");
const reportBestMonthEl = document.getElementById("report-best-month");
const reportAverageMonthEl = document.getElementById("report-average-month");
const reportAnnualProjectionEl = document.getElementById("report-annual-projection");

let simulatorMode = "basic";

function formatCurrency(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function animateNumber(el, target, formatter) {
  const previous = Number(el.dataset.value || 0);
  const safeTarget = Number.isFinite(target) ? target : 0;
  const start = Number.isFinite(previous) ? previous : 0;
  const change = safeTarget - start;
  const duration = 520;
  const startTime = performance.now();

  function frame(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = start + change * eased;
    el.textContent = formatter(value);

    if (progress < 1) {
      requestAnimationFrame(frame);
      return;
    }

    el.dataset.value = String(safeTarget);
    el.textContent = formatter(safeTarget);
  }

  requestAnimationFrame(frame);
}

function formatDate(isoDate) {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

function monthKeyFromDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

function monthLabelFromKey(key) {
  const [year, month] = key.split("-");
  return `${month}/${year}`;
}

function parseLocalDateFromIso(isoDate) {
  return new Date(`${isoDate}T00:00:00`);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    state.goal = Number(parsed.goal) || 0;
    state.entries = Array.isArray(parsed.entries)
      ? parsed.entries.map((entry) => ({
          id: entry.id,
          date: entry.date,
          value: Number(entry.value) || 0,
          description: entry.description || ""
        }))
      : [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function calculateTotalSaved() {
  return state.entries.reduce((sum, entry) => sum + entry.value, 0);
}

function getUniqueSortedDatesDesc() {
  const uniqueDates = [...new Set(state.entries.map((entry) => entry.date))];
  return uniqueDates.sort((a, b) => new Date(b) - new Date(a));
}

function calculateStreakDays() {
  const dates = getUniqueSortedDatesDesc();
  if (dates.length === 0) return 0;

  const today = new Date();
  const todayAtZero = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yesterdayAtZero = new Date(todayAtZero.getTime() - DAYS_IN_MS);
  const latest = parseLocalDateFromIso(dates[0]);

  if (latest < yesterdayAtZero) return 0;

  let streak = 1;
  for (let i = 1; i < dates.length; i += 1) {
    const prev = parseLocalDateFromIso(dates[i - 1]);
    const current = parseLocalDateFromIso(dates[i]);
    const diffDays = Math.round((prev - current) / DAYS_IN_MS);
    if (diffDays !== 1) break;
    streak += 1;
  }

  return streak;
}

function updateStreakVisual(streakDays) {
  animateNumber(dashboardStreakEl, streakDays, (value) => `${Math.round(value)} dias`);

  streakBadgeEl.classList.remove("tier-7", "tier-30", "tier-90");
  if (streakDays >= 90) {
    streakBadgeEl.classList.add("tier-90");
    streakBadgeEl.textContent = "Streak 90 dias: nivel lendario";
    return;
  }
  if (streakDays >= 30) {
    streakBadgeEl.classList.add("tier-30");
    streakBadgeEl.textContent = "Streak 30 dias: disciplina consistente";
    return;
  }
  if (streakDays >= 7) {
    streakBadgeEl.classList.add("tier-7");
    streakBadgeEl.textContent = "Streak 7 dias: ritmo forte";
    return;
  }
  streakBadgeEl.textContent = streakDays > 0 ? "Streak em construcao" : "Sem streak ativo";
}

function updateSmartPlan(goal) {
  if (goal <= 0) {
    smartPlanTextEl.textContent = "Defina uma meta para ver quanto guardar por mes e por semana.";
    return;
  }
  const monthlyNeed = goal / 12;
  const weeklyNeed = goal / 52;
  smartPlanTextEl.textContent =
    `Para atingir sua meta voce precisa guardar ${formatCurrency(weeklyNeed)} por semana (${formatCurrency(monthlyNeed)} por mes).`;
}

function updateSummary() {
  const total = calculateTotalSaved();
  const remaining = Math.max(state.goal - total, 0);
  const progressRaw = state.goal > 0 ? (total / state.goal) * 100 : 0;
  const progress = Math.min(progressRaw, 100);
  const streakDays = calculateStreakDays();

  animateNumber(totalSavedEl, total, formatCurrency);
  animateNumber(remainingValueEl, remaining, formatCurrency);
  animateNumber(progressPercentEl, progressRaw, (value) => `${value.toFixed(1)}%`);
  animateNumber(dashboardTotalEl, total, formatCurrency);
  animateNumber(dashboardRemainingEl, remaining, formatCurrency);
  animateNumber(dashboardPercentEl, progressRaw, (value) => `${value.toFixed(1)}%`);

  progressBarEl.style.width = `${progress}%`;
  dashboardProgressBarEl.style.width = `${progress}%`;
  updateStreakVisual(streakDays);
  updateSmartPlan(state.goal);

  if (progressRaw >= 100) {
    progressBarEl.style.background = "linear-gradient(90deg, #16a34a, #4ade80)";
    dashboardProgressBarEl.style.background = "linear-gradient(90deg, #16a34a, #4ade80)";
    summaryCardEl.classList.add("goal-hit");
    heroCardEl.classList.add("goal-hit");
  } else {
    progressBarEl.style.background = "linear-gradient(90deg, #7c3aed, #22c55e)";
    dashboardProgressBarEl.style.background = "linear-gradient(90deg, #7c3aed, #22c55e)";
    summaryCardEl.classList.remove("goal-hit");
    heroCardEl.classList.remove("goal-hit");
  }
}

function getMonthlySums() {
  const sums = new Map();
  for (const entry of state.entries) {
    const key = entry.date.slice(0, 7);
    sums.set(key, (sums.get(key) || 0) + entry.value);
  }
  return sums;
}

function buildMonthRange(count) {
  const now = new Date();
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(monthKeyFromDate(date));
  }
  return months;
}

function updateGrowthChart() {
  const monthRange = buildMonthRange(8);
  const monthlySums = getMonthlySums();

  let running = 0;
  const values = monthRange.map((key) => {
    running += monthlySums.get(key) || 0;
    return running;
  });

  const hasData = values.some((value) => value > 0);
  if (!hasData) {
    growthChartEl.innerHTML = "";
    growthChartEmptyEl.style.display = "block";
    return;
  }

  growthChartEmptyEl.style.display = "none";
  const maxValue = Math.max(...values, 1);
  const paddingX = 36;
  const paddingY = 20;
  const width = 640;
  const height = 220;
  const drawWidth = width - paddingX * 2;
  const drawHeight = height - paddingY * 2;

  const points = values.map((value, index) => {
    const x = paddingX + (drawWidth * index) / (values.length - 1);
    const y = height - paddingY - (value / maxValue) * drawHeight;
    return { x, y, value, key: monthRange[index] };
  });

  const pointString = points.map((point) => `${point.x},${point.y}`).join(" ");
  const circles = points
    .map(
      (point) =>
        `<circle cx="${point.x}" cy="${point.y}" r="4" fill="#8b5cf6"><title>${monthLabelFromKey(point.key)}: ${formatCurrency(point.value)}</title></circle>`
    )
    .join("");

  const labels = points
    .map(
      (point) =>
        `<text x="${point.x}" y="${height - 4}" text-anchor="middle">${monthLabelFromKey(point.key)}</text>`
    )
    .join("");

  const gradId = `line-gradient-${Math.random().toString(36).slice(2, 11)}`;

  growthChartEl.innerHTML = `
    <defs>
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#8b5cf6"></stop>
        <stop offset="100%" stop-color="#22c55e"></stop>
      </linearGradient>
    </defs>
    <line x1="${paddingX}" y1="${height - paddingY}" x2="${width - paddingX}" y2="${height - paddingY}" stroke="#3b4258" />
    <polyline fill="none" stroke="url(#${gradId})" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" points="${pointString}" />
    ${circles}
    <g fill="#9ca3b5" font-size="10">${labels}</g>
  `;
}

function updateReport() {
  const monthlySums = getMonthlySums();
  const currentMonthKey = monthKeyFromDate(new Date());
  const currentMonthTotal = monthlySums.get(currentMonthKey) || 0;
  const monthsWithData = [...monthlySums.entries()].filter(([, value]) => value > 0);
  const bestMonth = monthsWithData.reduce(
    (best, current) => (current[1] > best[1] ? current : best),
    ["", 0]
  );
  const totalMonths = monthsWithData.length;
  const totalSavedByMonth = monthsWithData.reduce((sum, [, value]) => sum + value, 0);
  const averageMonth = totalMonths > 0 ? totalSavedByMonth / totalMonths : 0;
  const annualProjection = averageMonth * 12;

  animateNumber(reportCurrentMonthEl, currentMonthTotal, formatCurrency);
  animateNumber(reportAverageMonthEl, averageMonth, formatCurrency);
  animateNumber(reportAnnualProjectionEl, annualProjection, formatCurrency);
  reportBestMonthEl.textContent = bestMonth[0]
    ? `${monthLabelFromKey(bestMonth[0])} - ${formatCurrency(bestMonth[1])}`
    : "-";
}

function calculateCompoundProjection(weeklyValue, monthlyRate, months) {
  const monthlyContribution = weeklyValue * 4;
  let balance = 0;

  for (let i = 0; i < months; i += 1) {
    balance = (balance + monthlyContribution) * (1 + monthlyRate);
  }

  return balance;
}

function updateSimulatorTabs() {
  for (const tab of simTabs) {
    tab.classList.toggle("active", tab.dataset.simMode === simulatorMode);
  }
  interestFieldWrap.classList.toggle("hidden", simulatorMode !== "interest");
}

function updateSimulator() {
  const weeklyValue = Number(weeklySaveInput.value) || 0;
  const monthlyRate = (Number(monthlyInterestInput.value) || 0) / 100;
  let totalMonth = weeklyValue * 4;
  let totalSixMonths = totalMonth * 6;
  let totalYear = weeklyValue * 52;

  if (simulatorMode === "interest") {
    totalMonth = calculateCompoundProjection(weeklyValue, monthlyRate, 1);
    totalSixMonths = calculateCompoundProjection(weeklyValue, monthlyRate, 6);
    totalYear = calculateCompoundProjection(weeklyValue, monthlyRate, 12);
  }

  if (simulatorMode === "interest") {
    simulatorTitleEl.textContent =
      `Simulacao com rendimento (${(monthlyRate * 100).toFixed(2)}% a.m.) para ${formatCurrency(weeklyValue)} por semana:`;
  } else {
    simulatorTitleEl.textContent = `Simulacao simples com ${formatCurrency(weeklyValue)} por semana:`;
  }

  animateNumber(simMonthEl, totalMonth, formatCurrency);
  animateNumber(simSixMonthsEl, totalSixMonths, formatCurrency);
  animateNumber(simYearEl, totalYear, formatCurrency);

  const progressAnnualRaw =
    state.goal > 0 ? Math.min((totalYear / state.goal) * 100, 100) : weeklyValue > 0 ? 100 : 0;
  animateNumber(simYearProgressPercentEl, progressAnnualRaw, (value) => `${value.toFixed(1)}%`);
  simYearProgressBarEl.style.width = `${progressAnnualRaw}%`;
}

function renderEntries() {
  if (state.entries.length === 0) {
    entriesTableBody.innerHTML = `
      <tr>
        <td colspan="4" class="empty-message">Nenhum registro ainda.</td>
      </tr>
    `;
    return;
  }

  const ordered = [...state.entries].sort((a, b) => new Date(b.date) - new Date(a.date));

  entriesTableBody.innerHTML = ordered
    .map(
      (entry) => `
      <tr>
        <td>${formatDate(entry.date)}</td>
        <td>${formatCurrency(entry.value)}</td>
        <td>${entry.description || "-"}</td>
        <td class="actions">
          <button type="button" data-action="edit" data-id="${entry.id}">Editar</button>
          <button type="button" class="delete" data-action="delete" data-id="${entry.id}">Apagar</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function updateUI() {
  goalInput.value = state.goal > 0 ? state.goal.toFixed(2) : "";
  renderEntries();
  updateSummary();
  updateReport();
  updateGrowthChart();
  updateSimulator();
}

function validateGoal(value) {
  const goal = Number(value);
  return Number.isFinite(goal) && goal > 0;
}

function validateEntry(date, value) {
  const amount = Number(value);
  return Boolean(date) && Number.isFinite(amount) && amount > 0;
}

goalForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!validateGoal(goalInput.value)) {
    alert("Informe uma meta valida maior que zero.");
    return;
  }

  state.goal = Number(goalInput.value);
  saveState();
  updateUI();
});

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!validateEntry(entryDate.value, entryValue.value)) {
    alert("Preencha data e valor valido para registrar.");
    return;
  }

  state.entries.push({
    id: crypto.randomUUID(),
    date: entryDate.value,
    value: Number(entryValue.value),
    description: entryDescription.value.trim()
  });

  saveState();
  updateUI();
  entryForm.reset();
  entryDate.valueAsDate = new Date();
});

entriesTableBody.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;

  const action = target.dataset.action;
  const id = target.dataset.id;
  if (!action || !id) return;

  const index = state.entries.findIndex((entry) => entry.id === id);
  if (index === -1) return;

  if (action === "delete") {
    const confirmed = confirm("Deseja apagar este registro?");
    if (!confirmed) return;

    state.entries.splice(index, 1);
    saveState();
    updateUI();
    return;
  }

  if (action === "edit") {
    const current = state.entries[index];
    const newDate = prompt("Nova data (AAAA-MM-DD):", current.date);
    if (!newDate) return;

    const newValueText = prompt("Novo valor guardado:", String(current.value));
    if (!newValueText) return;

    const newDescription = prompt("Nova descricao (opcional):", current.description || "");
    const parsedValue = Number(newValueText.replace(",", "."));

    if (!validateEntry(newDate, parsedValue)) {
      alert("Dados invalidos para edicao.");
      return;
    }

    state.entries[index] = {
      ...current,
      date: newDate,
      value: parsedValue,
      description: (newDescription || "").trim()
    };

    saveState();
    updateUI();
  }
});

weeklySaveInput.addEventListener("input", () => {
  updateSimulator();
});

monthlyInterestInput.addEventListener("input", () => {
  if (simulatorMode === "interest") {
    updateSimulator();
  }
});

for (const tab of simTabs) {
  tab.addEventListener("click", () => {
    simulatorMode = tab.dataset.simMode || "basic";
    updateSimulatorTabs();
    updateSimulator();
  });
}

function initialize() {
  loadState();
  updateSimulatorTabs();
  updateUI();
  if (!entryDate.value) {
    entryDate.valueAsDate = new Date();
  }
}

initialize();
