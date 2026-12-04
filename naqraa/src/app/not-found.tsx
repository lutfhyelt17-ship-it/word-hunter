import Link from "next/link";
import { LogoMark } from "@/components/app/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <LogoMark className="size-12" />
      <h1 className="mt-6 text-2xl font-extrabold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-muted-foreground">Tautan mungkin salah atau halaman sudah dipindahkan.</p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Ke dashboard</Link>
      </Button>
    </main>
  );
}
