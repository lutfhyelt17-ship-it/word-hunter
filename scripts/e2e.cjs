/**
 * Tahap 9 — Uji end-to-end WORD HUNTER di browser sungguhan (Playwright).
 *
 * Skrip ini MEMAINKAN game seperti pemain: membuka menu, belajar, menembak,
 * melawan Boss, memuat ulang halaman, dan memeriksa tampilan di berbagai
 * ukuran layar (desktop, tablet, HP miring, HP tegak).
 *
 * Cara menjalankan:
 *   npm run test:e2e                 (menyalakan server Vite sendiri)
 *   node scripts/e2e.cjs http://localhost:5173   (pakai server yang sudah jalan)
 *
 * Butuh paket `playwright` + browser Chromium terpasang di komputer
 * (`npx playwright install chromium` bila belum ada).
 */
const { spawn } = require('node:child_process');
const path = require('node:path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Paket "playwright" belum terpasang. Jalankan: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const ROOT = path.resolve(__dirname, '..');
const PORT = 4179;
let BASE = process.argv[2];
let server = null;

// ---------- utilitas kecil ----------
const results = [];
let failed = 0;
/** Semua context browser yang dibuka tes ini (selalu ditutup sesudahnya). */
const openContexts = new Set();
async function test(name, fn) {
  // E2E_ONLY="kata kunci" → jalankan hanya tes yang namanya mengandung kata itu.
  if (process.env.E2E_ONLY && !name.toLowerCase().includes(process.env.E2E_ONLY.toLowerCase())) return;
  const t0 = Date.now();
  try {
    await fn();
    results.push(`  ✓ ${name} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  } catch (err) {
    failed++;
    results.push(`  ✗ ${name}\n      ${String(err && err.message ? err.message : err).split('\n')[0]}`);
  } finally {
    // Tes yang gagal tidak boleh meninggalkan game yang masih berjalan.
    await Promise.all([...openContexts].map((c) => c.close().catch(() => {})));
    openContexts.clear();
  }
  console.log(results[results.length - 1]);
}
function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

/** Progres buatan: semua level terbuka (untuk uji tampilan/Boss). */
function seedAll() {
  const levels = {};
  for (let i = 1; i <= 10; i++) levels[i] = { stars: 3, best: 100, huntCleared: true, bossCleared: i < 4, bossStars: 2 };
  localStorage.setItem(
    'wordhunter:progress',
    JSON.stringify({ v: 1, data: { highScores: {}, unlocked: 10, levels, words: {}, totals: { games: 5, correct: 40, wrong: 8 }, coins: 240, badges: [] } }),
  );
}

const TOUCH = { isMobile: true, hasTouch: true };
const VIEWS = {
  fhd: { viewport: { width: 1920, height: 1080 } },
  laptop: { viewport: { width: 1280, height: 720 } },
  tablet: { viewport: { width: 1024, height: 768 }, ...TOUCH },
  phone: { viewport: { width: 844, height: 390 }, ...TOUCH },
  smallPhone: { viewport: { width: 640, height: 360 }, ...TOUCH },
  portrait: { viewport: { width: 412, height: 915 }, ...TOUCH },
  portraitSmall: { viewport: { width: 360, height: 640 }, ...TOUCH },
};

async function openPage(browser, view, { seed = null, clear = true, init = null, query = '' } = {}) {
  const ctx = await browser.newContext({ ...VIEWS[view], deviceScaleFactor: 1 });
  openContexts.add(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  if (clear || seed) {
    await page.addInitScript(
      ({ s, c }) => {
        if (sessionStorage.getItem('__e2e_init')) return; // hanya sekali (reload tetap menyimpan progres)
        sessionStorage.setItem('__e2e_init', '1');
        if (c) localStorage.clear();
        if (s) new Function(s)();
      },
      { s: seed ? `(${seed.toString()})()` : null, c: clear },
    );
  }
  if (init) await page.addInitScript(init);
  await page.goto(BASE + query, { waitUntil: 'networkidle' });
  await page.waitForSelector('.menu-panel', { state: 'visible', timeout: 20000 });
  return { ctx, page, errors };
}

const arena = (page, fn, arg) =>
  page.evaluate(
    ({ src, arg }) => {
      const sc = window.__WH__.game.scene.getScene('ArenaScene');
      return new Function('sc', 'arg', `return (${src})(sc, arg)`)(sc, arg);
    },
    { src: fn.toString(), arg },
  );
const waitReady = (page, timeout = 20000) =>
  page.waitForFunction(
    () => {
      const p = document.querySelector('.choice-panel');
      return p && !p.classList.contains('disabled') && p.querySelectorAll('.choice-btn').length === 4;
    },
    null,
    { timeout },
  );
/** Tunggu sampai sesi mode tertentu benar-benar dimulai (bukan arena latar menu). */
const waitMode = (page, mode) =>
  page.waitForFunction((m) => window.__WH__.game.scene.getScene('ArenaScene')?.session?.config.mode === m, mode, { timeout: 20000 });
const currentId = (page) => arena(page, (sc) => sc.session.current.id);
async function answer(page, correct) {
  await waitReady(page);
  const id = await currentId(page);
  const pick = correct
    ? id
    : await page.evaluate((id) => [...document.querySelectorAll('.choice-btn')].map((b) => b.dataset.id).find((x) => x !== id), id);
  await page.click(`.choice-btn[data-id="${pick}"]`);
}
const resultVisible = (page) => page.waitForSelector('.result-overlay:not([hidden])', { timeout: 60000 });

async function startBoss(page, level, practice) {
  await page.click('[data-act="play"]');
  await page.click(`[data-world="${level}"]`);
  await page.click(`[data-level="${level}"][data-kind="boss"]`);
  if (practice) await page.check('.boss-practice-check');
  await page.click('.boss-start');
  await waitMode(page, 'boss');
  await waitReady(page);
}

/** Cek: elemen UI di dalam layar & karakter/papan tidak saling menutupi. */
async function layoutProblems(page) {
  return page.evaluate(() => {
    const sc = window.__WH__.game.scene.getScene('ArenaScene');
    const problems = [];
    const box = (sel) => {
      const e = document.querySelector(sel);
      if (!e || e.closest('[hidden]')) return null;
      const r = e.getBoundingClientRect();
      return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null;
    };
    const overlap = (a, b) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3;
    for (const el of document.querySelectorAll('.hud > *, .choice-btn, .tab-speaker, .boss-hud')) {
      if (el.closest('[hidden]') || getComputedStyle(el).display === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) problems.push(`keluar layar: ${el.className}`);
    }
    // Papan kata (bingkai, tanpa tiang) & Boss dalam koordinat layar.
    const t = sc.target;
    const s = t.scaleX;
    const board = { l: t.x - 180 * s, r: t.x + 180 * s, t: t.y - 425 * s, b: t.y - 85 * s };
    const muzzle = sc.hunter.getMuzzleWorldPoint();
    const hunterHead = sc.hunter.y - 400 * sc.hunter.scaleX;
    const landscape = innerWidth >= innerHeight;
    if (landscape && muzzle.x > board.l) problems.push('senjata katak menembus papan kata');
    const hud = box('.hud');
    const panel = box('.answer-panel');
    const tab = box('.answer-tab');
    const bossHud = box('.boss-hud');
    if (hud && hunterHead < hud.b - 2) problems.push('kepala katak tertutup HUD');
    if (overlap(board, hud)) problems.push('papan kata tertutup HUD');
    if (overlap(board, panel) || overlap(board, tab)) problems.push('papan kata tertutup panel jawaban');
    if (landscape && overlap(board, bossHud)) problems.push('papan kata tertutup bar HP Boss');
    if (sc.boss && landscape) {
      const sp = sc.boss.list[1].getBounds();
      const b = { l: sp.x, r: sp.x + sp.width, t: sp.y, b: sp.y + sp.height };
      if (overlap(b, board)) problems.push('Boss menabrak papan kata');
      if (overlap(b, bossHud)) problems.push('Boss tertutup bar HP');
      if (overlap(b, panel)) problems.push('Boss tertutup panel jawaban');
    }
    if (panel && sc.hunter.y - 6 * sc.hunter.scaleX > panel.t + 2 && landscape) problems.push('kaki katak tertutup panel');
    const btn = document.querySelector('.choice-btn').getBoundingClientRect();
    if (btn.height < 44 || btn.width < 100) problems.push(`tombol terlalu kecil ${Math.round(btn.width)}x${Math.round(btn.height)}`);
    return problems;
  });
}

async function main() {
  if (!BASE) {
    server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
      cwd: ROOT,
      stdio: ['ignore','ignore','inherit'],
    });
    BASE = `http://127.0.0.1:${PORT}/`;
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        /* belum siap */
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const browser = await chromium.launch(process.env.WH_BROWSER ? {executablePath:process.env.WH_BROWSER,args:['--disable-webgl','--disable-dev-shm-usage']} : {});
  console.log(`WORD HUNTER e2e → ${BASE}\n`);

  // 1. Pemain baru: Level 1 dari nol sampai Boss Level 1 kalah → Level 2 terbuka.
  await test('Pemain baru: Learn → Hunt Level 1 → Boss Level 1 → Level 2 terbuka → tersimpan setelah reload', async () => {
    const { page, errors } = await openPage(browser, 'laptop');
    await page.click('[data-act="play"]');
    expect(await page.isDisabled('[data-level="1"][data-kind="boss"]'), 'Boss Level 1 harus terkunci sebelum Hunt');
    await page.click('[data-level="1"][data-kind="hunt"]');
    await page.waitForSelector('.learn-card');
    expect((await page.$$('.learn-card')).length === 10, 'LearnScreen harus menampilkan 10 kata');
    await page.click('.learn-start');
    await waitMode(page, 'level');
    for (let i = 0; i < 10; i++) await answer(page, true);
    await resultVisible(page);
    expect(await arena(page, (sc) => sc.session.summary().won), 'Hunt Level 1 harus menang setelah 10 jawaban benar');
    // Lanjut ke Boss dari layar hasil.
    await page.click('.result-panel [data-act="boss"]');
    await page.click('.boss-start');
    await waitMode(page, 'boss');
    const total = await arena(page, (sc) => sc.session.state().questionTotal);
    expect(total === 10, `Boss Level 1 harus 10 soal, dapat ${total}`);
    const seen = new Set();
    while (!(await page.isVisible('.result-overlay'))) {
      await waitReady(page).catch(() => {});
      if (await page.isVisible('.result-overlay')) break;
      const id = await currentId(page);
      expect(!seen.has(id), `kata ${id} muncul dua kali dalam satu Boss Battle`);
      seen.add(id);
      await answer(page, true);
      await page.waitForTimeout(150);
    }
    await resultVisible(page);
    const won = await arena(page, (sc) => sc.session.summary().won);
    expect(won, 'Boss Level 1 harus kalah setelah semua jawaban benar');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.menu-panel');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wordhunter:progress')).data);
    expect(saved.unlocked >= 2, 'Level 2 harus terbuka & tersimpan');
    expect(saved.levels[1].bossCleared, 'Boss Level 1 harus tercatat kalah');
    const hist = Object.values(saved.words).filter((w) => w.seen > 0);
    expect(hist.length >= 10 && hist.every((w) => w.totalMs > 0), 'riwayat jawaban + waktu tiap kata harus tersimpan');
    await page.click('[data-act="play"]');
    expect(!(await page.isDisabled('[data-level="2"][data-kind="hunt"]')), 'Hunt Level 2 harus bisa dimainkan');
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  // 2. Boss: salah terus → pemain kalah, Boss menyerang, jawaban benar ditampilkan.
  await test('Boss: jawaban salah → Boss menyerang, nyawa berkurang, jawaban benar & speaker tersedia, kalah setelah 3x', async () => {
    const { page, errors } = await openPage(browser, 'phone', { seed: seedAll });
    await startBoss(page, 3, true);
    await answer(page, false);
    await page.waitForSelector('.choice-btn.reveal');
    await page.waitForSelector('.wrong-popup');
    const st = await arena(page, (sc) => sc.session.state());
    expect(st.lives === 2, `nyawa harus 2, dapat ${st.lives}`);
    expect(await page.isEnabled('.tab-speaker'), 'speaker harus aktif untuk mendengar jawaban benar');
    await answer(page, false);
    await answer(page, false);
    await resultVisible(page);
    const won = await arena(page, (sc) => sc.session.summary().won);
    expect(!won, 'pemain seharusnya kalah');
    expect(await page.isVisible('[data-act="again"]'), 'tombol ulangi harus ada');
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  // 3. Timer per soal habis → dihitung salah.
  await test('Boss: waktu per soal habis → dihitung salah & lanjut soal berikutnya', async () => {
    const { page, errors } = await openPage(browser, 'tablet', { seed: seedAll });
    await startBoss(page, 2, false);
    const limit = await arena(page, (sc) => sc.session.config.questionTimeLimit);
    expect(limit > 0, 'Boss non-latihan harus punya batas waktu per soal');
    await page.waitForFunction(() => window.__WH__.game.scene.getScene('ArenaScene').session.state().wrong >= 1, null, { timeout: (limit + 4) * 1000 });
    await waitReady(page);
    const st = await arena(page, (sc) => sc.session.state());
    expect(st.questionNo === 2, `harus lanjut ke soal 2, dapat ${st.questionNo}`);
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  // 4. Pause & keyboard.
  await test('Desktop: tombol 1–4 menjawab, Escape menjeda & melanjutkan', async () => {
    const { page, errors } = await openPage(browser, 'laptop', { seed: seedAll });
    await startBoss(page, 4, true);
    const id = await currentId(page);
    const idx = await page.evaluate((id) => [...document.querySelectorAll('.choice-btn')].findIndex((b) => b.dataset.id === id), id);
    await page.keyboard.press(String(idx + 1));
    await page.waitForFunction(() => window.__WH__.game.scene.getScene('ArenaScene').session.state().correct === 1);
    await waitReady(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    expect(await arena(page, (sc) => sc.scene.isPaused()), 'game harus terjeda');
    expect(await page.isVisible('.pause-buttons'), 'layar jeda harus tampil');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const st = await page.evaluate(() => ({ paused: window.__WH__.game.scene.isPaused('ArenaScene'), overlay: window.__WH__.ui.pause.visible }));
    expect(!st.paused && !st.overlay, `game harus lanjut (${JSON.stringify(st)})`);
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  // 5. Data rusak di LocalStorage tidak membuat game macet.
  await test('Data simpanan rusak → game tetap terbuka dengan progres baru', async () => {
    const { page, errors } = await openPage(browser, 'laptop', {
      seed: () => localStorage.setItem('wordhunter:progress', '{"v":1,"data":{"unlocked":"x","words":{"a":{"seen":-5}},"levels":7'),
    });
    await page.click('[data-act="play"]');
    expect((await page.$$('.world-node')).length === 10, 'peta level harus tampil');
    expect(errors.filter((e) => !/storage|JSON|simpan/i.test(e)).length === 0, `console error: ${errors[0]}`);
  });

  // 6. Tata letak di semua ukuran layar.
  for (const view of ['fhd', 'laptop', 'tablet', 'phone', 'smallPhone']) {
    await test(`Tata letak landscape ${view} (${VIEWS[view].viewport.width}×${VIEWS[view].viewport.height}): tidak ada yang tertutup/keluar layar`, async () => {
      const { page, errors } = await openPage(browser, view, { seed: seedAll });
      await startBoss(page, 5, true);
      await page.waitForTimeout(700); // Boss selesai animasi masuk
      const problems = await layoutProblems(page);
      expect(problems.length === 0, problems.join('; '));
      // Mode level biasa juga.
      await page.click('.hud-pause');
      await page.click('.pause-buttons [data-action="menu"]');
      await page.click('[data-act="play"]');
      await page.click('[data-world="2"]');
    await page.click('[data-level="2"][data-kind="hunt"]');
      await page.click('.learn-start');
      await waitMode(page, 'level');
      await waitReady(page);
      const p2 = await layoutProblems(page);
      expect(p2.length === 0, 'mode level: ' + p2.join('; '));
      expect(errors.length === 0, `console error: ${errors[0]}`);
      });
  }

  // 7. HP tegak.
  for (const view of ['portrait', 'portraitSmall']) await test(`HP tegak ${view}: muncul ajakan memutar HP + game dijeda; "Tetap main tegak" memakai layout tegak`, async () => {
    const { page, errors } = await openPage(browser, view, { seed: seedAll });
    expect(!(await page.isVisible('.rotate-overlay')), 'menu tidak perlu ajakan memutar');
    await page.click('[data-act="play"]');
    await page.click('[data-world="4"]');
    await page.click('[data-level="4"][data-kind="boss"]');
    await page.click('.boss-start');
    await waitMode(page, 'boss');
    await page.waitForSelector('.rotate-overlay:not([hidden])');
    expect(await arena(page, (sc) => sc.scene.isPaused()), 'game harus dijeda selama ajakan memutar');
    await page.click('.rotate-keep');
    await waitReady(page);
    expect(!(await arena(page, (sc) => sc.scene.isPaused())), 'game harus lanjut');
    const problems = await layoutProblems(page);
    expect(problems.length === 0, problems.join('; '));
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  // 8. Layar menu di HP miring: panel muat / bisa digulir, tombol terjangkau.
  await test('HP miring: Menu, Peta Level, Pengaturan, Review & Hasil muat di layar', async () => {
    const { page, errors } = await openPage(browser, 'smallPhone', { seed: seedAll });
    const fits = (sel) =>
      page.evaluate((sel) => {
        const el = document.querySelector(sel);
        const r = el.getBoundingClientRect();
        const scrollable = el.scrollHeight > el.clientHeight + 1 || [...el.querySelectorAll('*')].some((c) => c.scrollHeight > c.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(c).overflowY));
        return (r.top >= -1 && r.bottom <= innerHeight + 1) || scrollable ? null : `${sel} ${Math.round(r.top)}..${Math.round(r.bottom)} > ${innerHeight}`;
      }, sel);
    const bad = [];
    bad.push(await fits('.menu-panel'));
    await page.click('[data-act="play"]');
    bad.push(await fits('.levels-panel'));
    await page.click('.levels-panel .btn-close');
    await page.click('[data-act="settings"]');
    bad.push(await fits('.settings-panel'));
    await page.click('.settings-panel .btn-close');
    await page.click('[data-act="review"]');
    bad.push(await fits('.review-panel'));
    await page.click('.review-panel .btn-close');
    await startBoss(page, 1, true);
    for (let i = 0; i < 3; i++) await answer(page, false);
    await resultVisible(page);
    bad.push(await fits('.result-panel'));
    await page.click('.result-panel [data-act="menu"]');
    await page.waitForSelector('.menu-panel', { state: 'visible' });
    const problems = bad.filter(Boolean);
    expect(problems.length === 0, problems.join('; '));
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  // ───────────── UPGRADE: Mode Suara & gaya faceless ─────────────
  /** Pengenal suara PALSU: hasilnya diambil dari antrean window.__heard. */
  const MOCK_RECOGNITION = () => {
    window.__heard = [];
    window.__starts = 0;
    window.SpeechRecognition = class {
      start() {
        window.__starts++;
        setTimeout(() => {
          const t = window.__heard.shift();
          if (t === '__silence') { this.onerror?.({ error: 'no-speech' }); this.onend?.(); return; }
          if (t === '__denied') { this.onerror?.({ error: 'not-allowed' }); this.onend?.(); return; }
          this.onresult?.({ results: [(t ?? '').split('|').map((x) => ({ transcript: x }))] });
          this.onend?.();
        }, 150);
      }
      stop() {}
      abort() {}
    };
  };
  const say = async (page, ...heard) => {
    await page.evaluate((h) => window.__heard.push(...h), heard);
    await page.click('.mic-btn', { force: true });
  };
  const sessionNow = (page) => arena(page, (sc) => sc.session.state());
  const waitVoiceReady = (page) =>
    page.waitForFunction(
      () => {
        const p = document.querySelector('.choice-panel.voice-mode');
        return p && !p.classList.contains('disabled') && p.querySelector('.mic-btn')?.dataset.state === 'idle';
      },
      null,
      { timeout: 20000 },
    );

  await test('Mode Suara: ucapan benar menembak, salah pertama gratis, salah kedua dihitung salah, hening tanpa hukuman', async () => {
    const { page, errors } = await openPage(browser, 'laptop', { seed: seedAll, init: MOCK_RECOGNITION });
    await page.click('[data-act="voice"]');
    expect((await page.textContent('[data-act="voice"] span')).includes('NYALA'), 'mode suara harus NYALA');
    await page.click('[data-act="time"]');
    await waitMode(page, 'time');
    await waitVoiceReady(page);
    expect(await page.isHidden('.choice-grid'), 'tombol pilihan harus tersembunyi di mode suara');
    expect(await page.isVisible('.mic-btn'), 'tombol mikrofon harus terlihat');
    // hening → tidak ada hukuman
    await say(page, '__silence');
    await page.waitForFunction(() => document.querySelector('.mic-btn').dataset.state === 'idle' && window.__starts >= 1);
    expect((await sessionNow(page)).wrong === 0, 'hening tidak boleh dihitung salah');
    // salah pertama = gratis (kesempatan ulang)
    await say(page, 'xylophone');
    await page.waitForFunction(() => document.querySelector('.tab-text').textContent.includes('Hampir'));
    expect((await sessionNow(page)).wrong === 0, 'salah pertama harus gratis');
    // salah kedua = dihitung salah
    await waitVoiceReady(page);
    await say(page, 'xylophone');
    await page.waitForFunction(() => window.__WH__.game.scene.getScene('ArenaScene').session.state().wrong === 1, null, { timeout: 15000 });
    // benar (lewat salah satu alternatif dengar) = poin
    await waitReady2(page);
    const english = await arena(page, (sc) => sc.session.current.english);
    await say(page, 'blah|' + english);
    await page.waitForFunction(() => window.__WH__.game.scene.getScene('ArenaScene').session.state().correct === 1, null, { timeout: 15000 });
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  /** Tunggu soal siap di Mode Suara (tombol mic aktif). */
  async function waitReady2(page) {
    await waitVoiceReady(page);
  }

  await test('Mode Suara: izin mikrofon ditolak → ada tombol kembali ke pilihan tombol', async () => {
    const { page, errors } = await openPage(browser, 'laptop', { init: MOCK_RECOGNITION });
    await page.click('[data-act="voice"]');
    await page.click('[data-act="practice"]');
    await waitMode(page, 'practice');
    await waitVoiceReady(page);
    await say(page, '__denied');
    await page.waitForSelector('.voice-fallback:not([hidden])');
    await page.click('.voice-fallback');
    await waitReady(page);
    expect(await page.isVisible('.choice-grid'), 'tombol pilihan harus muncul lagi');
    expect(errors.length === 0, `console error: ${errors[0]}`);
  });

  await test('Mode Suara: browser tanpa SpeechRecognition → tetap mode pilihan + pemberitahuan', async () => {
    const { page } = await openPage(browser, 'laptop', {
      init: () => {
        delete window.SpeechRecognition;
        delete window.webkitSpeechRecognition;
      },
    });
    await page.click('[data-act="voice"]');
    expect((await page.textContent('[data-act="voice"] span')).includes('MATI'), 'harus tetap MATI');
    await page.waitForSelector('.toast', { state: 'visible', timeout: 5000 });
    await page.click('[data-act="practice"]');
    await waitMode(page, 'practice');
    await waitReady(page);
  });

  await test('Gaya gambar: default faceless; ?style=classic memuat Boss & katak lama', async () => {
    const bossMarkup = async (query) => {
      const { page, errors } = await openPage(browser, 'laptop', { seed: seedAll, query });
      await startBoss(page, 1, true);
      const svg = await page.evaluate(() => document.querySelector('.boss-hud svg')?.outerHTML ?? '');
      const eyeTexture = await arena(page, (sc) => {
        const c = sc.textures.get('hunter-eyes-open').getSourceImage();
        const g = c.getContext('2d');
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let ink = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 40) ink++;
        return ink;
      });
      expect(errors.length === 0, `console error: ${errors[0]}`);
      return { svg, eyeTexture };
    };
    const faceless = await bossMarkup('');
    const classic = await bossMarkup('?style=classic');
    expect(faceless.svg.length > 100 && !faceless.svg.includes('url(#fg-eye)'), 'Boss faceless tidak boleh punya mata');
    expect(classic.svg.includes('url(#fg-eye)'), 'Boss classic harus punya mata');
    expect(faceless.eyeTexture === 0, 'pemburu faceless tidak boleh punya piksel mata');
    expect(classic.eyeTexture > 1000, 'katak classic harus punya mata');
  });

  await browser.close();
  console.log(`\n${results.length - failed} lulus, ${failed} gagal`);
}

main()
  .catch((err) => {
    console.error(err);
    failed++;
  })
  .finally(() => {
    server?.kill();
    process.exit(failed ? 1 : 0);
  });
