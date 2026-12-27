import {
  Building2 as BriefcaseBusiness,
  Code2,
  FolderOpen as Folder,
  Gamepad2,
  Mail,
  SquareTerminal,
  SlidersHorizontal as Settings,
  CircleUserRound as UserRound,
} from "lucide-react";
import { type FileSection } from "../hooks/usePortfolioNavigation";

export const apps = [
  { id: "about", name: "About me", icon: UserRound, color: "blue" },
  { id: "projects", name: "Projects", icon: Folder, color: "amber" },
  {
    id: "experience",
    name: "Experience",
    icon: BriefcaseBusiness,
    color: "violet",
  },
  { id: "skills", name: "Skills", icon: Code2, color: "teal" },
  { id: "terminal", name: "Terminal", icon: SquareTerminal, color: "slate" },
  { id: "snake", name: "Snake", icon: Gamepad2, color: "green" },
  { id: "settings", name: "Appearance", icon: Settings, color: "slate" },
  { id: "contact", name: "Contact", icon: Mail, color: "coral" },
] as const;

export type AppId = (typeof apps)[number]["id"];
export function isFolder(id: AppId): id is Exclude<FileSection, "home"> {
  return id !== "terminal" && id !== "snake" && id !== "settings";
}
type FolderApp = Extract<(typeof apps)[number], { id: FileSection }>;
export const folders = apps.filter((app): app is FolderApp => isFolder(app.id));
