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


// Subtle monochrome binary rain background
(function initDigitRain() {
  const canvas = document.getElementById("digitRain");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const chars = "010101001101010";
  const fontSize = 14;
  let columns = [];
  let width = 0;
  let height = 0;
  let raf = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    columns = Array.from({ length: Math.ceil(width / fontSize) }, () =>
      Math.random() * (height / fontSize)
    );
  }

  function draw() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    ctx.fillRect(0, 0, width, height);
    ctx.font = `${fontSize}px monospace`;
    ctx.textAlign = "center";

    for (let i = 0; i < columns.length; i++) {
      const digit = chars[Math.floor(Math.random() * chars.length)];
      const x = i * fontSize + fontSize / 2;
      const y = columns[i] * fontSize;
      ctx.fillStyle = Math.random() > 0.88
        ? "rgba(235, 235, 235, 0.38)"
        : "rgba(180, 180, 180, 0.16)";
      ctx.fillText(digit, x, y);
      if (y > height && Math.random() > 0.975) columns[i] = 0;
      else columns[i] += 0.42 + Math.random() * 0.35;
    }
    if (!reduceMotion) raf = requestAnimationFrame(draw);
  }

  resize();
  ctx.fillStyle = "#080808";
  ctx.fillRect(0, 0, width, height);
  if (!reduceMotion) draw();
  window.addEventListener("resize", resize, { passive: true });
})();
