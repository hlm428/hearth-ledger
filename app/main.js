/* Router and wiring for Hearth Ledger. Hash routes only, so the site runs
   from plain static files: #/ dashboard, #/transactions, #/budgets,
   #/reports, #/goals. One listener per event type, delegated from the
   document, so re-rendering a page never drops a handler. */

import { state, setMonth, addTransaction, deleteTransaction, setBudget, contributeToGoal, addGoal } from "./store.js";
import { renderDashboard, renderTransactions, renderBudgets, renderReports, renderGoals } from "./views.js";

const app = document.getElementById("app");
const filter = { cat: "all", q: "" };

const PAGES = {
  "/": renderDashboard,
  "/transactions": () => renderTransactions(filter),
  "/budgets": renderBudgets,
  "/reports": renderReports,
  "/goals": renderGoals,
};

function currentPath() {
  const hash = window.location.hash.replace(/^#/, "") || "/";
  return hash.split("?")[0];
}

function draw() {
  const path = currentPath();
  const render = PAGES[path] || PAGES["/"];
  app.innerHTML = render();
  document.querySelectorAll("nav a").forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === "#" + path);
  });
  window.scrollTo(0, 0);
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "delete") {
    deleteTransaction(state.month, button.dataset.id);
    draw();
  } else if (button.dataset.action === "contribute") {
    contributeToGoal(button.dataset.goal, Number(button.dataset.amount));
    draw();
  }
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (target.id === "month-select") {
    setMonth(target.value);
    draw();
  } else if (target.id === "filter-cat") {
    filter.cat = target.value;
    draw();
  } else if (target.matches("[data-budget]")) {
    const value = Number(target.value);
    if (Number.isFinite(value) && value >= 0) setBudget(target.dataset.budget, value);
    draw();
  }
});

document.addEventListener("input", (event) => {
  if (event.target.id === "filter-q") {
    filter.q = event.target.value;
    const table = document.querySelector("#app table.txns tbody");
    if (table) {
      const full = renderTransactions(filter);
      const fresh = new DOMParser().parseFromString(full, "text/html");
      const freshBody = fresh.querySelector("table.txns tbody");
      if (freshBody) table.innerHTML = freshBody.innerHTML;
      const head = document.querySelector("#app .page-head .lede");
      const freshHead = fresh.querySelector(".page-head .lede");
      if (head && freshHead) head.textContent = freshHead.textContent;
    }
  }
});

document.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === "filter-form") {
    filter.cat = document.getElementById("filter-cat").value;
    filter.q = document.getElementById("filter-q").value;
    draw();
  } else if (form.id === "add-form") {
    const data = new FormData(form);
    const amount = Math.abs(Number(data.get("amount")));
    if (!Number.isFinite(amount) || amount <= 0) return;
    const merchant = String(data.get("merchant")).trim();
    if (!merchant) return;
    const kind = data.get("kind");
    addTransaction(state.month, {
      day: Math.min(31, Math.max(1, Number(data.get("day")) || 1)),
      merchant,
      category: String(data.get("category")),
      amount: kind === "in" ? amount : -amount,
    });
    window.location.hash = "#/transactions";
    draw();
  } else if (form.id === "goal-form") {
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    const target = Number(data.get("target"));
    if (!name || !Number.isFinite(target) || target <= 0) return;
    addGoal(name, target, Number(data.get("saved")) || 0);
    draw();
  }
});

window.addEventListener("hashchange", draw);
draw();
