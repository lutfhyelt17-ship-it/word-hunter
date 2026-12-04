import Link from "next/link";
import { ArrowRight, AudioLines, Captions, Clapperboard, Film, Lightbulb, ScrollText } from "lucide-react";
import { Logo } from "@/components/app/logo";
import { Button } from "@/components/ui/button";

const FLOW = [
  { icon: Lightbulb, title: "Ide", text: "Mulai dari satu topik, pilih ide yang paling kuat." },
  { icon: ScrollText, title: "Naskah & scene", text: "Naskah dipecah menjadi scene yang bisa diedit bebas." },
  { icon: Clapperboard, title: "Visual", text: "Gaya visual konsisten untuk seluruh video." },
  { icon: AudioLines, title: "Voice-over", text: "Suara per scene, atau unggah rekaman sendiri." },
  { icon: Captions, title: "Subtitle", text: "Teks yang rapi, mudah diatur waktunya." },
  { icon: Film, title: "Motion & MP4", text: "Atur animasi, preview, lalu ekspor video." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-ink text-ink-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo tone="light" />
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost" className="text-ink-foreground hover:bg-ink-2">
            <Link href="/login">Masuk</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Daftar gratis</Link>
          </Button>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-14">
        <section className="max-w-3xl">
          <p className="mb-4 inline-flex rounded-full bg-ink-2 px-3 py-1 text-xs font-semibold text-[#FF9C7A]">AI Motion Video Studio</p>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-6xl">
            Dari satu topik menjadi <span className="text-primary">video beranimasi</span> yang siap tayang.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-muted">
            Naqraa menemani setiap tahap: ide, naskah, storyboard, voice-over, subtitle, hingga motion dan ekspor MP4 — semuanya tetap bisa Anda edit.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/register">
                Mulai membuat video <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-ink-foreground hover:bg-ink-2">
              <Link href="/login">Saya sudah punya akun</Link>
            </Button>
          </div>
        </section>
        <ol className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FLOW.map((step, i) => (
            <li key={step.title} className="rounded-xl border border-white/10 bg-ink-2 p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <step.icon className="size-5" />
                </span>
                <span className="text-xs font-bold text-ink-muted">0{i + 1}</span>
              </div>
              <h2 className="mt-4 font-bold text-white">{step.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
