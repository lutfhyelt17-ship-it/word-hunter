import { requireAuth } from "@/server/auth";
import { MAX_UPLOAD_BYTES } from "@/server/assets/files";
import { storeAsset, toAssetView } from "@/server/assets/service";
import { ApiError } from "@/server/errors";
import { handle } from "@/server/http";
import { requireProject } from "@/server/services/workspace";

/** Upload gambar/audio. `projectId` opsional (kosong = pustaka pribadi). */
export const POST = handle(async (req: Request) => {
  const auth = await requireAuth();
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_UPLOAD_BYTES + 1024 * 1024) throw new ApiError(413, "too_large", `Ukuran file maksimal ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "invalid_form", "Unggahan tidak valid.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(422, "no_file", "Pilih file untuk diunggah.");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "too_large", `Ukuran file maksimal ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  const projectId = form.get("projectId");
  if (typeof projectId === "string" && projectId) await requireProject(auth, projectId);
  const kind = form.get("kind");
  const asset = await storeAsset(auth, {
    projectId: typeof projectId === "string" && projectId ? projectId : null,
    data: new Uint8Array(await file.arrayBuffer()),
    name: file.name.replace(/[\\/\u0000-\u001f]/g, "_"),
    source: "upload",
    accept: kind === "image" ? ["image"] : kind === "audio" ? ["audio"] : ["image", "audio"],
  });
  return Response.json({ asset: await toAssetView(auth, asset) }, { status: 201 });
});
