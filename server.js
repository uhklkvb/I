const express = require('express');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const dbFile = path.join(__dirname, 'db', 'database.sqlite');
const db = new sqlite3.Database(dbFile);

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: path.join(__dirname, 'db') }),
  secret: 'keyboard cat change_this_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT
    )`);
});

function requireLogin(req, res, next) {
  if (req.session && req.session.userId) next();
  else res.status(401).json({ ok: false, message: 'غير مسموح - الرجاء تسجيل الدخول' });
}

app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ ok: false, message: 'الحقول فارغة' });
    const hashed = await bcrypt.hash(password, 10);
    const stmt = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
    stmt.run(username, hashed, function (err) {
      if (err) {
        if (err.message.includes('UNIQUE')) return res.status(400).json({ ok: false, message: 'اسم المستخدم مستخدم مسبقاً' });
        return res.status(500).json({ ok: false, message: 'خطأ في السيرفر' });
      }
      req.session.userId = this.lastID;
      req.session.username = username;
      return res.json({ ok: true, message: 'تم التسجيل', id: this.lastID });
    });
    stmt.finalize();
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: 'خطأ غير متوقع' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ ok: false, message: 'الحقول فارغة' });
  db.get('SELECT id, username, password FROM users WHERE username = ?', [username], async (err, row) => {
    if (err) return res.status(500).json({ ok: false, message: 'خطأ في السيرفر' });
    if (!row) return res.status(400).json({ ok: false, message: 'اسم المستخدم او كلمة المرور غير صحيحة' });
    const match = await bcrypt.compare(password, row.password);
    if (!match) return res.status(400).json({ ok: false, message: 'اسم المستخدم او كلمة المرور غير صحيحة' });
    req.session.userId = row.id;
    req.session.username = row.username;
    res.json({ ok: true, message: 'تم تسجيل الدخول' });
  });
});

app.get('/api/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ ok: false, message: 'خطأ أثناء الخروج' });
    res.json({ ok: true, message: 'تم تسجيل الخروج' });
  });
});

app.get('/api/me', requireLogin, (req, res) => {
  res.json({ ok: true, id: req.session.userId, username: req.session.username });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));