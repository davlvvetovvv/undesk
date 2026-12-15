const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieSession = require("cookie-session");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;
const ACCESS_CODE = process.env.ACCESS_CODE;
const SESSION_SECRET = process.env.SESSION_SECRET;
const DATABASE_URL = process.env.DATABASE_URL;

if (!ACCESS_CODE || !SESSION_SECRET || !DATABASE_URL) {
  console.error("Missing ACCESS_CODE, SESSION_SECRET, or DATABASE_URL environment variable.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined
});

app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieSession({
  name: "undesk_session",
  keys: [SESSION_SECRET],
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS shared_content (
      id INTEGER PRIMARY KEY,
      content JSONB NOT NULL DEFAULT '{"personal":"","ideas":"","archive":""}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`INSERT INTO shared_content (id) VALUES (1) ON CONFLICT (id) DO NOTHING`);
}

function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated === true) return next();
  return res.status(401).json({ error: "Нужно войти." });
}

function classifyDevice(ua) {
  if (/ipad|tablet/i.test(ua)) return "Планшет";
  if (/mobi|android|iphone|ipod/i.test(ua)) return "Телефон";
  return "Компьютер";
}
function classifyBrowser(ua) {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/firefox\//i.test(ua)) return "Firefox";
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return "Safari";
  return "Другой";
}

app.post("/api/login", loginLimiter, (req, res) => {
  const code = String(req.body?.code ?? "");
  if (code !== ACCESS_CODE) return res.status(401).json({ error: "Неверный код доступа." });
  req.session = { authenticated: true };
  res.json({ ok: true });
});
app.post("/api/logout", (req, res) => {
  req.session = null;
  res.json({ ok: true });
});
app.get("/api/me", (req, res) => {
  res.json({
    authenticated: req.session?.authenticated === true,
    isAdmin: req.session?.isAdmin === true
  });
});


app.get("/api/data", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT content, updated_at FROM shared_content WHERE id = 1");
    res.json({ content: result.rows[0].content, updatedAt: result.rows[0].updated_at });
  } catch (err) { next(err); }
});

app.put("/api/data", requireAuth, async (req, res, next) => {
  try {
    const allowed = ["personal", "ideas", "archive"];
    const incoming = req.body?.content;
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
      return res.status(400).json({ error: "Некорректные данные." });
    }
    const content = {};
    for (const key of allowed) {
      const value = incoming[key] ?? "";
      if (typeof value !== "string" || value.length > 20000) {
        return res.status(400).json({ error: "Текст слишком длинный или имеет неверный формат." });
      }
      content[key] = value;
    }
    const result = await pool.query(
      `UPDATE shared_content SET content = $1::jsonb, updated_at = NOW()
       WHERE id = 1 RETURNING content, updated_at`,
      [JSON.stringify(content)]
    );
    res.json({ content: result.rows[0].content, updatedAt: result.rows[0].updated_at });
  } catch (err) { next(err); }
});


app.use(express.static("public"));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Внутренняя ошибка сервера." });
});

initDb().then(() => {
  app.listen(PORT, "0.0.0.0", () => console.log(`UNDESK listening on ${PORT}`));
}).catch(err => {
  console.error("Database initialization failed:", err);
  process.exit(1);
});
