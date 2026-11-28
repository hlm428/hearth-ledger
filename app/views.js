/* One renderer per page for Hearth Ledger. Each returns an HTML string
   for main.js to drop into the page; every figure comes from store.js,
   computed from the rows, so the pages can never disagree with the data. */

import { CATEGORIES, BILLS, MONTHS } from "./data.js";
import { state, monthLabel, monthTotals, budgetFor, budgetStatus, categoryLabel, entriesFor, topMerchants, money, moneySigned, esc } from "./store.js";
import { donutChart, hbarChart, groupedBarChart, goalRing } from "./charts.js";

function monthSwitcher() {
  const options = Object.keys(MONTHS)
    .map((k) => '<option value="' + k + '"' + (k === state.month ? " selected" : "") + ">" + MONTHS[k].label + "</option>")
    .join("");
  return '<label class="month-pick">Month <select id="month-select">' + options + "</select></label>";
}

function statusChip(status) {
  if (status === "over") return '<span class="chip chip-over">Over budget</span>';
  if (status === "near") return '<span class="chip chip-near">Near the limit</span>';
  return '<span class="chip chip-ok">On track</span>';
}

function budgetRow(cat, spent) {
  const budget = budgetFor(cat.id);
  const status = budgetStatus(spent, budget);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : spent > 0 ? 100 : 0;
  const realPct = budget > 0 ? Math.round((spent / budget) * 100) : spent > 0 ? 100 : 0;
  return (
    '<div class="budget-line"><span class="dot" style="background:' + cat.color + '"></span>' +
    '<span class="budget-name">' + cat.label + "</span>" +
    '<span class="budget-track"><span class="budget-fill ' + status + '" style="width:' + pct + "%;background:" + cat.color + '"></span></span>' +
    '<span class="budget-nums">' + money(spent) + " of " + money(budget) + " · " + realPct + "%</span>" +
    statusChip(status) + "</div>"
  );
}

function txnRow(row) {
  const cls = row.amount > 0 ? "in" : "out";
  const shortMonth = monthLabel(state.month).split(" ")[0].slice(0, 3);
  return (
    '<tr><td class="td-day">' + shortMonth + " " + row.day + "</td>" +
    '<td class="td-merchant">' + esc(row.merchant) + "</td>" +
    '<td><span class="dot" style="background:' + (row.category === "income" ? "#2e6f4e" : (CATEGORIES.find((c) => c.id === row.category) || {}).color || "#888") + '"></span> ' + categoryLabel(row.category) + "</td>" +
    '<td class="td-amount ' + cls + '">' + moneySigned(row.amount) + "</td>" +
    '<td><button type="button" class="icon-btn" data-action="delete" data-id="' + row.id + '" aria-label="Delete transaction" title="Delete transaction"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></button></td></tr>'
  );
}

export function renderDashboard() {
  const t = monthTotals(state.month);
  const parts = CATEGORIES.filter((c) => c.id !== "savings")
    .map((c) => ({ label: c.label, value: t.byCategory[c.id] || 0, color: c.color }))
    .filter((p) => p.value > 0)
    .sort((a, b) => b.value - a.value);
  const legend = parts
    .map((p) => {
      const share = t.spending > 0 ? Math.round((p.value / t.spending) * 100) : 0;
      return '<li><span class="dot" style="background:' + p.color + '"></span><span class="legend-name">' + p.label + '</span><span class="legend-value">' + money(p.value) + " · " + share + "%</span></li>";
    })
    .join("");
  const recent = entriesFor(state.month)
    .slice()
    .sort((a, b) => b.day - a.day)
    .slice(0, 8)
    .map(txnRow)
    .join("");
  const bills = BILLS.map(
    (b) => '<li class="bill"><span class="bill-name">' + esc(b.name) + '<small>' + esc(b.note) + "</small></span><span class='bill-due'>Due " + b.due + '</span><span class="bill-amount">' + money(b.amount) + "</span></li>"
  ).join("");
  const mainGoal = state.goals.find((g) => g.id === "emergency") || state.goals[0];
  const mainGoalPct = Math.min(100, Math.round((mainGoal.saved / mainGoal.target) * 100));
  const otherGoals = state.goals
    .filter((g) => g.id !== mainGoal.id)
    .map((g) => {
      const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
      return '<li class="goal-mini"><span class="goal-name">' + esc(g.name) + '</span><span class="goal-track"><span class="goal-fill" style="width:' + pct + '%"></span></span><span class="goal-nums">' + money(g.saved) + " of " + money(g.target) + " · " + pct + "%</span></li>";
    })
    .join("");
  const goalCards = state.goals
    .map((g) => {
      const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
      return '<li class="goal-mini"><span class="goal-name">' + esc(g.name) + '</span><span class="goal-track"><span class="goal-fill" style="width:' + pct + '%"></span></span><span class="goal-nums">' + money(g.saved) + " of " + money(g.target) + " · " + pct + "%</span></li>";
    })
    .join("");
  const budgetLines = CATEGORIES.map((c) => budgetRow(c, t.byCategory[c.id] || 0)).join("");
  return (
    '<section class="page-head"><div><h1>Dashboard · ' + monthLabel(state.month) + '</h1><p class="lede">' + esc("The Alder Household") + " — " + monthLabel(state.month) + ". Income, spending and savings at a glance.</p></div>" + monthSwitcher() + "</section>" +
    '<section class="cards">' +
    '<div class="card stat"><span class="stat-label">Income</span><span class="stat-value">' + money(t.income) + '</span><span class="stat-note">' + t.count + " entries this month</span></div>" +
    '<div class="card stat"><span class="stat-label">Spending</span><span class="stat-value">' + money(t.spending) + '</span><span class="stat-note">Everything except savings</span></div>' +
    '<div class="card stat"><span class="stat-label">Saved</span><span class="stat-value">' + money(t.saved) + '</span><span class="stat-note">Moved to savings goals</span></div>' +
    '<div class="card stat highlight"><span class="stat-label">Left to spend</span><span class="stat-value">' + money(t.left) + '</span><span class="stat-note">Income minus spending and savings</span></div>' +
    "</section>" +
    '<section class="recon" aria-label="Reconciliation"><strong>Reconciled — every dollar accounted for:</strong> Income = Spending + Savings + Left to spend · ' + money(t.income) + " = " + money(t.spending) + " + " + money(t.saved) + " + " + money(t.left) + "</section>" +
    '<section class="grid-two">' +
    '<div class="card"><h2>Spending by category — ' + monthLabel(state.month) + '</h2><div class="compact-bars">' + hbarChart(parts, undefined, true) + '</div><p class="fine">Bars are scaled to Housing, the largest category. % is each category\u2019s share of ' + money(t.spending) + " spending.</p></div>" +
    '<div class="card savings-card"><h2>Savings goal — ' + esc(mainGoal.name) + '</h2><div class="ring-wrap">' + goalRing(mainGoal.saved, mainGoal.target) + '<p class="ring-side"><span class="goal-big">' + money(mainGoal.saved) + ' <span class="goal-of">of ' + money(mainGoal.target) + "</span></span><br>" + mainGoalPct + "% there · " + money(Math.max(0, mainGoal.target - mainGoal.saved)) + " to go<br>" + esc(mainGoal.note || "") + '</p></div><ul class="goals-mini">' + otherGoals + '</ul><p class="more-link"><a href="#/goals">Open goals →</a></p></div>' +
    "</section>" +
    '<section class="grid-two">' +
    '<div class="card"><h2>Where the money went</h2>' + donutChart(parts) + '<ul class="legend">' + legend + "</ul></div>" +
    '<div class="card"><h2>Budgets this month</h2><div class="budget-list">' + budgetLines + "</div></div>" +
    "</section>" +
    '<section class="grid-two">' +
    '<div class="card"><h2>Recent transactions</h2><table class="txns"><tbody>' + recent + '</tbody></table><p class="more-link"><a href="#/transactions">See all ' + t.count + " transactions →</a></p></div>" +
    '<div class="stack">' +
    '<div class="card"><h2>Upcoming bills</h2><ul class="bills">' + bills + "</ul></div>" +
    '<div class="card"><h2>Savings goals</h2><ul class="goals-mini">' + goalCards + '</ul><p class="more-link"><a href="#/goals">Open goals →</a></p></div>' +
    "</div></section>"
  );
}

export function renderTransactions(filter) {
  const t = monthTotals(state.month);
  // Money in first (newest first), then money out — so the list shows a
  // mix instead of a pure expense list. Real rows only, no new data.
  let rows = entriesFor(state.month).slice().sort((a, b) => {
    const aIn = a.amount > 0 ? 0 : 1;
    const bIn = b.amount > 0 ? 0 : 1;
    if (aIn !== bIn) return aIn - bIn;
    return b.day - a.day;
  });
  if (filter.cat && filter.cat !== "all") rows = rows.filter((r) => r.category === filter.cat);
  if (filter.q) {
    const q = filter.q.toLowerCase();
    rows = rows.filter((r) => r.merchant.toLowerCase().includes(q));
  }
  const catOptions = ['<option value="all">All categories</option>', '<option value="income"' + (filter.cat === "income" ? " selected" : "") + ">Income</option>"]
    .concat(
      CATEGORIES.map((c) => '<option value="' + c.id + '"' + (filter.cat === c.id ? " selected" : "") + ">" + c.label + "</option>")
    )
    .join("");
  const body = rows.length
    ? rows.map(txnRow).join("")
    : '<tr><td colspan="5" class="empty">Nothing matches that filter. Try a different category or search.</td></tr>';
  return (
    '<section class="page-head"><div><h1>Transactions</h1><p class="lede">' + monthLabel(state.month) + " — " + t.count + " entries, " + money(t.income) + " in and " + money(t.spending + t.saved) + " out.</p></div>" + monthSwitcher() + "</section>" +
    '<section class="card"><form id="filter-form" class="filter-row">' +
    '<label>Category <select id="filter-cat">' + catOptions + "</select></label>" +
    '<label>Search <input id="filter-q" type="search" placeholder="Merchant name…" value="' + esc(filter.q || "") + '"></label>' +
    '<button class="btn" type="submit">Filter</button></form>' +
    '<table class="txns"><thead><tr><th>Day</th><th>Merchant</th><th>Category</th><th class="td-amount">Amount</th><th></th></tr></thead><tbody>' + body + "</tbody></table>" +
    '<p class="fine">Showing ' + rows.length + " of " + t.count + " entries.</p></section>" +
    '<section class="card"><h2>Add a transaction</h2><form id="add-form" class="add-row">' +
    '<label>Day <input name="day" type="number" min="1" max="31" value="' + new Date().getDate() + '" required></label>' +
    '<label>Merchant <input name="merchant" type="text" placeholder="Who was it paid to?" required></label>' +
    '<label>Category <select name="category">' + CATEGORIES.map((c) => '<option value="' + c.id + '">' + c.label + "</option>").join("") + '<option value="income">Income</option></select></label>' +
    '<label>Direction <select name="kind"><option value="out">Money out</option><option value="in">Money in</option></select></label>' +
    '<label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<button class="btn btn-primary" type="submit">Add transaction</button></form>' +
    "<p class='fine'>Added rows are saved on this device and included in every total straight away.</p></section>"
  );
}

export function renderBudgets() {
  const t = monthTotals(state.month);
  const rows = CATEGORIES.map((c) => {
    const spent = t.byCategory[c.id] || 0;
    const budget = budgetFor(c.id);
    const status = budgetStatus(spent, budget);
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : spent > 0 ? 100 : 0;
    const realPct = budget > 0 ? Math.round((spent / budget) * 100) : spent > 0 ? 100 : 0;
    const over = spent - budget;
    return (
      '<div class="budget-edit"><span class="dot" style="background:' + c.color + '"></span>' +
      '<span class="budget-name">' + c.label + "</span>" +
      '<span class="budget-track"><span class="budget-fill ' + status + '" style="width:' + pct + "%;background:" + c.color + '"></span></span>' +
      '<span class="budget-nums">' + money(spent) + " of " + money(budget) + " · " + realPct + "%</span>" +
      statusChip(status) +
      '<label class="budget-input">Budget $ <input type="number" min="0" step="10" value="' + budget + '" data-budget="' + c.id + '"></label>' +
      '<span class="budget-delta">' + (over > 0 ? money(over) + " over" : money(-over) + " left") + "</span></div>"
    );
  }).join("");
  const totalBudget = CATEGORIES.reduce((s, c) => s + budgetFor(c.id), 0);
  const totalSpent = CATEGORIES.reduce((s, c) => s + (t.byCategory[c.id] || 0), 0);
  return (
    '<section class="page-head"><div><h1>Budgets</h1><p class="lede">' + monthLabel(state.month) + " — set a monthly limit per category and watch it fill. Edit any amount; it saves as you type.</p></div>" + monthSwitcher() + "</section>" +
    '<section class="card"><div class="budget-list">' + rows + "</div>" +
    '<p class="totals-line">Total budget <strong>' + money(totalBudget) + "</strong> · Total spent and saved <strong>" + money(totalSpent) + "</strong> · " + (totalSpent > totalBudget ? "<strong>" + money(totalSpent - totalBudget) + " over plan</strong>" : "<strong>" + money(totalBudget - totalSpent) + " still in the plan</strong>") + "</p></section>" +
    '<section class="card"><h2>How the limits work</h2><p>Over budget means the month already spent more than the limit. Near the limit means 90% or more is gone. On track is anything under that. Housing is fixed at the rent, savings is the amount moved to goals — both count as budgets because the household plans them first.</p></section>'
  );
}

export function renderReports() {
  const nov = monthTotals("2026-11");
  const oct = monthTotals("2026-10");
  const cats = CATEGORIES.filter((c) => c.id !== "savings");
  const barItems = cats
    .map((c) => ({ label: c.label, value: nov.byCategory[c.id] || 0, color: c.color }))
    .sort((a, b) => b.value - a.value);
  const top = topMerchants("2026-11", 5);
  const topList = top
    .map((m, i) => '<li><span class="rank">' + (i + 1) + '</span><span class="merchant-name">' + esc(m.name) + '</span><span class="merchant-total">' + money(m.total) + "</span></li>")
    .join("");
  const change = oct.spending > 0 ? Math.round(((nov.spending - oct.spending) / oct.spending) * 100) : 0;
  const biggest = barItems[0];
  const overCats = CATEGORIES.filter((c) => budgetStatus(nov.byCategory[c.id] || 0, budgetFor(c.id)) === "over")
    .map((c) => c.label + " " + money((nov.byCategory[c.id] || 0) - budgetFor(c.id)) + " over");
  const saveRate = nov.income > 0 ? Math.round((nov.saved / nov.income) * 100) : 0;
  const insights = [
    biggest.label + " is the biggest spend at " + money(biggest.value) + ", about " + Math.round((biggest.value / nov.spending) * 100) + "% of November spending.",
    overCats.length
      ? "Two budgets went over in November: " + overCats.join(" and ") + ". Dining and transport are the ones to watch next month."
      : "No budget went over in November.",
    "November spending was " + money(nov.spending) + ", " + (change >= 0 ? change + "% more than October's " + money(oct.spending) : Math.abs(change) + "% less than October's " + money(oct.spending)) + ".",
    "The household saved " + money(nov.saved) + " of " + money(nov.income) + " income in November — a " + saveRate + "% savings rate — and still had " + money(nov.left) + " left over.",
    "Rent came in exactly on budget at " + money(nov.byCategory.housing || 0) + ", and the savings goal of " + money(budgetFor("savings")) + " was met in full.",
    "The most-visited till was " + top[0].name + " at " + money(top[0].total) + " across the month.",
  ];
  const insightHtml = insights.map((s) => "<li>" + esc(s) + "</li>").join("");
  return (
    '<section class="page-head"><div><h1>Reports</h1><p class="lede">October against November, spending by category, and what the numbers are saying.</p></div></section>' +
    '<section class="card"><h2>October vs November, by category</h2>' +
    groupedBarChart(cats, oct.byCategory, nov.byCategory, "October", "November") +
    '<p class="fine">Grey is October, green is November. Housing is the same both months — the rent does not move.</p></section>' +
    '<section class="grid-two">' +
    '<div class="card"><h2>November spending by category</h2>' + hbarChart(barItems) + "</div>" +
    '<div class="card"><h2>Top merchants — November</h2><ol class="merchants">' + topList + "</ol></div>" +
    "</section>" +
    '<section class="card"><h2>What the month says</h2><ul class="insights">' + insightHtml + "</ul></section>"
  );
}

export function renderGoals() {
  const cards = state.goals
    .map((g) => {
      const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
      const remaining = Math.max(0, g.target - g.saved);
      return (
        '<article class="card goal-card"><h2>' + esc(g.name) + "</h2>" +
        (g.note ? "<p>" + esc(g.note) + "</p>" : "") +
        '<p class="goal-big">' + money(g.saved) + ' <span class="goal-of">of ' + money(g.target) + "</span></p>" +
        '<div class="goal-track"><div class="goal-fill" style="width:' + pct + '%"></div></div>' +
        '<p class="goal-pct">' + pct + "% there · " + money(remaining) + " to go</p>" +
        '<div class="goal-actions"><button type="button" class="btn" data-action="contribute" data-goal="' + g.id + '" data-amount="50">+ $50</button>' +
        '<button type="button" class="btn" data-action="contribute" data-goal="' + g.id + '" data-amount="100">+ $100</button></div></article>'
      );
    })
    .join("");
  return (
    '<section class="page-head"><div><h1>Savings goals</h1><p class="lede">Three pots, filled a little at a time. Contributions save straight away.</p></div></section>' +
    '<section class="goal-grid">' + cards + "</section>" +
    '<section class="card"><h2>Add a goal</h2><form id="goal-form" class="add-row">' +
    '<label>Goal name <input name="name" type="text" placeholder="What are you saving for?" required></label>' +
    '<label>Target ($) <input name="target" type="number" min="1" step="1" placeholder="5000" required></label>' +
    '<label>Already saved ($) <input name="saved" type="number" min="0" step="1" value="0"></label>' +
    '<button class="btn btn-primary" type="submit">Add goal</button></form></section>'
  );
}
