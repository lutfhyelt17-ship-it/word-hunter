import Link from "next/link";
import { Logo } from "@/components/app/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-ink-foreground lg:flex lg:flex-col lg:justify-between">
        <Link href="/" aria-label="Beranda Naqraa">
          <Logo tone="light" />
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="text-3xl font-extrabold leading-tight text-white">Setiap scene bisa diedit. Setiap tahap tersimpan otomatis.</p>
          <p className="mt-3 text-ink-muted">Topik → Ide → Naskah → Visual → Suara → Subtitle → Motion → MP4.</p>
        </div>
        <div aria-hidden className="absolute -bottom-24 -right-24 size-96 rounded-full bg-primary/20 blur-3xl" />
        <div aria-hidden className="absolute right-16 top-32 grid grid-cols-3 gap-3 opacity-80">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-20 w-12 rounded-md border border-white/10 bg-ink-2" style={{ opacity: 0.35 + (i % 3) * 0.2 }} />
          ))}
        </div>
      </aside>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
