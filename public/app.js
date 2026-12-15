const views = [...document.querySelectorAll(".view")];
const titles = { personal: "Личное", ideas: "Идеи", archive: "Архив" };
const pageNames = { login: "Вход", home: "Главная", about: "О сайте", sections: "Разделы", editor: "Редактор", personal: "Личное", ideas: "Идеи", archive: "Архив" };
let currentSection = "personal";
let content = { personal: "", ideas: "", archive: "" };
let loggedIn = false;
let isAdmin = false;
let saveTimer;

function analyticsAllowed() { return localStorage.getItem("undeskAnalyticsConsent") === "yes"; }
function sendAnalytics(eventType, page) {
  if (!analyticsAllowed()) return;
  fetch("/api/analytics", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType, page })
  }).catch(() => {});
}
function show(id) {
  views.forEach(v => v.classList.toggle("active", v.id === id));
  sendAnalytics("pageview", id);
}
function setStatus(text) {
  document.getElementById("saveStatus").textContent = text;
}
async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Ошибка запроса");
  return data;
}
async function loadData() {
  const data = await api("/api/data");
  content = { ...content, ...data.content };
  if (document.getElementById("editor").classList.contains("active")) {
    document.getElementById("editorText").value = content[currentSection] || "";
  }
}
async function enter() {
  loggedIn = true;
  document.getElementById("login").classList.remove("active");
  document.querySelectorAll(".topbar nav button, .brand").forEach(el => el.style.display = "");
  const me = await api("/api/me");
  isAdmin = me.isAdmin === true;
  document.getElementById("statsButton").hidden = !isAdmin;
  await loadData();
  show("home");
}
document.getElementById("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const error = document.getElementById("loginError");
  error.textContent = "";
  try {
    await api("/api/login", { method: "POST", body: JSON.stringify({ code: document.getElementById("accessCode").value }) });
    document.getElementById("accessCode").value = "";
    await enter();
  } catch (err) { error.textContent = err.message; }
});
document.querySelectorAll("[data-page]").forEach(el => el.addEventListener("click", () => {
  if (!loggedIn) return;
  show(el.dataset.page);
}));
document.querySelectorAll("[data-section]").forEach(el => el.addEventListener("click", async () => {
  currentSection = el.dataset.section;
  document.getElementById("editorTitle").textContent = titles[currentSection];
  try { await loadData(); } catch {}
  document.getElementById("editorText").value = content[currentSection] || "";
  setStatus("Общие заметки");
  show("editor");
  sendAnalytics("pageview", currentSection);
}));
document.getElementById("saveButton").addEventListener("click", save);
document.getElementById("editorText").addEventListener("input", () => {
  content[currentSection] = document.getElementById("editorText").value;
  setStatus("Есть несохранённые изменения");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 900);
});
async function save() {
  content[currentSection] = document.getElementById("editorText").value;
  setStatus("Сохранение...");
  try {
    const data = await api("/api/data", { method: "PUT", body: JSON.stringify({ content }) });
    content = data.content;
    setStatus("Сохранено на сервере");
  } catch (err) { setStatus("Не удалось сохранить: " + err.message); }
}
document.getElementById("logoutButton").addEventListener("click", async () => {
  try { await api("/api/logout", { method: "POST" }); } catch {}
  loggedIn = false;
  isAdmin = false;
  document.getElementById("statsButton").hidden = true;
  show("login");
});
async function loadStats() {
  const box = document.getElementById("statsContent");
  box.textContent = "Загрузка статистики...";
  try {
    const data = await api("/api/analytics/stats");
    const rows = data.recent.map(item => {
      const date = new Date(item.created_at).toLocaleString("ru-RU");
      const type = item.event_type === "visit" ? "Посещение" : "Раздел";
      const page = pageNames[item.page] || item.page;
      return `<tr><td>${date}</td><td>${type}: ${page}</td><td>${item.device}</td><td>${item.browser}</td></tr>`;
    }).join("");
    box.innerHTML = `
      <div class="stats-summary">
        <div><strong>${data.totals.visits}</strong><span>Посещений</span></div>
        <div><strong>${data.totals.pageviews}</strong><span>Просмотров разделов</span></div>
      </div>
      <h2>Последние события</h2>
      <div class="stats-table-wrap"><table class="stats-table">
        <thead><tr><th>Время</th><th>Событие</th><th>Устройство</th><th>Браузер</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4">Пока нет данных</td></tr>'}</tbody>
      </table></div>`;
  } catch (err) { box.textContent = "Не удалось загрузить статистику: " + err.message; }
}
document.getElementById("adminButton").addEventListener("click", async () => {
  if (!loggedIn) return;
  if (!isAdmin) {
    const code = window.prompt("Введите администраторский код:");
    if (code === null) return;
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify({ code }) });
      isAdmin = true;
      document.getElementById("statsButton").hidden = false;
      show("stats");
      await loadStats();
    } catch (err) {
      window.alert(err.message);
    }
    return;
  }
  show("stats");
  await loadStats();
});
document.getElementById("statsButton").addEventListener("click", async () => {
  if (!loggedIn || !isAdmin) return;
  show("stats");
  await loadStats();
});
document.getElementById("refreshStats").addEventListener("click", loadStats);

function setupConsent() {
  const banner = document.getElementById("analyticsNotice");
  if (localStorage.getItem("undeskAnalyticsConsent")) {
    banner.hidden = true;
    return;
  }
  banner.hidden = false;
  document.getElementById("analyticsAccept").addEventListener("click", () => {
    localStorage.setItem("undeskAnalyticsConsent", "yes");
    banner.hidden = true;
    if (!sessionStorage.getItem("undeskVisitRecorded")) {
      sendAnalytics("visit", document.querySelector(".view.active")?.id || "login");
      sessionStorage.setItem("undeskVisitRecorded", "yes");
    }
  });
  document.getElementById("analyticsDecline").addEventListener("click", () => {
    localStorage.setItem("undeskAnalyticsConsent", "no");
    banner.hidden = true;
  });
}
function makeBinary() {
  const wall = document.getElementById("binaryWall");
  const pattern = "1010101 0101010 0011010 1100101 ";
  for (let i = 0; i < 34; i++) {
    const row = document.createElement("div");
    row.className = "binary-row";
    row.style.top = `${i * 3.2}%`;
    row.style.left = `${(i % 3) * -10}%`;
    row.style.animationDuration = `${45 + (i % 8) * 13}s`;
    row.textContent = pattern.repeat(22);
    wall.appendChild(row);
  }
}
makeBinary();
setupConsent();
checkSession();
setInterval(async () => {
  if (!loggedIn || !document.getElementById("editor").classList.contains("active")) return;
  try {
    const data = await api("/api/data");
    const box = document.getElementById("editorText");
    if (document.activeElement !== box) {
      content = { ...content, ...data.content };
      box.value = content[currentSection] || "";
    }
  } catch {}
}, 5000);
async function checkSession() {
  try {
    const me = await api("/api/me");
    if (me.authenticated) { isAdmin = me.isAdmin === true; await enter(); }
    else show("login");
  } catch { show("login"); }
}
