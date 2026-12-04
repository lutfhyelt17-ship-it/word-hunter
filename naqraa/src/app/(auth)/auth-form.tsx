"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { z } from "zod";
import { loginSchema, registerSchema } from "@/lib/schemas/auth";
import { api, ApiClientError } from "@/lib/api-client";
import { useBackendMode } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { BackendModeNotice } from "@/components/app/backend-notice";

type Mode = "login" | "register";

/** Hanya izinkan redirect ke path internal (cegah open redirect). */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const search = useSearchParams();
  const qc = useQueryClient();
  const backend = useBackendMode();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const schema: z.ZodType = mode === "login" ? loginSchema : registerSchema;
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const res = await api<{ user: unknown; needsEmailConfirmation?: boolean }>(`/api/auth/${mode}`, { method: "POST", json: parsed.data });
      if (res.needsEmailConfirmation) {
        setConfirmSent(true);
        return;
      }
      qc.clear();
      toast.success(mode === "login" ? "Selamat datang kembali!" : "Akun berhasil dibuat.");
      router.replace(safeNext(search.get("next")));
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fields) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k, v[0]])));
      }
      setFormError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setPending(false);
    }
  }

  if (confirmSent) {
    return (
      <div role="status" className="rounded-xl border bg-card p-6">
        <h1 className="text-xl font-extrabold">Periksa email Anda</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kami mengirim tautan konfirmasi. Setelah dikonfirmasi, silakan masuk.</p>
        <Button asChild className="mt-5 w-full">
          <Link href="/login">Ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  const invalid = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">{mode === "login" ? "Masuk ke Naqraa" : "Buat akun Naqraa"}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {mode === "login" ? "Lanjutkan proyek video Anda." : "Mulai membuat video beranimasi dari satu topik."}
      </p>
      {backend.data?.backend === "local" && <BackendModeNotice className="mt-5" />}
      {backend.data?.backend === "unconfigured" && (
        <p role="alert" className="mt-5 rounded-lg bg-destructive-soft p-3 text-sm text-destructive">
          Backend belum dikonfigurasi. Pendaftaran dan login tidak tersedia sampai Supabase disetel.
        </p>
      )}
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4">
        {mode === "register" && (
          <Field id="displayName" label="Nama" error={errors.displayName}>
            <Input id="displayName" name="displayName" autoComplete="name" placeholder="Nama Anda" {...invalid("displayName")} />
          </Field>
        )}
        <Field id="email" label="Email" error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="nama@email.com" {...invalid("email")} />
        </Field>
        <Field id="password" label="Kata sandi" error={errors.password} hint={mode === "register" ? "Minimal 8 karakter, berisi huruf dan angka." : undefined}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            {...invalid("password")}
          />
        </Field>
        {formError && (
          <p role="alert" className="rounded-lg bg-destructive-soft p-3 text-sm font-medium text-destructive">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" loading={pending} className="mt-1">
          {mode === "login" ? "Masuk" : "Daftar"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "login" ? "Belum punya akun? " : "Sudah punya akun? "}
        <Link href={mode === "login" ? "/register" : "/login"} className="font-semibold text-primary hover:underline">
          {mode === "login" ? "Daftar" : "Masuk"}
        </Link>
      </p>
    </div>
  );
}
