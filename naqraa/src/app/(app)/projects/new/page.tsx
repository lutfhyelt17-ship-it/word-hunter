import type { Metadata } from "next";
import { CreateProjectForm } from "./create-project-form";

export const metadata: Metadata = { title: "Buat Video Baru" };

export default function NewProjectPage() {
  return <CreateProjectForm />;
}
