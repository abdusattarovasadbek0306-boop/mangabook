// Creates/updates the real admin account in Supabase with YOUR password,
// and removes demo accounts (admin123 / user123 / pro123) and test users.
//
// Usage:
//   1. Put ADMIN_EMAIL and ADMIN_PASSWORD into .env.local (never commit it)
//   2. npm run set-admin
//   3. Delete the ADMIN_PASSWORD line from .env.local afterwards
import fs from "node:fs";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const env = {};
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}

const email = (env.ADMIN_EMAIL || "").toLowerCase();
const password = env.ADMIN_PASSWORD || "";

if (!email.includes("@")) {
  console.error("ERROR: .env.local da ADMIN_EMAIL= qatorini to'ldiring.");
  process.exit(1);
}
if (password.length < 10) {
  console.error("ERROR: ADMIN_PASSWORD kamida 10 ta belgidan iborat bo'lsin.");
  process.exit(1);
}
if (["admin123", "password123", "1234567890"].includes(password)) {
  console.error("ERROR: Bu parol juda oddiy. Murakkabroq parol tanlang.");
  process.exit(1);
}

const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const passwordHash = hashPassword(password);

// 1. Find the admin row to reuse (by new email, else any existing admin)
let { data: admin } = await sb
  .from("users")
  .select("id, email")
  .ilike("email", email)
  .maybeSingle();
if (!admin) {
  const { data: anyAdmin } = await sb
    .from("users")
    .select("id, email")
    .eq("role", "admin")
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();
  admin = anyAdmin || null;
}

let adminId;
if (admin) {
  const { error } = await sb
    .from("users")
    .update({ email, password_hash: passwordHash, role: "admin", name: "Admin" })
    .eq("id", admin.id);
  if (error) throw new Error(error.message);
  adminId = admin.id;
  console.log(`Admin yangilandi (id=${adminId}).`);
} else {
  const { data, error } = await sb
    .from("users")
    .insert({ name: "Admin", email, password_hash: passwordHash, role: "admin" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  adminId = data.id;
  console.log(`Yangi admin yaratildi (id=${adminId}).`);
}

// 2. Force re-login: drop all existing sessions of the admin
await sb.from("sessions").delete().eq("user_id", adminId);

// 3. Remove demo + test accounts
const demoEmails = ["admin@mangabook.uz", "user@mangabook.uz", "pro@mangabook.uz"];
const { data: others } = await sb
  .from("users")
  .select("id, email")
  .neq("id", adminId);
const toDelete = (others || []).filter(
  (u) =>
    demoEmails.includes(u.email.toLowerCase()) ||
    /^tester\d*@example\.com$/i.test(u.email)
);
for (const u of toDelete) {
  await sb.from("users").delete().eq("id", u.id);
  console.log(`O'chirildi: ${u.email}`);
}

// 4. Mark demo content as seeded so it is never re-created
await sb
  .from("settings")
  .upsert({ key: "demo_seeded", value: "1" }, { onConflict: "key" });

console.log("\nTayyor! Endi admin panelga shu email va parol bilan kiring.");
console.log("MUHIM: .env.local dan ADMIN_PASSWORD qatorini o'chirib tashlang.");
