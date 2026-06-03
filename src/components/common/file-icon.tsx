import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  Presentation,
  Database,
  Smartphone,
  Cpu,
  PenTool,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Style = { icon: LucideIcon; fg: string; bg: string; label: string };

const STYLES: Record<string, Style> = {
  pdf: { icon: FileText, fg: "#D95757", bg: "#FBEAEA", label: "PDF" },
  doc: { icon: FileText, fg: "#3F74C2", bg: "#E8F0FA", label: "DOC" },
  docx: { icon: FileText, fg: "#3F74C2", bg: "#E8F0FA", label: "DOCX" },
  txt: { icon: FileText, fg: "#817970", bg: "#F2EFEC", label: "TXT" },
  md: { icon: FileText, fg: "#817970", bg: "#F2EFEC", label: "MD" },
  xls: { icon: FileSpreadsheet, fg: "#299764", bg: "#E6F5EE", label: "XLS" },
  xlsx: { icon: FileSpreadsheet, fg: "#299764", bg: "#E6F5EE", label: "XLSX" },
  csv: { icon: FileSpreadsheet, fg: "#299764", bg: "#E6F5EE", label: "CSV" },
  ppt: { icon: Presentation, fg: "#D9733B", bg: "#FFF0E3", label: "PPT" },
  pptx: { icon: Presentation, fg: "#D9733B", bg: "#FFF0E3", label: "PPTX" },
  jpg: { icon: FileImage, fg: "#8A5CC7", bg: "#F1EAFA", label: "JPG" },
  jpeg: { icon: FileImage, fg: "#8A5CC7", bg: "#F1EAFA", label: "JPEG" },
  png: { icon: FileImage, fg: "#8A5CC7", bg: "#F1EAFA", label: "PNG" },
  heic: { icon: FileImage, fg: "#8A5CC7", bg: "#F1EAFA", label: "HEIC" },
  svg: { icon: FileImage, fg: "#C2569A", bg: "#FAEAF3", label: "SVG" },
  fig: { icon: PenTool, fg: "#C2569A", bg: "#FAEAF3", label: "FIG" },
  mp3: { icon: FileAudio, fg: "#2E9AA6", bg: "#E4F4F5", label: "MP3" },
  wav: { icon: FileAudio, fg: "#2E9AA6", bg: "#E4F4F5", label: "WAV" },
  mp4: { icon: FileVideo, fg: "#4A62D6", bg: "#EAEDFB", label: "MP4" },
  mov: { icon: FileVideo, fg: "#4A62D6", bg: "#EAEDFB", label: "MOV" },
  zip: { icon: FileArchive, fg: "#A87A2A", bg: "#FAF1E1", label: "ZIP" },
  rar: { icon: FileArchive, fg: "#A87A2A", bg: "#FAF1E1", label: "RAR" },
  json: { icon: FileCode, fg: "#5D6B7A", bg: "#EDF0F3", label: "JSON" },
  sql: { icon: Database, fg: "#5D6B7A", bg: "#EDF0F3", label: "SQL" },
  exe: { icon: Cpu, fg: "#5D6B7A", bg: "#EDF0F3", label: "EXE" },
  apk: { icon: Smartphone, fg: "#299764", bg: "#E6F5EE", label: "APK" },
  folder: { icon: Folder, fg: "#E4A13B", bg: "#FDF3E2", label: "Folder" },
};

const FALLBACK: Style = { icon: File, fg: "#817970", bg: "#F2EFEC", label: "File" };

export function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function fileStyle(nameOrExt: string): Style {
  const key = nameOrExt.includes(".") ? extOf(nameOrExt) : nameOrExt.toLowerCase();
  return STYLES[key] ?? { ...FALLBACK, label: key ? key.toUpperCase() : "File" };
}

/** Recognisable, colour-coded icon for any file format (unknown formats still get one). */
export function FileIcon({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const s = fileStyle(name);
  const Icon = s.icon;
  const box = { sm: "size-8 rounded-lg", md: "size-10 rounded-[10px]", lg: "size-12 rounded-xl", xl: "size-16 rounded-2xl" }[size];
  const ic = { sm: "size-4", md: "size-5", lg: "size-6", xl: "size-8" }[size];
  return (
    <div className={cn("flex shrink-0 items-center justify-center", box, className)} style={{ background: s.bg, color: s.fg }}>
      <Icon className={ic} strokeWidth={1.75} />
    </div>
  );
}
