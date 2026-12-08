(() => {
  "use strict";

  const plans = {
    advanced: { name: "高级版", annualPrice: 117, monthlyPrice: 9 },
    platinum: { name: "铂金版", annualPrice: 168, monthlyPrice: 14 },
  };
  const storageKey = "xian-guanjia-member-converter-v1";
  const elements = {
    currentPlan: document.querySelector("#currentPlan"),
    expiryDate: document.querySelector("#expiryDate"),
    clearDate: document.querySelector("#clearDate"),
    currentPlanName: document.querySelector("#currentPlanName"),
    currentDays: document.querySelector("#currentDays"),
    currentMonths: document.querySelector("#currentMonths"),
    currentMonthlyPrice: document.querySelector("#currentMonthlyPrice"),
    currentAmount: document.querySelector("#currentAmount"),
    targetPlanName: document.querySelector("#targetPlanName"),
    targetMonthlyPrice: document.querySelector("#targetMonthlyPrice"),
    targetMonthlyPriceDetail: document.querySelector("#targetMonthlyPriceDetail"),
    targetAmount: document.querySelector("#targetAmount"),
    targetDays: document.querySelector("#targetDays"),
    targetMonths: document.querySelector("#targetMonths"),
    targetSection: document.querySelector(".target-section"),
    offlineStatus: document.querySelector("#offlineStatus"),
  };

  const money = new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const wholeMoney = new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0,
  });
  const wholeNumber = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 });
  const decimalNumber = new Intl.NumberFormat("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function parseDateParts(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const utc = Date.UTC(year, month - 1, day);
    const date = new Date(utc);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return utc;
  }

  function localTodayUtc() {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function remainingDays(expiryValue) {
    const expiry = parseDateParts(expiryValue);
    if (expiry === null) return null;
    return Math.max(0, Math.round((expiry - localTodayUtc()) / 86_400_000));
  }

  function formatDays(value) {
    return `${wholeNumber.format(value)} 天`;
  }

  function formatMonths(days) {
    return `${decimalNumber.format((days * 12) / 365)} 个月`;
  }

  function updateResults() {
    const currentKey = elements.currentPlan.value;
    const targetKey = currentKey === "advanced" ? "platinum" : "advanced";
    const current = plans[currentKey];
    const target = plans[targetKey];
    const days = remainingDays(elements.expiryDate.value);

    elements.currentPlanName.textContent = current.name;
    elements.currentMonthlyPrice.textContent = wholeMoney.format(current.monthlyPrice);
    elements.targetPlanName.textContent = target.name;
    elements.targetMonthlyPrice.textContent = wholeMoney.format(target.monthlyPrice);
    elements.targetMonthlyPriceDetail.textContent = wholeMoney.format(target.monthlyPrice);

    if (days === null) {
      elements.currentDays.textContent = "—";
      elements.currentMonths.textContent = "—";
      elements.currentAmount.textContent = "—";
      elements.targetDays.textContent = "—";
      elements.targetMonths.textContent = "—";
      elements.targetAmount.textContent = "—";
      elements.targetSection.classList.remove("has-result");
      return;
    }

    const currentMonths = (days * 12) / 365;
    const currentAmount = currentMonths * current.monthlyPrice;
    const targetDays = Math.round((days * current.annualPrice) / target.annualPrice);
    const targetMonths = (targetDays * 12) / 365;
    const targetAmount = targetMonths * target.monthlyPrice;

    elements.currentDays.textContent = formatDays(days);
    elements.currentMonths.textContent = formatMonths(days);
    elements.currentAmount.textContent = money.format(currentAmount);
    elements.targetDays.textContent = formatDays(targetDays);
    elements.targetMonths.textContent = formatMonths(targetDays);
    elements.targetAmount.textContent = money.format(targetAmount);
    elements.targetSection.classList.add("has-result");
  }

  function saveInputs() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        plan: elements.currentPlan.value,
        expiry: elements.expiryDate.value,
      }));
    } catch {
      // The calculator remains usable when local storage is unavailable.
    }
  }

  function restoreInputs() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (saved && plans[saved.plan]) elements.currentPlan.value = saved.plan;
      if (saved && typeof saved.expiry === "string" && parseDateParts(saved.expiry) !== null) {
        elements.expiryDate.value = saved.expiry;
      }
    } catch {
      // Invalid or unavailable saved data is ignored.
    }
  }

  elements.currentPlan.addEventListener("change", () => {
    updateResults();
    saveInputs();
  });
  elements.expiryDate.addEventListener("input", () => {
    updateResults();
    saveInputs();
  });
  elements.clearDate.addEventListener("click", () => {
    elements.expiryDate.value = "";
    updateResults();
    saveInputs();
    elements.expiryDate.focus();
  });
  window.addEventListener("focus", updateResults);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateResults();
  });

  restoreInputs();
  updateResults();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => { elements.offlineStatus.textContent = "离线可用"; })
      .catch(() => { elements.offlineStatus.textContent = "在线计算"; });
  }
})();
