import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqliteDb = any;

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "mangabook.db");

declare global {
  // eslint-disable-next-line no-var
  var __mangabookDb: SqliteDb | undefined;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function getTashkentDateString(now = new Date()): string {
  // Uzbekistan is UTC+5 year-round (no DST)
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const tashkent = new Date(utcMs + 5 * 3600_000);
  const y = tashkent.getFullYear();
  const m = String(tashkent.getMonth() + 1).padStart(2, "0");
  const d = String(tashkent.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getSecondsUntilTashkentMidnight(now = new Date()): number {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const tashkent = new Date(utcMs + 5 * 3600_000);
  const secsPassed =
    tashkent.getHours() * 3600 +
    tashkent.getMinutes() * 60 +
    tashkent.getSeconds();
  return Math.max(1, 86400 - secsPassed);
}

export function getDb(): SqliteDb {
  if (!global.__mangabookDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const req = createRequire(import.meta.url);
    const { DatabaseSync } = req("node:sqlite");
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    initSchema(db);
    seedIfEmpty(db);
    global.__mangabookDb = db;
  }
  return global.__mangabookDb;
}

function initSchema(db: SqliteDb) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      pro_until TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS genres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS series (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      alt_title TEXT DEFAULT '',
      slug TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      cover_url TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'Manhua',
      status TEXT NOT NULL DEFAULT 'Davom etmoqda',
      author TEXT DEFAULT 'MANGABOOK Team',
      release_year INTEGER DEFAULT 2025,
      rating REAL DEFAULT 4.8,
      views INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS series_genres (
      series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
      PRIMARY KEY (series_id, genre_id)
    );

    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      chapter_number REAL NOT NULL,
      title TEXT DEFAULT '',
      views INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(series_id, chapter_number)
    );

    CREATE TABLE IF NOT EXISTS chapter_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
      page_number INTEGER NOT NULL,
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_reads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reader_key TEXT NOT NULL,
      chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
      read_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(reader_key, chapter_id, read_date)
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, series_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      chapter_id INTEGER REFERENCES chapters(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pro_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      contact TEXT NOT NULL,
      note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: SqliteDb) {
  const settingsDefaults: [string, string][] = [
    ["site_name", "MANGABOOK"],
    ["pro_price", "20 000"],
    ["daily_free_limit", "7"],
    ["rating_scale", "10"],
    ["telegram_username", ""],
    ["payment_card", ""],
  ];
  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of settingsDefaults) {
    insertSetting.run(k, v);
  }

  // One-time migration: convert existing 5-point ratings to 10-point scale
  const migrated = db
    .prepare("SELECT value FROM settings WHERE key = 'rating_migrated_to_10'")
    .get() as { value: string } | undefined;
  if (!migrated) {
    db.prepare(
      "UPDATE series SET rating = ROUND(MIN(10.0, rating * 2.0), 1) WHERE rating <= 5.0"
    ).run();
    db.prepare(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('rating_migrated_to_10', '1')"
    ).run();
  }

  const userCount = (
    db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }
  ).c;

  if (userCount === 0) {
    const insertUser = db.prepare(
      "INSERT INTO users (name, email, password_hash, role, pro_until) VALUES (?, ?, ?, ?, ?)"
    );
    const futurePro = new Date(
      Date.now() + 30 * 24 * 3600 * 1000
    ).toISOString();

    insertUser.run(
      "Admin",
      "admin@mangabook.uz",
      hashPassword("admin123"),
      "admin",
      futurePro
    );
    insertUser.run(
      "Jasur (Bepul)",
      "user@mangabook.uz",
      hashPassword("user123"),
      "user",
      null
    );
    insertUser.run(
      "Sardor (PRO)",
      "pro@mangabook.uz",
      hashPassword("pro123"),
      "user",
      futurePro
    );
  }

  const genreCount = (
    db.prepare("SELECT COUNT(*) as c FROM genres").get() as { c: number }
  ).c;

  if (genreCount === 0) {
    const genreList: [string, string][] = [
      ["Komediya", "komediya"],
      ["Jangari", "jangari"],
      ["Murim", "murim"],
      ["Fantastika", "fantastika"],
      ["Sarguzasht", "sarguzasht"],
      ["Romantika", "romantika"],
      ["Reinkarnatsiya", "reinkarnatsiya"],
      ["Isekai", "isekai"],
      ["Drama", "drama"],
      ["Sehrgarlik", "sehrgarlik"],
    ];
    const insertGenre = db.prepare(
      "INSERT INTO genres (name, slug) VALUES (?, ?)"
    );
    for (const [name, slug] of genreList) {
      insertGenre.run(name, slug);
    }
  }

  const seriesCount = (
    db.prepare("SELECT COUNT(*) as c FROM series").get() as { c: number }
  ).c;

  if (seriesCount === 0) {
    const demoSeries = [
      {
        title: "Qilich Ustasi: Soya Yo'li",
        alt_title: "Sword Master of the Shadow Peak",
        slug: "qilich-ustasi-soya-yoli",
        description:
          "Qadimiy Murim olamida oddiy shogird sifatida boshlagan Lin Chen tasodifan Samoviy Qilich ruhini uyg'otadi. Endi u yetti buyuk mazhabga qarshi chiqib, eng yuqori cho'qqiga ko'tarilishi kerak.",
        cover_url: "/covers/qilich-ustasi.jpg",
        type: "Manhua",
        status: "Davom etmoqda",
        author: "Chen Feng",
        release_year: 2025,
        rating: 9.8,
        views: 48200,
        is_featured: 1,
        genres: ["murim", "jangari", "sarguzasht", "fantastika"],
        chapterCount: 10,
      },
      {
        title: "Omadli Sehrgar: Oltin Mo'jiza",
        alt_title: "The Luckiest Archmage",
        slug: "omadli-sehrgar-oltin-mojiza",
        description:
          "Sehrgarlik akademiyasidan haydalish arafasida turgan dangasa talaba Arslon tasodifan 999% omad tizimiga ega bo'ladi. Har safar jiddiy xato qilsa, natijasi kulgili darajada ajoyib g'alabaga aylanib ketadi!",
        cover_url: "/covers/omadli-sehrgar.svg",
        type: "Manhua",
        status: "Davom etmoqda",
        author: "Li Hao",
        release_year: 2026,
        rating: 9.7,
        views: 39600,
        is_featured: 1,
        genres: ["komediya", "fantastika", "sehrgarlik", "sarguzasht"],
        chapterCount: 10,
      },
      {
        title: "Soya Ovchisi: Zindon Tizimi",
        alt_title: "Shadow Hunter System",
        slug: "soya-ovchisi-zindon-tizimi",
        description:
          "Dunyo bo'ylab sirli darvozalar ochilib, maxluqlar paydo bo'lganida, eng kuchsiz E-darajali ovchi Bekzod o'ziga xos yashirin tizimga ulanadi. Har bir jang uni afsonaviy Soya Hukmdoriga aylantiradi.",
        cover_url: "/covers/soya-ovchisi.svg",
        type: "Manhwa",
        status: "Davom etmoqda",
        author: "Park Jin-Woo",
        release_year: 2025,
        rating: 9.6,
        views: 54100,
        is_featured: 1,
        genres: ["jangari", "fantastika", "sarguzasht"],
        chapterCount: 9,
      },
      {
        title: "Qirolicha Qaytishi: Ikkinchi Hayot",
        alt_title: "Return of the Silver Empress",
        slug: "qirolicha-qaytishi-ikkinchi-hayot",
        description:
          "Xiyonat tufayli taxtdan ayrilgan malika Elara 10 yil orqaga qaytadi. Bu safar u nafaqat dushmanlaridan o'ch oladi, balki imperiyaning eng qudratli hukmdoriga aylanadi.",
        cover_url: "/covers/qirolicha-qaytishi.jpg",
        type: "Manhwa",
        status: "Davom etmoqda",
        author: "Seo Yeon",
        release_year: 2026,
        rating: 9.4,
        views: 31400,
        is_featured: 0,
        genres: ["romantika", "reinkarnatsiya", "drama", "fantastika"],
        chapterCount: 8,
      },
      {
        title: "Ajdarho Merosi: Olovli Jangchi",
        alt_title: "Legacy of the Crimson Dragon",
        slug: "ajdarho-merosi-olovli-jangchi",
        description:
          "Qadimgi olovli ajdarho qonini meros qilib olgan yosh jangchi o'z qabilasini himoya qilish uchun xavfli sarguzashtga otlanadi. Yo'lda uni ham jiddiy janglar, ham kulgili do'stlar kutmoqda.",
        cover_url: "/covers/ajdarho-merosi.svg",
        type: "Manhua",
        status: "Davom etmoqda",
        author: "Wang Lei",
        release_year: 2025,
        rating: 9.2,
        views: 27900,
        is_featured: 0,
        genres: ["jangari", "komediya", "murim", "sarguzasht"],
        chapterCount: 8,
      },
      {
        title: "Boshqa Dunyoda Choyxona Ochdim",
        alt_title: "Opening a Teahouse in Another World",
        slug: "boshqa-dunyoda-choyxona-ochdim",
        description:
          "Oddiy oshpaz sehrli olamga tushib qoladi va qahramon bo'lish o'rniga tinchgina choyxona ochadi. Ammo uning palovi va choyi shu qadar mazaliki, hatto qora imperator va ajdarholar ham navbatga turadi!",
        cover_url: "/covers/choyxona-isekai.svg",
        type: "Manga",
        status: "Tugallangan",
        author: "Takahashi Ren",
        release_year: 2024,
        rating: 9.5,
        views: 42300,
        is_featured: 0,
        genres: ["komediya", "isekai", "fantastika"],
        chapterCount: 8,
      },
    ];

    const insertSeries = db.prepare(`
      INSERT INTO series (title, alt_title, slug, description, cover_url, type, status, author, release_year, rating, views, is_featured, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const findGenre = db.prepare("SELECT id FROM genres WHERE slug = ?");
    const insertSeriesGenre = db.prepare(
      "INSERT OR IGNORE INTO series_genres (series_id, genre_id) VALUES (?, ?)"
    );
    const insertChapter = db.prepare(
      "INSERT INTO chapters (series_id, chapter_number, title, views, created_at) VALUES (?, ?, ?, ?, ?)"
    );
    const insertPage = db.prepare(
      "INSERT INTO chapter_pages (chapter_id, page_number, image_url) VALUES (?, ?, ?)"
    );

    const chapterTitles = [
      "Yangi boshlanish",
      "Sirli uchrashuv",
      "Kutilmagan sinov",
      "Yashirin kuch uyg'onishi",
      "Birinchi jang",
      "Qorong'u g'or siri",
      "Raqibning tuzog'i",
      "Hal qiluvchi zarba",
      "Yangi ittifok",
      "Afsona boshlanmoqda",
    ];

    demoSeries.forEach((s, idx) => {
      const updatedIso = new Date(
        Date.now() - idx * 3 * 3600 * 1000
      ).toISOString();
      const res = insertSeries.run(
        s.title,
        s.alt_title,
        s.slug,
        s.description,
        s.cover_url,
        s.type,
        s.status,
        s.author,
        s.release_year,
        s.rating,
        s.views,
        s.is_featured,
        updatedIso
      );
      const seriesId = Number(res.lastInsertRowid);

      for (const gSlug of s.genres) {
        const g = findGenre.get(gSlug) as { id: number } | undefined;
        if (g) insertSeriesGenre.run(seriesId, g.id);
      }

      for (let ch = 1; ch <= s.chapterCount; ch++) {
        const chCreated = new Date(
          Date.now() - (s.chapterCount - ch) * 18 * 3600 * 1000 - idx * 3600 * 1000
        ).toISOString();
        const chRes = insertChapter.run(
          seriesId,
          ch,
          chapterTitles[(ch - 1) % chapterTitles.length],
          Math.floor(400 + Math.random() * 2500),
          chCreated
        );
        const chapterId = Number(chRes.lastInsertRowid);
        for (let p = 1; p <= 4; p++) {
          insertPage.run(
            chapterId,
            p,
            `/api/demo-page/${s.slug}/${ch}/${p}`
          );
        }
      }
    });

    // Add a couple of starter Uzbek comments
    const firstUser = db
      .prepare("SELECT id FROM users WHERE email = 'user@mangabook.uz'")
      .get() as { id: number } | undefined;
    const firstSeries = db
      .prepare("SELECT id FROM series WHERE slug = 'qilich-ustasi-soya-yoli'")
      .get() as { id: number } | undefined;
    if (firstUser && firstSeries) {
      db.prepare(
        "INSERT INTO comments (user_id, series_id, content) VALUES (?, ?, ?)"
      ).run(
        firstUser.id,
        firstSeries.id,
        "Juda zo'r tarjima bo'libdi! Davomini kutib qolamiz 🔥"
      );
    }
  }
}

export function getSettings(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings").all() as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}
