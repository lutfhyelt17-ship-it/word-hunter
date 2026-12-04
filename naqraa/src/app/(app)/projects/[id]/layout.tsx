import { Suspense } from "react";
import { ProjectShell, ProjectShellSkeleton } from "./project-shell";

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ProjectShellSkeleton />}>
      <ProjectShell>{children}</ProjectShell>
    </Suspense>
  );
}
