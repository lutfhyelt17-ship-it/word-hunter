import { connection } from "next/server";
import { getBackendMode } from "@/server/env";

/** Publik: hanya memberi tahu mode backend (tanpa detail konfigurasi). */
export async function GET() {
  await connection(); // dievaluasi saat request, bukan saat build
  return Response.json({ backend: getBackendMode() });
}
