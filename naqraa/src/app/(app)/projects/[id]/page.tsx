import { Suspense } from "react";
import { ProjectWorkspace } from "./project-workspace";

export default function ProjectPage() {
  return (
    <Suspense>
      <ProjectWorkspace />
    </Suspense>
  );
}
