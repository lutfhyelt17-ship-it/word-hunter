/**
 * Uji end-to-end Naqraa di browser nyata: akun & proyek (Tahap 1) lalu alur
 * produksi lengkap sampai MP4 benar-benar terunduh (Tahap 2).
 * Menjalankan build produksi (`next start`) dalam Mode Lokal dengan folder
 * data sementara, lalu menguji alur pengguna dan otorisasi.
 *
 * Prasyarat: `npm run build`. Jalankan: `npm run test:e2e`.
 * Screenshot disimpan di e2e-artifacts/.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const PORT = Number(process.env.E2E_PORT ?? 3123);
const BASE = `http://127.0.0.1:${PORT}`;
const ART = path.resolve("e2e-artifacts");
const results = [];
const DEFAULT_CHROMIUM = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumPath = process.env.NAQRAA_CHROMIUM_PATH ?? (existsSync(DEFAULT_CHROMIUM) ? DEFAULT_CHROMIUM : "");

/** WAV mono 16-bit berisi nada sinus — audio uji yang dibuat di tempat, bukan aset palsu. */
function makeWav(seconds = 2, rate = 22050) {
  const n = Math.floor(seconds * rate);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 8000), 44 + i * 2);
  return buf;
}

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
    ...(chromiumPath ? { NAQRAA_CHROMIUM_PATH: chromiumPath } : {}),
    // Provider AI sengaja dikosongkan: tes memakai mode DEMO yang berlabel.
    ANTHROPIC_API_KEY: "",
    OPENAI_API_KEY: "",
    ELEVENLABS_API_KEY: "",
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
  const failedRequests = [];
  page.on("response", (r) => r.status() >= 400 && failedRequests.push(`${r.status()} ${r.request().method()} ${r.url()}`));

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
  const prod = { id: "" };
  // Request lewat halaman (bukan page.request) agar cookie sesi `secure` ikut terkirim di http://127.0.0.1.
  const inPage = (url, method = "GET") =>
    page.evaluate(async ([u, m]) => {
      const r = await fetch(u, { method: m });
      const type = r.headers.get("content-type") ?? "";
      const buf = new Uint8Array(await r.arrayBuffer());
      return { status: r.status, type, text: type.includes("video") ? "" : new TextDecoder().decode(buf), size: buf.length, head: Array.from(buf.subarray(0, 12)) };
    }, [url, method]);
  const getWs = async () => JSON.parse((await inPage(`/api/projects/${prod.id}/workspace`)).text);
  // PNG uji: tangkapan layar kecil halaman aplikasi itu sendiri (dibuat saat tes).
  const pngBuffer = await page.screenshot({ clip: { x: 0, y: 0, width: 720, height: 900 } });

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
    const texts = await items.allInnerTexts();
    // Teks: DEMO berlabel (tanpa API key). Gambar, TTS, STT: belum terhubung. Render: lokal (Remotion).
    assert(/Demo/i.test(texts[0]) && !/Belum terhubung/.test(texts[0]), `teks harus DEMO: ${texts[0]}`);
    for (const i of [1, 2, 3]) assert(/Belum terhubung/.test(texts[i]), `provider ${i} harus belum terhubung`);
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

  await step("Alur produksi: proyek pendek 9:16", async () => {
    const cookie = (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
    const r = await fetch(`${BASE}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify({
        title: "Gunung Api Singkat",
        aspectRatio: "9:16",
        settings: { topic: "Bagaimana gunung api meletus", goal: "education", audience: "Pelajar SMP", language: "id", platform: "tiktok", targetDurationSec: 15, tone: "casual", visualStyle: "paper-cutout" },
      }),
    });
    assert(r.status === 201, `status ${r.status}`);
    const { project } = await r.json();
    prod.id = project.id;
  });

  await step("Ide DEMO dibuat & dipilih", async () => {
    await page.goto(`${BASE}/projects/${prod.id}/ideas`);
    await page.getByTestId("generate-ideas").click();
    await page.getByTestId("idea-card").first().waitFor();
    assert((await page.getByTestId("idea-card").count()) >= 3, "minimal 3 ide");
    const text = await page.locator("main").innerText();
    assert(/DEMO/.test(text), "hasil template harus berlabel DEMO");
    await page.getByTestId("choose-idea").first().click();
    await page.waitForFunction(() => document.querySelector('[data-testid="choose-idea"]')?.hasAttribute("disabled"));
    await page.screenshot({ path: `${ART}/11-ideas.png`, fullPage: true });
  });

  await step("Naskah dibuat, scene bisa ditambah & tersimpan", async () => {
    await page.getByTestId("step-script").click();
    await page.waitForURL(/\/script$/);
    await page.getByTestId("generate-script").click();
    await page.getByTestId("scene-item").first().waitFor();
    const before = await page.getByTestId("scene-item").count();
    assert(before >= 2, `scene ${before}`);
    await page.getByTestId("add-scene").click();
    await page.waitForFunction((n) => document.querySelectorAll('[data-testid="scene-item"]').length === n + 1, before);
    await page.reload();
    await page.waitForFunction((n) => document.querySelectorAll('[data-testid="scene-item"]').length === n + 1, before);
    // Hapus scene tambahan agar render tetap singkat.
    const last = (await getWs()).scenes.at(-1);
    const d = await inPage(`/api/scenes/${last.id}`, "DELETE");
    assert(d.status < 300, `hapus scene ${d.status}`);
    await page.screenshot({ path: `${ART}/12-script.png`, fullPage: true });
  });

  await step("Storyboard: unggah gambar ke scene 1", async () => {
    await page.getByTestId("step-storyboard").click();
    await page.waitForURL(/\/storyboard$/);
    await page.getByTestId("story-card").first().waitFor();
    await page.getByTestId("upload-image-0").setInputFiles({ name: "langit.png", mimeType: "image/png", buffer: pngBuffer });
    await page.getByTestId("story-card").first().locator("img").first().waitFor();
    const ws = await getWs();
    assert(ws.visuals.some((v) => v.sceneId === ws.scenes[0].id), "visual scene 1 tersimpan");
    await page.screenshot({ path: `${ART}/13-storyboard.png`, fullPage: true });
  });

  await step("Voice-over: TTS belum terhubung, unggah rekaman sendiri", async () => {
    await page.getByTestId("step-voice").click();
    await page.waitForURL(/\/voice$/);
    await page.getByTestId("voice-row").first().waitFor();
    await page.getByText("TTS belum terhubung").first().waitFor();
    assert((await page.getByTestId("generate-all-voice").count()) === 0, "tombol TTS tidak boleh tampil tanpa provider");
    await page.getByTestId("upload-voice-0").setInputFiles({ name: "narasi.wav", mimeType: "audio/wav", buffer: makeWav(2) });
    await page.waitForFunction(async (id) => {
      const r = await fetch(`/api/projects/${id}/workspace`);
      const ws = await r.json();
      return ws.voiceovers.some((v) => v.sceneId === ws.scenes[0].id && v.status === "ready" && v.assetId);
    }, prod.id, { polling: 500, timeout: 20000 });
    await page.screenshot({ path: `${ART}/14-voice.png`, fullPage: true });
  });

  await step("Subtitle dari naskah (waktu perkiraan) & SRT", async () => {
    await page.getByTestId("step-subtitles").click();
    await page.waitForURL(/\/subtitles$/);
    await page.getByTestId("subs-from-script").click();
    await page.getByTestId("cue-list").locator("li").first().waitFor();
    assert(/perkiraan/i.test(await page.locator("main").innerText()), "harus menandai waktu sebagai perkiraan");
    const srt = await inPage(`/api/projects/${prod.id}/subtitles/srt`);
    assert(srt.status === 200, `srt ${srt.status}`);
    const body = srt.text;
    assert(/^1\r?\n\d\d:\d\d:\d\d,\d{3} --> \d\d:\d\d:\d\d,\d{3}\r?\n\S/.test(body), `format SRT: ${body.slice(0, 80)}`);
    await page.screenshot({ path: `${ART}/15-subtitles.png`, fullPage: true });
  });

  await step("Motion editor menampilkan timeline", async () => {
    await page.getByTestId("step-motion").click();
    await page.waitForURL(/\/motion$/);
    await page.getByTestId("timeline").waitFor();
    await page.screenshot({ path: `${ART}/16-motion.png`, fullPage: true });
  });

  await step("Brand kit dibuat dengan logo", async () => {
    await page.goto(`${BASE}/brand-kit`);
    await page.getByText("Belum ada brand kit").waitFor(); // data sudah dimuat & halaman terhidrasi
    await page.getByTestId("new-brand-kit").click();
    await page.locator("#kit-name").fill("Sains Singkat");
    await page.getByTestId("upload-logo").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: pngBuffer });
    await page.getByRole("img", { name: "Logo" }).waitFor();
    await page.getByTestId("save-brand-kit").click();
    await page.getByTestId("brand-kit-list").getByText("Sains Singkat").waitFor();
    await page.screenshot({ path: `${ART}/17-brand-kit.png`, fullPage: true });
  });

  await step("Render MP4 via UI sampai file benar-benar ada", async () => {
    await page.goto(`${BASE}/projects/${prod.id}/export`);
    await page.getByTestId("render-button").click();
    await page.getByTestId("render-job").first().waitFor();
    assert((await page.getByTestId("download-mp4").count()) === 0, "unduhan tidak boleh tampil sebelum selesai");
    await page.locator('[data-testid="render-job"][data-status="succeeded"], [data-testid="render-job"][data-status="failed"]').first().waitFor({ timeout: 300_000 });
    const status = await page.getByTestId("render-job").first().getAttribute("data-status");
    if (status !== "succeeded") throw new Error(`render gagal: ${await page.getByTestId("render-job").first().innerText()}`);
    const href = await page.getByTestId("download-mp4").first().getAttribute("href");
    const res = await inPage(href);
    assert(res.status === 200, `unduh ${res.status}`);
    assert(/video\/mp4/.test(res.type), `content-type ${res.type}`);
    const ftyp = String.fromCharCode(...res.head.slice(4, 8));
    assert(res.size > 50_000 && ftyp === "ftyp", `MP4 valid (${res.size} byte, ${ftyp})`);
    await page.screenshot({ path: `${ART}/18-export.png`, fullPage: true });
  });

  await step("Tidak ada error di console browser", async () => {
    // 401/404 yang memang diuji di atas boleh muncul sebagai log resource.
    const unexpected = consoleErrors.filter((e) => !/status of (401|404)/.test(e));
    assert(unexpected.length === 0, `error console: ${unexpected.join(" | ")}\nrequest gagal: ${failedRequests.join(" | ")}`);
  });
} catch (err) {
  exitCode = 1;
  for (const p of browser.contexts().flatMap((c) => c.pages())) await p.screenshot({ path: `${ART}/failure.png`, fullPage: true }).catch(() => {});
  console.error(err);
  console.error("--- error browser ---\n" + consoleErrors.join("\n"));
  console.error("--- log server (akhir) ---\n" + serverLog.slice(-3000));
} finally {
  await browser.close();
  server.kill("SIGTERM");
  await rm(dataDir, { recursive: true, force: true });
  for (const r of results) console.log(`${r.ok ? "✓" : "✗"} ${r.name}`);
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} langkah lulus`);
  process.exit(exitCode);
}
