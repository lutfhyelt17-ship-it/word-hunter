"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, LogOut, Menu, Palette, PlugZap, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useSession } from "@/hooks/use-session";
import { Logo } from "@/components/app/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** Modul yang belum dibangun ditampilkan non-aktif dengan keterangan tahap. */
  comingIn?: string;
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects/new", label: "Buat Video Baru", icon: Plus },
  { href: "/brand-kit", label: "Brand Kit", icon: Palette, comingIn: "Tahap 3" },
  { href: "/settings", label: "Integrasi & Pengaturan", icon: PlugZap },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/projects/new") return pathname === "/projects/new";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** pathname null = belum diketahui (prerender); tidak ada item yang ditandai aktif. */
function NavList({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav aria-label="Navigasi utama" className="flex-1 px-3">
      <ul className="grid gap-1">
        {NAV.map((item) => {
          const active = pathname !== null && isActive(pathname, item.href);
          const Icon = item.icon;
          if (item.comingIn) {
            return (
              <li key={item.href}>
                <span
                  aria-disabled
                  title={`Modul ini dibangun pada ${item.comingIn}`}
                  className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted/70"
                >
                  <Icon className="size-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  <span className="rounded bg-ink-2 px-1.5 py-0.5 text-[10px] font-semibold">Segera</span>
                </span>
              </li>
            );
          }
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active ? "bg-primary text-white shadow-sm" : "text-ink-foreground/85 hover:bg-ink-2 hover:text-white",
                )}
              >
                <Icon className="size-[18px]" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ActiveNavList({ onNavigate }: { onNavigate?: () => void }) {
  return <NavList pathname={usePathname()} onNavigate={onNavigate} />;
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-ink text-ink-foreground">
      <div className="px-5 py-5">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Naqraa — Dashboard">
          <Logo tone="light" />
        </Link>
      </div>
      <Suspense fallback={<NavList pathname={null} onNavigate={onNavigate} />}>
        <ActiveNavList onNavigate={onNavigate} />
      </Suspense>
      <div className="m-3 rounded-xl bg-ink-2 p-4 text-xs text-ink-muted">
        <p className="font-semibold text-ink-foreground">Alur Naqraa</p>
        <p className="mt-1 leading-relaxed">Topik → Ide → Naskah → Visual → Suara → Subtitle → Motion → MP4</p>
      </div>
    </div>
  );
}

function UserMenu() {
  const session = useSession();
  const router = useRouter();
  const qc = useQueryClient();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      qc.clear();
      router.replace("/login");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal keluar.");
      setLoggingOut(false);
    }
  }

  if (session.isPending) return <Skeleton className="h-9 w-36" />;
  const user = session.data?.user;
  if (!user) return null;
  const initials = user.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex cursor-pointer items-center gap-2.5 rounded-lg py-1 pl-1 pr-2.5 hover:bg-muted" aria-label="Menu akun">
          <span className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{initials || "?"}</span>
          <span className="hidden text-sm font-semibold sm:block">{user.displayName}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>
          <span className="block font-semibold text-foreground">{user.displayName}</span>
          <span className="block truncate">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/settings")}>
          <PlugZap /> Integrasi & Pengaturan
        </DropdownMenuItem>
        <DropdownMenuItem destructive disabled={loggingOut} onSelect={logout}>
          <LogOut /> {loggingOut ? "Keluar…" : "Keluar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Bila sesi tidak valid (mis. cookie kedaluwarsa), bersihkan cookie lalu arahkan ke login. */
function SessionGuard() {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    const err = session.error;
    if (err instanceof ApiClientError && err.status === 401) {
      api("/api/auth/logout", { method: "POST" })
        .catch(() => undefined)
        .finally(() => router.replace(`/login?next=${encodeURIComponent(pathname)}`));
    }
  }, [session.error, router, pathname]);
  return null;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <Suspense>
        <SessionGuard />
      </Suspense>
      <aside className="sticky top-0 hidden h-screen lg:block">
        <Sidebar />
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal aria-label="Navigasi">
          <button className="absolute inset-0 bg-ink/50" aria-label="Tutup navigasi" onClick={() => setMobileOpen(false)} />
          <div className="relative h-full w-72 animate-in">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <button
              className="absolute right-3 top-5 rounded-md p-1.5 text-ink-foreground hover:bg-ink-2"
              aria-label="Tutup navigasi"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka navigasi" onClick={() => setMobileOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <div className="flex-1" />
          {session.data?.backend === "local" && (
            <Badge variant="warning" title="Data disimpan di file JSON lokal. Hubungkan Supabase untuk produksi.">
              Mode Lokal
            </Badge>
          )}
          <UserMenu />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
