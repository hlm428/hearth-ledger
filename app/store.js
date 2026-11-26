/* State, persistence and money math for Hearth Ledger.
   The seed in data.js is copied into state once; every edit after that
   (add, delete, budget change, goal contribution) lives in state and is
   saved to localStorage under one key, with an in-memory fallback when
   storage is unavailable. All figures shown anywhere come from the
   functions here, computed from the rows. */

import { CATEGORIES, GOALS, MONTHS } from "./data.js";

export const STORAGE_KEY = "hearth-ledger-v1";
export const MONTH_KEYS = Object.keys(MONTHS);

let memoryCopy = null;

function seedEntries() {
  const entries = {};
  for (const key of MONTH_KEYS) {
    entries[key] = MONTHS[key].rows.map((row, i) => ({
      id: key + "-" + (i + 1),
      day: row[0],
      merchant: row[1],
      category: row[2],
      amount: row[3],
    }));
  }
  return entries;
}

function freshState() {
  const budgets = {};
  for (const c of CATEGORIES) budgets[c.id] = c.budget;
  return {
    month: "2026-11",
    entries: seedEntries(),
    budgets,
    goals: GOALS.map((g) => ({ ...g })),
    nextId: 1000,
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.entries || !parsed.budgets || !parsed.goals) return freshState();
    return parsed;
  } catch (err) {
    return freshState();
  }
}

export const state = loadState();

export function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    memoryCopy = JSON.stringify(state);
  }
}

export function monthLabel(key) {
  return MONTHS[key] ? MONTHS[key].label : key;
}

export function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}

export function categoryLabel(id) {
  if (id === "income") return "Income";
  const c = categoryOf(id);
  return c ? c.label : id;
}

export function entriesFor(key) {
  return state.entries[key] ? state.entries[key].slice() : [];
}

export function monthTotals(key) {
  const rows = entriesFor(key);
  const byCategory = {};
  let income = 0;
  let saved = 0;
  for (const row of rows) {
    if (row.amount > 0) {
      income += row.amount;
    } else {
      const out = -row.amount;
      byCategory[row.category] = (byCategory[row.category] || 0) + out;
      if (row.category === "savings") saved += out;
    }
  }
  let spending = 0;
  for (const cat of Object.keys(byCategory)) {
    if (cat !== "savings") spending += byCategory[cat];
  }
  return {
    income,
    spending,
    saved,
    left: income - spending - saved,
    byCategory,
    count: rows.length,
  };
}

export function budgetFor(id) {
  const v = state.budgets[id];
  return typeof v === "number" && v >= 0 ? v : 0;
}

export function budgetStatus(spent, budget) {
  if (budget <= 0) return spent > 0 ? "over" : "on-track";
  const ratio = spent / budget;
  if (ratio > 1) return "over";
  if (ratio >= 0.9) return "near";
  return "on-track";
}

export function setMonth(key) {
  if (MONTHS[key]) state.month = key;
  saveState();
}

export function addTransaction(key, row) {
  const id = "u" + state.nextId;
  state.nextId += 1;
  const entry = { id, day: row.day, merchant: row.merchant, category: row.category, amount: row.amount };
  if (!state.entries[key]) state.entries[key] = [];
  state.entries[key].push(entry);
  saveState();
  return entry;
}

export function deleteTransaction(key, id) {
  if (!state.entries[key]) return;
  state.entries[key] = state.entries[key].filter((row) => row.id !== id);
  saveState();
}

export function setBudget(id, amount) {
  state.budgets[id] = amount;
  saveState();
}

export function contributeToGoal(id, amount) {
  const goal = state.goals.find((g) => g.id === id);
  if (!goal) return;
  goal.saved = Math.min(goal.target, Math.max(0, goal.saved + amount));
  saveState();
}

export function addGoal(name, target, saved) {
  const id = "g" + state.nextId;
  state.nextId += 1;
  state.goals.push({ id, name, saved: Math.max(0, saved || 0), target, note: "" });
  saveState();
}

export function topMerchants(key, limit) {
  const sums = {};
  for (const row of entriesFor(key)) {
    if (row.amount < 0 && row.category !== "savings") {
      sums[row.merchant] = (sums[row.merchant] || 0) + -row.amount;
    }
  }
  return Object.keys(sums)
    .map((name) => ({ name, total: sums[name] }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit || 5);
}

export function money(n) {
  return "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
}

export function moneySigned(n) {
  return (n < 0 ? "-" : "+") + money(n);
}

export function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
