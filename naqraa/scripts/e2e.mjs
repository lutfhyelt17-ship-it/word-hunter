/**
 * Uji end-to-end Naqraa (Tahap 1) di browser nyata.
 * Menjalankan build produksi (`next start`) dalam Mode Lokal dengan folder
 * data sementara, lalu menguji alur pengguna dan otorisasi.
 *
 * Prasyarat: `npm run build`. Jalankan: `npm run test:e2e`.
 * Screenshot disimpan di e2e-artifacts/.
 */
import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const PORT = Number(process.env.E2E_PORT ?? 3123);
const BASE = `http://127.0.0.1:${PORT}`;
const ART = path.resolve("e2e-artifacts");
const results = [];

function step(name, fn) {
  return fn().then(
    () => results.push({ name, ok: true }),
    (err) => {
      results.push({ name, ok: false, err });
      throw err;
    },
  );
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion gagal: ${msg}`);
}

async function waitForServer() {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/api/system/mode`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Server tidak siap");
}

const dataDir = await mkdtemp(path.join(tmpdir(), "naqraa-e2e-"));
await mkdir(ART, { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
  env: {
    ...process.env,
    NODE_ENV: "production",
    NAQRAA_ALLOW_LOCAL_MODE: "true",
    NAQRAA_SESSION_SECRET: "e2e-secret-".padEnd(48, "x"),
    NAQRAA_LOCAL_DATA_DIR: dataDir,
    NEXT_PUBLIC_SUPABASE_URL: "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));

const browser = await chromium.launch();
const consoleErrors = [];
let exitCode = 0;

try {
  await waitForServer();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  page.on("pageerror", (e) => consoleErrors.push(e.message));

  await step("Rute terlindungi mengarah ke login", async () => {
    await page.goto(`${BASE}/dashboard`);
    await page.waitForURL(/\/login\?next=%2Fdashboard/);
  });

  await step("API menolak request tanpa sesi (401)", async () => {
    const r = await fetch(`${BASE}/api/projects`);
    assert(r.status === 401, `status ${r.status}`);
  });

  await step("Validasi formulir daftar", async () => {
    await page.goto(`${BASE}/register`);
    await page.getByRole("button", { name: "Daftar" }).click();
    await page.getByText("Nama minimal 2 karakter").waitFor();
    await page.getByText("Format email tidak valid").waitFor();
    await page.screenshot({ path: `${ART}/01-register-errors.png` });
  });

  await step("Daftar akun & masuk ke dashboard (empty state)", async () => {
    await page.getByLabel("Nama").fill("Rina Pratama");
    await page.getByLabel("Email").fill("rina@example.com");
    await page.getByLabel("Kata sandi").fill("videokeren1");
    await page.getByRole("button", { name: "Daftar" }).click();
    await page.waitForURL(`${BASE}/dashboard`);
    await page.getByText("Video pertama Anda dimulai dari satu topik").waitFor();
    await page.getByText("Halo, Rina").waitFor();
    await page.getByText("Mode Lokal").first().waitFor();
    await page.screenshot({ path: `${ART}/02-dashboard-empty.png` });
  });

  await step("Email yang sama tidak bisa didaftarkan ulang", async () => {
    const r = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: "Lain", email: "rina@example.com", password: "videokeren2" }),
    });
    assert(r.status === 409, `status ${r.status}`);
  });

  await step("Create Project: validasi, ringkasan, simpan", async () => {
    await page.getByRole("link", { name: "Buat Video Baru" }).first().click();
    await page.waitForURL(`${BASE}/projects/new`);
    await page.getByRole("button", { name: "Lanjut ke ringkasan" }).click();
    await page.getByText("Topik minimal 5 karakter").waitFor();
    assert((await page.getByText("Judul wajib diisi").count()) === 0, "judul opsional tidak boleh dianggap wajib");
    await page.screenshot({ path: `${ART}/03-create-errors.png`, fullPage: true });

    await page.getByLabel("Topik atau ide video").fill("Mengapa langit berwarna biru, dijelaskan untuk pelajar SMP");
    await page.getByLabel("Target penonton").fill("Pelajar SMP");
    await page.getByRole("radio", { name: /Blueprint/ }).click();
    await page.getByRole("radio", { name: /16:9/ }).click();
    await page.getByRole("button", { name: "90d" }).click();
    await page.screenshot({ path: `${ART}/04-create-filled.png`, fullPage: true });
    await page.getByRole("button", { name: "Lanjut ke ringkasan" }).click();

    const summary = page.getByTestId("project-summary");
    await summary.waitFor();
    const text = await summary.innerText();
    assert(text.includes("Blueprint / Educational Diagram"), "ringkasan gaya visual");
    assert(text.includes("16:9"), "ringkasan rasio");
    assert(text.includes("1m 30d"), "ringkasan durasi");
    await page.screenshot({ path: `${ART}/05-create-summary.png`, fullPage: true });

    await page.getByRole("button", { name: "Buat proyek" }).click();
    await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/);
    await page.getByTestId("workspace-title").getByText("Mengapa langit berwarna biru", { exact: false }).waitFor();
    await page.screenshot({ path: `${ART}/06-workspace.png`, fullPage: true });
  });

  const projectUrl = page.url();

  await step("Proyek tetap ada setelah refresh", async () => {
    await page.reload();
    await page.getByTestId("workspace-title").waitFor();
    await page.goto(`${BASE}/dashboard`);
    await page.getByTestId("project-card").first().waitFor();
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 1);
  });

  await step("Ubah nama via menu kartu", async () => {
    await page.getByRole("button", { name: /Aksi untuk/ }).first().click();
    await page.getByRole("menuitem", { name: "Ubah nama" }).click();
    const input = page.getByLabel("Judul proyek");
    await input.fill("Langit Biru — Sains Singkat");
    await page.getByRole("button", { name: "Simpan" }).click();
    await page.getByTestId("project-title").getByText("Langit Biru — Sains Singkat").waitFor();
  });

  await step("Duplikasi proyek", async () => {
    await page.getByRole("button", { name: /Aksi untuk/ }).first().click();
    await page.getByRole("menuitem", { name: "Duplikasi" }).click();
    await page.getByText("Langit Biru — Sains Singkat (salinan)").first().waitFor();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 2);
  });

  await step("Buat proyek kedua lewat API lalu cari & filter", async () => {
    const cookie = (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
    const r = await fetch(`${BASE}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({
        title: "Promo Kopi Susu",
        aspectRatio: "1:1",
        settings: { topic: "Promo kopi susu gula aren", goal: "promotion", audience: "Pekerja kantor", language: "id", platform: "reels", targetDurationSec: 30, tone: "casual", visualStyle: "paper-cutout" },
      }),
    });
    assert(r.status === 201, `status ${r.status}`);
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 3);
    await page.screenshot({ path: `${ART}/07-dashboard-list.png`, fullPage: true });

    await page.getByLabel("Cari proyek").fill("kopi");
    await page.waitForURL(/q=kopi/);
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 1);
    await page.reload(); // filter tersimpan di URL
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 1);
    await page.getByRole("button", { name: "Reset filter" }).click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 3);

    await page.getByLabel("Filter rasio").click();
    await page.getByRole("option", { name: "16:9" }).click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 2);
    await page.getByLabel("Filter rasio").click();
    await page.getByRole("option", { name: "Semua rasio" }).click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 3);
  });

  await step("Hapus proyek dengan konfirmasi", async () => {
    const card = page.getByTestId("project-card").filter({ hasText: "Promo Kopi Susu" });
    await card.getByRole("button", { name: /Aksi untuk/ }).click();
    await page.getByRole("menuitem", { name: "Hapus" }).click();
    await page.getByRole("alertdialog").waitFor();
    await page.screenshot({ path: `${ART}/08-delete-confirm.png` });
    await page.getByRole("button", { name: "Hapus permanen" }).click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 2);
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 2);
  });

  await step("Halaman Integrasi menampilkan status jujur", async () => {
    await page.goto(`${BASE}/settings`);
    const list = page.getByTestId("provider-list");
    await list.waitFor();
    const items = list.locator("li");
    assert((await items.count()) === 5, "lima slot provider");
    for (let i = 0; i < 5; i++) {
      const t = await items.nth(i).innerText();
      assert(/Belum terhubung/.test(t) && !/\bTerhubung\b/.test(t.replace(/Belum terhubung/g, "")), `provider ${i} tidak boleh tampil terhubung`);
    }
    await page.screenshot({ path: `${ART}/09-settings.png`, fullPage: true });
  });

  await step("Pengguna lain tidak bisa mengakses proyek ini", async () => {
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto(`${BASE}/register`);
    await p2.getByLabel("Nama").fill("Budi");
    await p2.getByLabel("Email").fill("budi@example.com");
    await p2.getByLabel("Kata sandi").fill("budirahasia9");
    await p2.getByRole("button", { name: "Daftar" }).click();
    await p2.waitForURL(`${BASE}/dashboard`);
    await p2.getByText("Video pertama Anda dimulai dari satu topik").waitFor();
    const id = projectUrl.split("/").pop();
    const cookie = (await ctx2.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
    for (const [method, url] of [
      ["GET", `/api/projects/${id}`],
      ["PATCH", `/api/projects/${id}`],
      ["DELETE", `/api/projects/${id}`],
      ["POST", `/api/projects/${id}/duplicate`],
    ]) {
      const r = await fetch(`${BASE}${url}`, { method, headers: { cookie, "Content-Type": "application/json" }, body: method === "PATCH" ? JSON.stringify({ title: "x" }) : undefined });
      assert(r.status === 404, `${method} ${url} → ${r.status}`);
    }
    await p2.goto(projectUrl);
    await p2.getByText("Proyek tidak ditemukan").waitFor();
    await ctx2.close();
  });

  await step("Cookie sesi palsu ditolak", async () => {
    const r = await fetch(`${BASE}/api/projects`, { headers: { cookie: "naqraa_session=eyJzdWIiOiJ4IiwiZXhwIjo5OTk5OTk5OTk5fQ.palsu" } });
    assert(r.status === 401, `status ${r.status}`);
  });

  await step("Tampilan tablet (768px) dengan menu navigasi", async () => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${BASE}/dashboard`);
    await page.getByTestId("project-card").first().waitFor();
    await page.getByRole("button", { name: "Buka navigasi" }).click();
    await page.getByRole("dialog", { name: "Navigasi" }).waitFor();
    await page.screenshot({ path: `${ART}/10-tablet-nav.png` });
    await page.getByRole("button", { name: "Tutup navigasi" }).first().click();
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await step("Keluar lalu masuk kembali", async () => {
    await page.goto(`${BASE}/dashboard`);
    await page.getByRole("button", { name: "Menu akun" }).click();
    await page.getByRole("menuitem", { name: "Keluar" }).click();
    await page.waitForURL(`${BASE}/login`);
    await page.goto(`${BASE}/dashboard`);
    await page.waitForURL(/\/login/);
    await page.getByLabel("Email").fill("rina@example.com");
    await page.getByLabel("Kata sandi").fill("salah12345");
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.getByText("Email atau kata sandi salah.").waitFor();
    await page.getByLabel("Kata sandi").fill("videokeren1");
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.waitForURL(`${BASE}/dashboard`);
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="project-card"]').length === 2);
  });

  await step("Tidak ada error di console browser", async () => {
    // 401/404 yang memang diuji di atas boleh muncul sebagai log resource.
    const unexpected = consoleErrors.filter((e) => !/status of (401|404)/.test(e));
    assert(unexpected.length === 0, `error console: ${unexpected.join(" | ")}`);
  });
} catch (err) {
  exitCode = 1;
  console.error(err);
  console.error("--- log server (akhir) ---\n" + serverLog.slice(-3000));
} finally {
  await browser.close();
  server.kill("SIGTERM");
  await rm(dataDir, { recursive: true, force: true });
  for (const r of results) console.log(`${r.ok ? "✓" : "✗"} ${r.name}`);
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} langkah lulus`);
  process.exit(exitCode);
}
