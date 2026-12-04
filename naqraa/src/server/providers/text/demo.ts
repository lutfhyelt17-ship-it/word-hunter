import "server-only";
import { getVisualStyle } from "@/lib/config/visual-styles";
import type { IdeaRequest, SceneDraft, ScriptRequest, TextGenerationProvider, VideoIdea } from "../types";

/**
 * Adapter DEMO: menyusun ide & naskah dari TEMPLATE tetap berdasarkan topik.
 * BUKAN hasil AI. Semua hasilnya ditandai `isDemo` dan diberi label DEMO di UI.
 * Dipakai hanya jika tidak ada provider teks yang terkonfigurasi.
 */

const T = {
  id: {
    ideas: [
      { t: "Fakta Mengejutkan tentang {topic}", h: "Kamu pasti belum tahu hal ini soal {topic}.", s: "Video singkat yang membongkar tiga fakta menarik seputar {topic}, disusun dari yang paling umum ke yang paling mengejutkan." },
      { t: "{topic} dalam {dur} Detik", h: "Paham {topic} cuma dalam {dur} detik? Yuk!", s: "Penjelasan padat dan visual tentang {topic}: apa itu, kenapa penting, dan satu contoh nyata." },
      { t: "Kesalahan Umum soal {topic}", h: "Stop! Banyak orang salah paham soal {topic}.", s: "Meluruskan miskonsepsi populer tentang {topic} dengan contoh sederhana dan penutup yang mudah diingat." },
      { t: "Cerita di Balik {topic}", h: "Semua berawal dari satu pertanyaan sederhana…", s: "Narasi bergaya cerita yang membawa penonton memahami {topic} lewat perjalanan satu tokoh." },
      { t: "3 Langkah Memahami {topic}", h: "Cuma butuh tiga langkah untuk paham {topic}.", s: "Format langkah demi langkah yang praktis tentang {topic}, cocok untuk disimpan dan dibagikan." },
      { t: "{topic}: Mitos vs Fakta", h: "Mitos atau fakta? Tebak dulu sebelum lanjut!", s: "Format kuis cepat yang mengadu mitos dan fakta tentang {topic} untuk meningkatkan interaksi." },
    ],
    fit: "Format cepat dengan hook di 3 detik pertama sesuai kebiasaan menonton di {platform}.",
    scenes: [
      ["Hook", "{hook}", "Tahukah kamu?"],
      ["Konteks", "Mari mulai dari dasar: {topic} sering kita dengar, tapi jarang benar-benar dipahami.", "Mulai dari dasar"],
      ["Poin utama", "Inti pentingnya: {summary}", "Ini intinya"],
      ["Contoh", "Bayangkan contoh sederhana dalam kehidupan sehari-hari yang berkaitan dengan {topic}.", "Contoh nyata"],
      ["Penegasan", "Jadi, kalau diringkas, {topic} lebih dekat dengan kita daripada yang dikira.", "Ingat ini"],
      ["Penutup", "Simpan video ini dan bagikan ke temanmu yang perlu tahu tentang {topic}!", "Simpan & bagikan"],
    ],
    alt: "Versi alternatif: ",
  },
  en: {
    ideas: [
      { t: "Surprising Facts About {topic}", h: "You probably didn't know this about {topic}.", s: "A short video revealing three interesting facts about {topic}, ordered from familiar to surprising." },
      { t: "{topic} in {dur} Seconds", h: "Understand {topic} in just {dur} seconds!", s: "A compact visual explainer of {topic}: what it is, why it matters, and one real example." },
      { t: "Common Mistakes About {topic}", h: "Stop! Most people get {topic} wrong.", s: "Clearing up popular misconceptions about {topic} with simple examples and a memorable ending." },
      { t: "The Story Behind {topic}", h: "It all started with one simple question…", s: "A story-driven narrative that helps viewers understand {topic} through one character's journey." },
      { t: "3 Steps to Understand {topic}", h: "Three steps is all it takes to get {topic}.", s: "A practical step-by-step format about {topic}, perfect for saving and sharing." },
      { t: "{topic}: Myth vs Fact", h: "Myth or fact? Guess before you scroll!", s: "A quick quiz format pitting myths against facts about {topic} to boost engagement." },
    ],
    fit: "Fast format with a hook in the first 3 seconds, matching viewing habits on {platform}.",
    scenes: [
      ["Hook", "{hook}", "Did you know?"],
      ["Context", "Let's start with the basics: we hear about {topic} a lot, but rarely truly understand it.", "Back to basics"],
      ["Key point", "Here's the core idea: {summary}", "The key idea"],
      ["Example", "Picture a simple everyday example connected to {topic}.", "A real example"],
      ["Recap", "So in short, {topic} is closer to our lives than we think.", "Remember this"],
      ["Closing", "Save this video and share it with a friend who should know about {topic}!", "Save & share"],
    ],
    alt: "Alternative take: ",
  },
} as const;

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const short = (topic: string) => (topic.length > 60 ? `${topic.slice(0, 57).trimEnd()}…` : topic);

export class DemoTextProvider implements TextGenerationProvider {
  readonly name = "demo";
  readonly isDemo = true;

  async generateIdeas(req: IdeaRequest): Promise<VideoIdea[]> {
    const t = T[req.language] ?? T.id;
    const v = { topic: short(req.topic), dur: String(req.targetDurationSec), platform: req.platform };
    const avoid = new Set(req.avoidTitles ?? []);
    const pool = t.ideas.map((i) => ({
      title: fill(i.t, v),
      hook: fill(i.h, v),
      summary: fill(i.s, v),
      audience: req.audience,
      estimatedDurationSec: req.targetDurationSec,
      platformFit: fill(t.fit, v),
    }));
    const fresh = pool.filter((i) => !avoid.has(i.title));
    return (fresh.length ? fresh : pool).slice(0, req.count);
  }

  async generateScript(req: ScriptRequest): Promise<SceneDraft[]> {
    const t = T[req.language] ?? T.id;
    const style = getVisualStyle(req.visualStyle);
    const v = { topic: short(req.topic), hook: req.idea.hook, summary: req.idea.summary };
    const count = Math.max(3, Math.min(t.scenes.length, Math.round(req.targetDurationSec / 6)));
    const picked = [t.scenes[0], ...t.scenes.slice(1, count - 1), t.scenes[t.scenes.length - 1]];
    const per = Math.max(2, Math.round((req.targetDurationSec / picked.length) * 10) / 10);
    return picked.map(([title, narration, onScreen], i) => ({
      title,
      narration: fill(narration, v),
      onScreenText: onScreen,
      visualDescription: req.language === "en" ? `${title}: ${style.name} illustration about ${short(req.topic)}.` : `${title}: ilustrasi ${style.name} tentang ${short(req.topic)}.`,
      visualPrompt: `${req.topic}, ${title.toLowerCase()} scene, ${style.imagePromptSuffix}, no text`,
      durationSec: per,
      transitionIn: i === 0 ? "cut" : style.motion.defaultTransition,
      transitionOut: style.motion.defaultTransition,
      cameraNotes: i % 2 === 0 ? "zoom-in pelan" : "pan ke kanan",
    }));
  }

  async regenerateScene(req: ScriptRequest & { scenes: SceneDraft[]; index: number }): Promise<SceneDraft> {
    const t = T[req.language] ?? T.id;
    const cur = req.scenes[req.index];
    if (!cur) throw new Error("index out of range");
    return { ...cur, narration: cur.narration.startsWith(t.alt) ? cur.narration : `${t.alt}${cur.narration}`, cameraNotes: "zoom-out pelan" };
  }
}
