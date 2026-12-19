(() => {
  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
    try { tg.setHeaderColor("#050505"); tg.setBackgroundColor("#050505"); } catch (_) {}
  }

  const $ = (id) => document.getElementById(id);
  const STORE_KEY = "beasttap_demo_v1";
  const defaults = { balance: 0, energy: 1000, maxEnergy: 1000, tapPower: 1, tapUpgradeCost: 500, energyUpgradeCost: 750, taps: 0, lastEnergyAt: Date.now(), lastDaily: "", dailyClaimed: false, tapTaskClaimed: false, dailyTaskClaimed: false };
  let state = { ...defaults };

  try { state = { ...defaults, ...JSON.parse(localStorage.getItem(STORE_KEY) || "{}") }; } catch (_) {}
  let toastTimer;

  const todayKey = () => new Date().toISOString().slice(0, 10);
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));
  const number = n => Math.floor(n).toLocaleString("ru-RU");
  const toast = msg => {
    $("toast").textContent = msg;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 1800);
  };

  function showTapReward(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const stage = $("beast-stage");
    const reward = document.createElement("span");
    reward.className = "tap-float";
    reward.textContent = `+${number(amount)}`;
    reward.style.setProperty("--drift", `${Math.round(Math.random() * 90 - 45)}px`);
    reward.style.left = `${50 + (Math.random() * 24 - 12)}%`;
    stage.appendChild(reward);
    const button = $("tapButton");
    button.classList.remove("tap-hit");
    void button.offsetWidth;
    button.classList.add("tap-hit");
    reward.addEventListener("animationend", () => reward.remove(), { once: true });
    setTimeout(() => { button.classList.remove("tap-hit"); }, 260);
  }

  function recoverEnergy() {
    const now = Date.now();
    const gained = Math.floor((now - state.lastEnergyAt) / 3000);
    if (gained > 0) {
      state.energy = Math.min(state.maxEnergy, state.energy + gained);
      state.lastEnergyAt += gained * 3000;
    }
  }

  function render() {
    recoverEnergy();
    $("balance").textContent = number(state.balance);
    $("energy").textContent = number(state.energy);
    $("energyMax").textContent = number(state.maxEnergy);
    $("energyFill").style.width = `${Math.max(0, state.energy / state.maxEnergy * 100)}%`;
    $("level") && ($("level").textContent = Math.floor(state.balance / 5000) + 1);
    $("dailyButton").disabled = state.lastDaily === todayKey();
    $("dailyStatus").textContent = state.lastDaily === todayKey() ? "Бонус уже получен сегодня" : "Забери 500 очков за вход";
    $("dailyButton").textContent = state.lastDaily === todayKey() ? "ПОЛУЧЕНО" : "ЗАБРАТЬ";
    $("tapUpgradeCost").textContent = number(state.tapUpgradeCost);
    $("energyUpgradeCost").textContent = number(state.energyUpgradeCost);
    $("buyTap").disabled = state.balance < state.tapUpgradeCost;
    $("buyEnergy").disabled = state.balance < state.energyUpgradeCost;
    $("taskTapButton").disabled = state.taps < 100 || state.tapTaskClaimed;
    $("taskTapButton").textContent = state.tapTaskClaimed ? "ГОТОВО" : "ЗАБРАТЬ";
    $("taskDailyButton").disabled = state.lastDaily !== todayKey() || state.dailyTaskClaimed;
    $("taskDailyButton").textContent = state.dailyTaskClaimed ? "ГОТОВО" : "ЗАБРАТЬ";
    $("tapProgress").style.width = `${Math.min(100, state.taps)}%`;
    $("leaderBalance").textContent = number(state.balance);
    save();
  }

  let tapRequestInProgress = false;

  async function tap() {
    if (tapRequestInProgress) return;

    if (!tg?.initData) {
      toast("Открой игру через Telegram");
      return;
    }

    recoverEnergy();
    if (state.energy <= 0) {
      toast("Энергия закончилась. Немного подожди!");
      render();
      return;
    }

    tapRequestInProgress = true;
    try {
      const response = await fetch(
        "https://ngfzbrjdxdaywkzyczpy.supabase.co/functions/v1/super-function",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": "sb_publishable_h9CWrhFllGgg5McImin1wA_0LepaUC5",
            "Authorization": "Bearer sb_publishable_h9CWrhFllGgg5McImin1wA_0LepaUC5",
            "x-telegram-init-data": tg.initData
          },
          body: JSON.stringify({})
        }
      );

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Ошибка сервера");

      const previousBalance = Number(state.balance) || 0;
      state.balance = Number(result.score);
      const earned = state.balance - previousBalance;
      state.energy -= 1;
      state.taps += 1;
      state.lastEnergyAt = Date.now();

      render();
      showTapReward(earned);

      if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
    } catch (error) {
      console.error(error);
      toast("Ошибка соединения с сервером");
    } finally {
      tapRequestInProgress = false;
    }
  }

  $("tapButton").addEventListener("pointerdown", e => { e.preventDefault(); tap(); });

  $("dailyButton").addEventListener("click", async () => {
    if (!tg?.initData) {
      toast("Открой игру через Telegram");
      return;
    }
    try {
      const response = await fetch(
        "https://ngfzbrjdxdaywkzyczpy.supabase.co/functions/v1/super-function",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": "sb_publishable_h9CWrhFllGgg5McImin1wA_0LepaUC5",
            "Authorization": "Bearer sb_publishable_h9CWrhFllGgg5McImin1wA_0LepaUC5",
            "x-telegram-init-data": tg.initData
          },
          body: JSON.stringify({ action: "claim_daily" })
        }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Ошибка сервера");
      state.balance = Number(result.score);
      state.lastDaily = todayKey();
      toast("+500 очков! Бонус получен.");
      render();
    } catch (error) {
      console.error(error);
      toast(error.message);
    }
  });

  $("taskTapButton").addEventListener("click", () => {
    if (state.taps < 100 || state.tapTaskClaimed) return;
    state.balance += 250; state.tapTaskClaimed = true; toast("+250 очков за задание!"); render();
  });
  $("taskDailyButton").addEventListener("click", () => {
    if (state.lastDaily !== todayKey() || state.dailyTaskClaimed) return;
    state.balance += 250; state.dailyTaskClaimed = true; toast("+250 очков за задание!"); render();
  });
  $("buyTap").addEventListener("click", () => {
    if (state.balance < state.tapUpgradeCost) return;
    state.balance -= state.tapUpgradeCost; state.tapPower += 1;
    state.tapUpgradeCost = Math.ceil(state.tapUpgradeCost * 1.8);
    toast("Сила нажатия улучшена!"); render();
  });
  $("buyEnergy").addEventListener("click", () => {
    if (state.balance < state.energyUpgradeCost) return;
    state.balance -= state.energyUpgradeCost; state.maxEnergy += 100; state.energy += 100;
    state.energyUpgradeCost = Math.ceil(state.energyUpgradeCost * 1.8);
    toast("Максимум энергии увеличен!"); render();
  });

  const panels = { game: null, tasks: $("tasksPanel"), boost: $("boostPanel"), leaders: $("leadersPanel") };
  document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b === btn));
    Object.entries(panels).forEach(([key, panel]) => { if (panel) panel.hidden = key !== btn.dataset.tab; });
    $("balance").closest(".balance-area").hidden = btn.dataset.tab !== "game";
    $("beast-stage").hidden = btn.dataset.tab !== "game";
    $("daily-card").hidden = btn.dataset.tab !== "game";
    document.querySelector(".energy-area").hidden = btn.dataset.tab !== "game";
  }));

  const user = tg?.initDataUnsafe?.user;
  const displayName = user?.username ? "@" + user.username : (user?.first_name || "PLAYER");
  $("leaderName").textContent = user?.first_name || "Ты";
  render();
  setInterval(render, 1000);
})();
