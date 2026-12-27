import {
  Code2,
  Folder,
  GraduationCap,
  HardHat,
  Landmark,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react";

const folders: Record<string, [LucideIcon, string]> = {
  "lead-management-workspace": [MessageSquareText, "#81d8b4"],
  "construction-ai": [HardHat, "#efbf75"],
  civicconnect: [Landmark, "#98c4f9"],
  "gcr-pro": [GraduationCap, "#efa995"],
};

export default function ProjectFolder({ slug }: { slug: string }) {
  const [Symbol, color] = folders[slug] ?? [Code2, "#efbf75"];
  return (
    <span className="project-folder" aria-hidden="true" style={{ color }}>
      <Folder size={44} strokeWidth={1.25} fill="currentColor" />
      <Symbol size={18} />
    </span>
  );
}
