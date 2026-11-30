import { Cpu, Cloud, Zap, Gamepad2, Server, LucideIcon } from "lucide-react";
import catHvmImg from "../assets/images/cat_hvm_banner_1796035030140.jpg";
import catVpsImg from "../assets/images/cat_vps_banner_1796035030521.jpg";
import catVdsImg from "../assets/images/cat_vds_banner_1796035031025.jpg";
import catMinecraftImg from "../assets/images/cat_minecraft_banner_1796035031028.jpg";
import heroObsidianImg from "../assets/images/hero_obsidian_datacenter_1795684173117.jpg";

export interface CategoryVisualTheme {
  icon: LucideIcon;
  subtitle: string;
  defaultBanner: string;
  iconBoxClass: string;
  hoverBorderClass: string;
  glowGradientClass: string;
  accentTextClass: string;
  arrowClass: string;
}

export function getCategoryVisualTheme(name: string): CategoryVisualTheme {
  switch (name.trim().toLowerCase()) {
    case "hvm":
      return {
        icon: Cpu,
        subtitle: "Hardware Virtualization",
        defaultBanner: catHvmImg,
        iconBoxClass: "bg-indigo-500/20 border-indigo-400/50 text-indigo-300",
        hoverBorderClass: "hover:border-indigo-500/60",
        glowGradientClass: "bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.16),transparent_72%)]",
        accentTextClass: "text-indigo-300",
        arrowClass: "text-indigo-400 group-hover:text-indigo-200",
      };
    case "vps":
      return {
        icon: Cloud,
        subtitle: "Cloud Compute",
        defaultBanner: catVpsImg,
        iconBoxClass: "bg-sky-500/20 border-sky-400/50 text-sky-300",
        hoverBorderClass: "hover:border-sky-500/60",
        glowGradientClass: "bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.14),transparent_72%)]",
        accentTextClass: "text-sky-300",
        arrowClass: "text-sky-400 group-hover:text-sky-200",
      };
    case "vds":
      return {
        icon: Zap,
        subtitle: "Dedicated Compute",
        defaultBanner: catVdsImg,
        iconBoxClass: "bg-violet-500/20 border-violet-400/50 text-violet-300",
        hoverBorderClass: "hover:border-violet-500/60",
        glowGradientClass: "bg-[radial-gradient(ellipse_at_top,rgba(167,139,250,0.15),transparent_72%)]",
        accentTextClass: "text-violet-300",
        arrowClass: "text-violet-400 group-hover:text-violet-200",
      };
    case "minecraft":
      return {
        icon: Gamepad2,
        subtitle: "High-Clock Game Nodes",
        defaultBanner: catMinecraftImg,
        iconBoxClass: "bg-emerald-500/20 border-emerald-400/50 text-emerald-300",
        hoverBorderClass: "hover:border-emerald-500/60",
        glowGradientClass: "bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.15),transparent_72%)]",
        accentTextClass: "text-emerald-300",
        arrowClass: "text-emerald-400 group-hover:text-emerald-200",
      };
    default:
      return {
        icon: Server,
        subtitle: "Cloud Infrastructure",
        defaultBanner: heroObsidianImg,
        iconBoxClass: "bg-indigo-500/15 border-indigo-400/40 text-indigo-300",
        hoverBorderClass: "hover:border-slate-600",
        glowGradientClass: "bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.10),transparent_72%)]",
        accentTextClass: "text-indigo-300",
        arrowClass: "text-indigo-400 group-hover:text-indigo-200",
      };
  }
}
