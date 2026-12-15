const views = [...document.querySelectorAll(".view")];
const titles = { personal: "Личное", ideas: "Идеи", archive: "Архив" };
const pageNames = { login: "Вход", home: "Главная", about: "О сайте", sections: "Разделы", editor: "Редактор", personal: "Личное", ideas: "Идеи", archive: "Архив" };
let currentSection = "personal";
let content = { personal: "", ideas: "", archive: "" };
let loggedIn = false;
let saveTimer;


function show(id) {
  views.forEach(v => v.classList.toggle("active", v.id === id));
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
  show("login");
});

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
    if (me.authenticated) await enter();
    else show("login");
  } catch { show("login"); }
}
