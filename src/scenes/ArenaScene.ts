import { settings } from '../systems/Settings';
import Phaser from 'phaser';
import { SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getViewport } from '../core/services';
import { artScale } from '../art/TextureFactory';
import { ensureItemTexture, itemTextureKey } from '../art/itemArt';
import { BOSS_UNITS } from '../art/bossArt';
import { VOCABULARY, type VocabEntry } from '../data/vocabulary';
import { getBoss } from '../data/bosses';
import { ArenaBackground } from '../entities/ArenaBackground';
import { BossActor } from '../entities/BossActor';
import { Hunter } from '../entities/Hunter';
import { HunterAnimator } from '../entities/HunterAnimator';
import { Projectile, type ProjectileResult } from '../entities/Projectile';
import { Target } from '../entities/Target';
import { configFor, GameSession, type AnswerOutcome, type GameMode } from '../systems/GameSession';
import { getLevel } from '../systems/Levels';
import { progress } from '../systems/ProgressStore';
import { matchSpoken } from '../systems/SpeechMatcher';
import { pronunciation } from '../systems/PronunciationManager';

export interface ArenaStartData {
  mode?: GameMode;
  levelId?: number;
  /** Boss Battle: Practice Boss (tanpa batas waktu per soal). */
  practice?: boolean;
}

/**
 * ArenaScene: arena hutan tempat pemburu menembak target.
 *
 * Phase 5–6: jawaban diperiksa oleh GameSession.
 *   BENAR → bidik, tembak, target hancur, skor + bonus beruntun, kata baru.
 *   SALAH → tidak menembak, target tetap, "WRONG ANSWER", nyawa berkurang
 *           (kecuali Practice; di Practice jawaban benar ditampilkan).
 * Timer berjalan di update() dan berhenti saat pause / animasi tembakan.
 */
/** Semua kata bahasa Inggris di kurikulum (untuk menolak salah-dengar ke kata lain). */
const ENGLISH_WORDS: ReadonlySet<string> = new Set(VOCABULARY.map((v) => v.english));

export class ArenaScene extends Phaser.Scene {
  background!: ArenaBackground;
  hunter!: Hunter;
  anim!: HunterAnimator;
  target!: Target;
  session!: GameSession;
  /** Hanya ada saat Boss Battle. */
  boss: BossActor | null = null;
  private busy = false;
  /** >0 = timer dihentikan sementara (animasi tembakan / target muncul). */
  private frozen = 0;
  private finished = false;
  private lastShownSecond = -1;
  private unsubscribe: Array<() => void> = [];

  constructor() {
    super(SCENES.arena);
  }

  create(data: ArenaStartData = {}): void {
    const vp = getViewport();
    this.busy = false;
    this.frozen = 0;
    this.finished = false;
    this.lastShownSecond = -1;
    const mode = data.mode ?? 'time';
    const levelId = data.levelId ?? 1;
    // Riwayat belajar dipakai Boss Battle untuk memilih soal secara adaptif.
    this.session = new GameSession(configFor(mode, levelId, { practice: data.practice }), VOCABULARY, Math.random, {
      stats: progress.get().words,
    });

    this.background = new ArenaBackground(this, levelId);
    this.hunter = new Hunter(this, 0, 0).setDepth(10);
    // Boss berdiri di belakang papan kata (depth lebih kecil dari target).
    if (mode === 'boss') {
      this.boss = new BossActor(this).setDepth(8);
      void this.boss.load(getBoss(levelId).icon, vp.dpr);
    }
    this.target = new Target(this, 0, 0, vp.dpr * 1.5).setDepth(9);
    this.target.setWord('', 'item-apple');
    this.target.setVisible(false);
    this.applyLayout(vp.layout);
    this.anim = new HunterAnimator(this, this.hunter);
    if (!settings.get().quick) {
      const run = mode === 'boss' || mode === 'time';
      const stride = { t: 0 };
      this.tweens.add({
        targets: stride, t: 1, duration: 370,
        onUpdate: () => {
          const phase = stride.t * Math.PI * (run ? 4 : 2);
          const step = Math.sin(phase);
          this.hunter.rig.setPosition(-(run ? 116 : 66)*(1-stride.t),-Math.abs(step)*7);
          this.hunter.legs.forEach((leg,i) => {
            const swing = step*(i ? 1 : -1);
            if (leg.texture.key.startsWith('kid-')) leg.setPosition(swing * 12,-Math.max(swing,0)*9);
          });
        },
      });
    }

    this.unsubscribe.push(
      bus.on('layout:changed', (L) => this.applyLayout(L)),
      bus.on('game:pause', () => this.scene.pause()),
      bus.on('game:resume', () => this.scene.resume()),
      bus.on('answer:choose', ({ id }) => void this.handleChoice(id)),
      bus.on('practice:skip', () => void this.skip()),
      bus.on('voice:heard', ({ transcripts }) => void this.handleVoice(transcripts)),
      bus.on('debug:anim', ({ name }) => void this.runAnimation(name)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach((u) => u());
      this.unsubscribe = [];
      pronunciation.stop();
      this.anim.destroy();
      this.background.destroy();
      this.boss?.destroy();
      this.boss = null;
    });

    const level = mode === 'level' ? getLevel(levelId) : null;
    bus.emit('session:start', {
      mode,
      levelId: mode === 'boss' ? levelId : (level?.id ?? null),
      levelName: level?.name ?? null,
      goal: level?.goal ?? null,
    });
    this.emitState();
    bus.emit('game:ready', { width: vp.cssWidth, height: vp.cssHeight });

    // Kata pertama: tunggu gambarnya siap, lalu target naik dari tanah.
    this.setBusy(true);
    void this.showWord(this.session.current).finally(() => this.setBusy(false));
  }

  update(_time: number, delta: number): void {
    if (this.finished || this.frozen > 0) return;
    const ended = this.session.tick((delta / 1000) * this.time.timeScale);
    const left = this.session.state().timeLeft;
    if (left !== null && Math.ceil(left) !== this.lastShownSecond) {
      this.lastShownSecond = Math.ceil(left);
      this.emitState();
    }
    // Boss Battle: bar waktu per soal perlu update tiap frame (bukan per detik).
    if (this.session.config.mode === 'boss' && this.session.config.questionTimeLimit) this.emitState();
    if (!ended) {
      const timeout = this.session.timeoutCheck();
      if (timeout) void this.afterWrong(timeout);
    }
    if (ended) void this.finish();
  }

  private emitState(): void {
    const st = this.session.state();
    // Boss marah saat HP-nya tinggal sedikit.
    if (this.boss && st.bossHp !== null && st.bossMaxHp) this.boss.setRage(st.bossHp > 0 && st.bossHp / st.bossMaxHp <= 0.3);
    bus.emit('session:state', st);
  }

  private applyLayout(L: ArenaLayout): void {
    const vp = getViewport();
    this.cameras.main.setSize(vp.deviceWidth, vp.deviceHeight);
    this.cameras.main.setZoom(vp.dpr).centerOn(L.width / 2, L.height / 2);
    this.background.applyLayout(L);
    this.hunter.applyLayout(L.hunter.x, L.hunter.y, L.unit);
    const battle = !!this.boss && L.orientation === 'landscape';
    // Boss Battle (landscape): papan kata di TENGAH, Boss besar di KANAN.
    // Mode biasa: papan kata di kanan-tengah.
    if (battle) this.target.applyLayout(L.battleBoard.x, L.battleBoard.y, L.battleBoard.unit);
    else this.target.applyLayout(L.target.x, L.target.y, L.targetUnit);
    if (this.boss) {
      const size = Math.min(L.boss.maxWidth, L.boss.maxHeight);
      this.boss.applyLayout(L.boss.x, L.boss.y, size / BOSS_UNITS, size);
    }
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    bus.emit('hunter:busy', { busy });
  }

  /** Siapkan gambar kata lalu munculkan target + 4 pilihan jawaban. */
  private async showWord(word: VocabEntry, key?: Promise<string>): Promise<void> {
    this.frozen++;
    try {
      const tex = await (key ?? this.loadItem(word));
      if (!this.sys.isActive() && !this.sys.isPaused()) return;
      await this.target.spawn(word.indonesian, tex);
      const st=this.session.state();
      if (this.boss && st.bossHp && st.bossMaxHp && st.bossHp/st.bossMaxHp<=.3)
        this.target.delayClue();
      this.voiceTries = 0;
      bus.emit('target:shown', { indonesian: word.indonesian });
      bus.emit('question:shown', {
        indonesian: word.indonesian,
        choices: this.session.choices.map((c) => ({ id: c.id, label: c.english })),
      });
    } finally {
      this.frozen--;
    }
  }

  private loadItem(word: VocabEntry): Promise<string> {
    const keep = this.target ? [itemTextureKey(this.session.current.icon)] : [];
    return ensureItemTexture(this.textures, word.icon, getViewport().dpr, keep);
  }

  /** MODE SUARA: berapa kali kata ini sudah dicoba diucapkan. */
  private voiceTries = 0;

  /**
   * MODE SUARA: pemain mengucapkan jawaban. Cocok → sama seperti memilih
   * jawaban benar. Belum cocok → kesempatan ulang GRATIS satu kali
   * (suara anak kecil sering salah dikenali); kali kedua dihitung salah.
   * Di Practice selalu boleh mengulang tanpa batas.
   */
  private async handleVoice(transcripts: string[]): Promise<void> {
    if (this.busy || this.finished || this.session.isOver) return;
    const current = this.session.current;
    const result = matchSpoken(current, transcripts, ENGLISH_WORDS);
    if (result.correct) return void this.handleChoice(current.id);
    this.voiceTries++;
    const practice = this.session.config.mode === 'practice';
    if (practice || this.voiceTries < 2) {
      bus.emit('voice:retry', { english: current.english, heard: result.heard });
      return;
    }
    const other = this.session.choices.find((c) => c.id !== current.id);
    if (other) await this.handleChoice(other.id);
  }

  /** Pemain menyentuh salah satu pilihan jawaban. */
  private async handleChoice(id: string): Promise<void> {
    if (this.busy || this.finished || this.session.isOver) return;
    const outcome = this.session.choose(id);
    if (!outcome.accepted) return;
    const practice = this.session.config.mode === 'practice';
    const retry = !outcome.correct && practice && !outcome.ended;
    progress.recordAnswer(outcome.entry.id, outcome.correct, outcome.elapsedMs);
    this.emitState();
    bus.emit('answer:result', { chosenId: id, correctId: outcome.entry.id, correct: outcome.correct, retry });

    this.setBusy(true);
    this.frozen++;
    try {
      if (outcome.correct) {
        // Siapkan kata berikutnya sambil animasi tembakan berjalan.
        const nextWord = outcome.ended ? null : this.session.next();
        const nextKey = nextWord ? this.loadItem(nextWord) : undefined;
        await this.shoot(outcome.entry, outcome.points, outcome.streak, outcome.crit ?? false);
        if (nextWord) await this.showWord(nextWord, nextKey);
      } else {
        await this.wrongAnswer(outcome.lostLife, outcome.entry);
        if (!outcome.ended && !practice) {
          // Beri waktu membaca jawaban yang benar, lalu target turun
          // (tidak hancur) dan kata berikutnya muncul.
          await this.wait(900);
          await this.target.retreat();
          const nextWord = this.session.next();
          await this.showWord(nextWord);
        }
      }
    } finally {
      this.frozen--;
      this.setBusy(false);
    }
    if (outcome.ended) await this.finish();
  }

  /** Boss Battle: waktu soal habis sebelum pemain menjawab → dihitung SALAH. */
  private async afterWrong(outcome: AnswerOutcome): Promise<void> {
    if (this.finished || this.busy) return;
    progress.recordAnswer(outcome.entry.id, false, outcome.elapsedMs);
    this.emitState();
    this.setBusy(true);
    this.frozen++;
    try {
      await this.wrongAnswer(outcome.lostLife, outcome.entry);
      if (!outcome.ended) {
        await this.wait(900);
        await this.target.retreat();
        const nextWord = this.session.next();
        await this.showWord(nextWord);
      }
    } finally {
      this.frozen--;
      this.setBusy(false);
    }
    if (outcome.ended) await this.finish();
  }

  private async wrongAnswer(lostLife: boolean, entry: VocabEntry): Promise<void> {
    const top = this.target.getWorldTransformMatrix().transformPoint(0, -425);
    const aim = this.target.getAimPoint();
    bus.emit('answer:wrong', { x: aim.x, y: top.y, lostLife, correctAnswer: entry.english });
    if (this.session.config.mode === 'boss') {
      bus.emit('boss:attack', undefined);
      this.boss?.attack();
      if (!settings.get().quick) this.tweens.add({targets:this.hunter.rig,x:-15,delay:140,duration:95,yoyo:true});
    }
    this.target.wobble();
    if (lostLife && !settings.get().quick) this.cameras.main.shake(140, 0.005);
    await this.anim.sad(260);
    void this.anim.idle();
  }

  /** Practice: lewati kata yang sulit. */
  private async skip(): Promise<void> {
    if (this.busy || this.finished) return;
    const word = this.session.skip();
    if (!word) return;
    this.setBusy(true);
    try {
      await this.target.retreat();
      await this.showWord(word);
    } finally {
      this.setBusy(false);
    }
  }

  /** Permainan selesai: animasi menang/kalah lalu kirim hasil ke UI. */
  private async finish(): Promise<void> {
    if (this.finished) return;
    this.finished = true;
    this.setBusy(true);
    const summary = this.session.summary();
    const record = progress.recordGame(summary);
    this.emitState();
    const good = summary.won || (summary.mode !== 'level' && summary.stars >= 2);
    if (good) void this.anim.victory();
    else void this.anim.defeat();
    if (this.boss) {
      if (summary.won) await this.boss.defeat();
      else this.boss.celebrate();
    }
    await this.wait(900);
    bus.emit('session:end', { summary, record });
  }

  /**
   * Pengucapan: dipanggil SETELAH target hancur. Kartu kata tampil,
   * kata diucapkan (en-US), lalu ada jeda singkat sebelum target berikutnya.
   */
  private async reveal(word: VocabEntry, at: { x: number; y: number }): Promise<void> {
    bus.emit('word:reveal', { english: word.english, indonesian: word.indonesian, x: at.x, y: at.y });
    await this.wait(120); // jeda kecil setelah suara ledakan
    await Promise.all([pronunciation.speak(word.english), this.wait(settings.get().quick ? 650 : 1100)]);
    await this.wait(settings.get().quick ? 40 : 250);
    bus.emit('word:revealEnd', undefined);
  }

  /**
   * Urutan tembakan lengkap: bidik → tembak → proyektil → tabrakan →
   * target hancur → kata diucapkan.
   */
  private async shoot(word: VocabEntry, points: number, streak: number, crit = false): Promise<boolean> {
    this.target.lockOn();
    await this.anim.aimAt(this.target.getAimPoint());

    // Proyektil dibuat TEPAT saat kilatan moncong muncul (di dalam fire()).
    let firing: Promise<void> = Promise.resolve();
    const result = await new Promise<ProjectileResult>((resolve) => {
      firing = this.anim.fire((shot) => {
        const projectile = new Projectile(this, shot, shot.angle, this.target, this.hunter.worldScale);
        void projectile.result.then(resolve);
      });
    });
    if (!result.hit) {
      await firing;
      bus.emit('shot:miss', undefined);
      await this.anim.idle();
      return false;
    }

    if (!settings.get().quick) this.impact(result.point);
    // Boss benar-benar terkena: terpental & berkedip bersamaan dengan papan.
    this.boss?.hit(crit);
    await this.target.hit(result.point, result.angle);
    const top = this.target.getWorldTransformMatrix().transformPoint(0, -425);
    // Kartu kata muncul di posisi papan nama (di bawah tulisan PERFECT HIT).
    const center = this.target.getWorldTransformMatrix().transformPoint(0, -129);
    bus.emit('shot:hit', { x: result.point.x, y: result.point.y, points, bonus: 0, streak, boardTop: top.y, crit });
    void this.anim.happy(300);
    await this.target.explode();
    await this.reveal(word, { x: center.x, y: center.y });
    await firing;
    return true;
  }

  /** Kilatan, gelombang kejut & percikan di titik tabrakan. */
  private impact(p: { x: number; y: number }): void {
    const s = this.hunter.worldScale;
    const flash = this.add.image(p.x, p.y, 'fx-glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
    const gs = artScale('fx-glow');
    flash.setScale(0.3 * s * gs);
    this.tweens.add({ targets: flash, scale: 2 * s * gs, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => flash.destroy() });

    const rs = artScale('fx-ring');
    const ring = this.add.image(p.x, p.y, 'fx-ring').setDepth(16).setScale(0.2 * s * rs);
    this.tweens.add({ targets: ring, scale: 2.4 * s * rs, alpha: 0, duration: 340, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });

    const sparks = this.add
      .particles(p.x, p.y, 'fx-spark', {
        speed: { min: 200 * s, max: 600 * s },
        angle: { min: 0, max: 360 },
        lifespan: { min: 200, max: 400 },
        scale: { start: 1.2 * s * artScale('fx-spark'), end: 0 },
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(17);
    sparks.explode(16);
    this.time.delayedCall(500, () => sparks.destroy());
    this.cameras.main.shake(100, 0.004);
  }

  private wait(ms: number): Promise<void> {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  /** Dipakai alat uji animasi. */
  private async runAnimation(name: string): Promise<void> {
    if (this.busy && name !== 'idle') return;
    switch (name) {
      case 'idle':
        await this.anim.idle();
        break;
      case 'aim':
        this.target.lockOn();
        await this.anim.aimAt(this.target.getAimPoint());
        break;
      case 'happy':
        await this.anim.happy();
        break;
      case 'sad':
        await this.anim.sad();
        break;
      case 'victory':
        await this.anim.victory();
        break;
      case 'defeat':
        await this.anim.defeat();
        break;
    }
  }
}
