import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import type { SessionUser } from "@/lib/types";
import type { LoginInput, RegisterInput } from "@/lib/schemas/auth";
import { LOCAL_SESSION_COOKIE, LOCAL_SESSION_MAX_AGE_SEC } from "@/lib/auth-cookies";
import { getBackendMode } from "@/server/env";
import { ApiError, unauthorized } from "@/server/errors";
import { localSessionSecret, mutateLocal, readLocal } from "@/server/local/store";
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from "@/server/local/crypto";
import type { ProjectRepository } from "@/server/repository/types";
import { LocalProjectRepository } from "@/server/repository/local";
import { SupabaseProjectRepository } from "@/server/repository/supabase";
import { createSupabaseServerClient } from "./supabase-client";
import type { Tables } from "@/server/data/tables";
import { createLocalTables } from "@/server/data/local-table";
import { createSupabaseTables } from "@/server/data/supabase-table";
import { createFileStorage, type FileStorage } from "@/server/storage";

/**
 * Data Access Layer autentikasi. Semua Route Handler memanggil `requireAuth()`
 * — inilah pemeriksaan otorisasi yang sebenarnya (proxy.ts hanya optimistis).
 */

export interface AuthContext {
  mode: "local" | "supabase";
  user: SessionUser;
  projects: ProjectRepository;
  db: Tables;
  storage: FileStorage;
}

function ensureConfigured() {
  const mode = getBackendMode();
  if (mode === "unconfigured") {
    throw new ApiError(503, "backend_unconfigured", "Backend belum dikonfigurasi. Hubungi admin untuk menyetel Supabase.");
  }
  return mode;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const mode = ensureConfigured();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const meta = data.user.user_metadata as { display_name?: string } | undefined;
    const user: SessionUser = {
      id: data.user.id,
      email: data.user.email ?? "",
      displayName: meta?.display_name ?? data.user.email?.split("@")[0] ?? "",
    };
    return {
      mode: "supabase",
      user,
      projects: new SupabaseProjectRepository(supabase, user.id),
      db: createSupabaseTables(supabase, user.id),
      storage: createFileStorage(supabase),
    };
  }

  const token = (await cookies()).get(LOCAL_SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token, await localSessionSecret());
  if (!payload) return null;
  const row = await readLocal((db) => db.users.find((u) => u.id === payload.sub));
  if (!row) return null;
  const user: SessionUser = { id: row.id, email: row.email, displayName: row.display_name };
  return {
    mode: "local",
    user,
    projects: new LocalProjectRepository(user.id),
    db: createLocalTables(user.id),
    storage: createFileStorage(null),
  };
}

export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) throw unauthorized();
  return ctx;
}

async function setLocalSession(userId: string) {
  const token = createSessionToken(
    { sub: userId, exp: Math.floor(Date.now() / 1000) + LOCAL_SESSION_MAX_AGE_SEC },
    await localSessionSecret(),
  );
  (await cookies()).set(LOCAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: LOCAL_SESSION_MAX_AGE_SEC,
  });
}

export type RegisterResult = { user: SessionUser; needsEmailConfirmation: false } | { user: null; needsEmailConfirmation: true };

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const mode = ensureConfigured();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { display_name: input.displayName } },
    });
    if (error) {
      const taken = /already|registered|exists/i.test(error.message);
      throw new ApiError(taken ? 409 : 400, taken ? "email_taken" : "signup_failed", taken ? "Email sudah terdaftar." : "Pendaftaran gagal. Periksa data Anda lalu coba lagi.");
    }
    if (!data.session || !data.user) return { user: null, needsEmailConfirmation: true };
    return {
      user: { id: data.user.id, email: data.user.email ?? input.email, displayName: input.displayName },
      needsEmailConfirmation: false,
    };
  }

  const passwordHash = await hashPassword(input.password);
  const user = await mutateLocal((db) => {
    if (db.users.some((u) => u.email === input.email)) return null;
    const row = { id: randomUUID(), email: input.email, display_name: input.displayName, password_hash: passwordHash, created_at: new Date().toISOString() };
    db.users.push(row);
    return { id: row.id, email: row.email, displayName: row.display_name } satisfies SessionUser;
  });
  if (!user) throw new ApiError(409, "email_taken", "Email sudah terdaftar.");
  await setLocalSession(user.id);
  return { user, needsEmailConfirmation: false };
}

const INVALID_LOGIN = () => new ApiError(401, "invalid_credentials", "Email atau kata sandi salah.");

export async function login(input: LoginInput): Promise<SessionUser> {
  const mode = ensureConfigured();

  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
    if (error || !data.user) {
      if (error && /confirm/i.test(error.message)) {
        throw new ApiError(403, "email_not_confirmed", "Email belum dikonfirmasi. Periksa kotak masuk Anda.");
      }
      throw INVALID_LOGIN();
    }
    const meta = data.user.user_metadata as { display_name?: string } | undefined;
    return { id: data.user.id, email: data.user.email ?? input.email, displayName: meta?.display_name ?? input.email.split("@")[0] };
  }

  const row = await readLocal((db) => db.users.find((u) => u.email === input.email));
  // Tetap jalankan verifikasi walau email tidak ada, agar waktu respons tidak membocorkan keberadaan akun.
  const ok = await verifyPassword(input.password, row?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
  if (!row || !ok) throw INVALID_LOGIN();
  await setLocalSession(row.id);
  return { id: row.id, email: row.email, displayName: row.display_name };
}

export async function logout(): Promise<void> {
  const mode = getBackendMode();
  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(LOCAL_SESSION_COOKIE);
}
