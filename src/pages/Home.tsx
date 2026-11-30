import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Category, Plan, TeamMember } from "../types";
import { fetchPlans, fetchCategories, fetchTeam } from "../api";
import { useAuth } from "../context/AuthContext";
import { motion } from "motion/react";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";
import PlanCard from "../components/PlanCard";
import { getCategoryVisualTheme } from "../utils/categoryVisuals";
import heroObsidianImg from "../assets/images/hero_obsidian_datacenter_1795684173117.jpg";
import avatarArchitectImg from "../assets/images/avatar_preset_architect_1795684173324.jpg";
import avatarEngineerImg from "../assets/images/avatar_preset_engineer_1795684173477.jpg";
import avatarSpecialistImg from "../assets/images/avatar_preset_specialist_1795684174108.jpg";
import {
  Globe,
  Shield,
  Zap,
  Clock,
  Headset,
  ArrowRight,
  CheckCircle2,
  MapPin,
} from "lucide-react";

const HERO_IMAGE = heroObsidianImg;
const TEAM_FALLBACK_AVATARS = [
  avatarArchitectImg,
  avatarEngineerImg,
  avatarSpecialistImg,
];

const GLOBAL_LOCATIONS = [
  { city: "Mumbai", country: "IN", region: "Asia Pacific" },
  { city: "New York", country: "US", region: "North America" },
  { city: "London", country: "UK", region: "Europe" },
  { city: "Frankfurt", country: "DE", region: "Europe" },
  { city: "Singapore", country: "SG", region: "Asia Pacific" },
  { city: "Tokyo", country: "JP", region: "Asia Pacific" },
  { city: "Sydney", country: "AU", region: "Oceania" },
  { city: "Toronto", country: "CA", region: "North America" },
  { city: "Amsterdam", country: "NL", region: "Europe" },
];

function RegionFlag({ country }: { country: string }) {
  const cls = "w-6 h-4 rounded-[3px] border border-slate-700/80 shrink-0 overflow-hidden shadow-xs";
  switch (country) {
    case "IN":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="6.7" y="0" fill="#FF9933" />
          <rect width="28" height="6.6" y="6.7" fill="#FFFFFF" />
          <rect width="28" height="6.7" y="13.3" fill="#138808" />
          <circle cx="14" cy="10" r="2.3" fill="none" stroke="#000080" strokeWidth="0.9" />
          <circle cx="14" cy="10" r="0.6" fill="#000080" />
        </svg>
      );
    case "US":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="20" fill="#FFFFFF" />
          <rect width="28" height="2.8" y="0" fill="#B22234" />
          <rect width="28" height="2.8" y="5.6" fill="#B22234" />
          <rect width="28" height="2.8" y="11.2" fill="#B22234" />
          <rect width="28" height="3.2" y="16.8" fill="#B22234" />
          <rect width="12.5" height="11.2" x="0" y="0" fill="#3C3B6E" />
          <circle cx="3" cy="3" r="0.7" fill="#FFFFFF" />
          <circle cx="6.2" cy="3" r="0.7" fill="#FFFFFF" />
          <circle cx="9.4" cy="3" r="0.7" fill="#FFFFFF" />
          <circle cx="4.6" cy="5.6" r="0.7" fill="#FFFFFF" />
          <circle cx="7.8" cy="5.6" r="0.7" fill="#FFFFFF" />
          <circle cx="3" cy="8.2" r="0.7" fill="#FFFFFF" />
          <circle cx="6.2" cy="8.2" r="0.7" fill="#FFFFFF" />
          <circle cx="9.4" cy="8.2" r="0.7" fill="#FFFFFF" />
        </svg>
      );
    case "UK":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="20" fill="#012169" />
          <path d="M0 0L28 20M28 0L0 20" stroke="#FFFFFF" strokeWidth="3.5" />
          <path d="M0 0L28 20M28 0L0 20" stroke="#C8102E" strokeWidth="1.6" />
          <path d="M14 0V20M0 10H28" stroke="#FFFFFF" strokeWidth="5.2" />
          <path d="M14 0V20M0 10H28" stroke="#C8102E" strokeWidth="3" />
        </svg>
      );
    case "DE":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="6.7" y="0" fill="#111827" />
          <rect width="28" height="6.6" y="6.7" fill="#DD0000" />
          <rect width="28" height="6.7" y="13.3" fill="#FFCE00" />
        </svg>
      );
    case "SG":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="10" y="0" fill="#EF3340" />
          <rect width="28" height="10" y="10" fill="#FFFFFF" />
          <circle cx="6.5" cy="5" r="3" fill="#FFFFFF" />
          <circle cx="7.7" cy="5" r="2.5" fill="#EF3340" />
          <circle cx="8.6" cy="3.5" r="0.55" fill="#FFFFFF" />
          <circle cx="10.2" cy="4.4" r="0.55" fill="#FFFFFF" />
          <circle cx="9.6" cy="6.2" r="0.55" fill="#FFFFFF" />
          <circle cx="7.7" cy="6.2" r="0.55" fill="#FFFFFF" />
        </svg>
      );
    case "JP":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="20" fill="#FFFFFF" />
          <circle cx="14" cy="10" r="5" fill="#BC002D" />
        </svg>
      );
    case "AU":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="20" fill="#012169" />
          <path d="M0 0L13 9M13 0L0 9" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M6.5 0V9M0 4.5H13" stroke="#FFFFFF" strokeWidth="2.6" />
          <path d="M6.5 0V9M0 4.5H13" stroke="#C8102E" strokeWidth="1.4" />
          <circle cx="6.5" cy="14.5" r="1.5" fill="#FFFFFF" />
          <circle cx="20.5" cy="5" r="0.9" fill="#FFFFFF" />
          <circle cx="23.5" cy="8.5" r="0.9" fill="#FFFFFF" />
          <circle cx="19" cy="10" r="0.9" fill="#FFFFFF" />
          <circle cx="21.5" cy="14.5" r="0.9" fill="#FFFFFF" />
        </svg>
      );
    case "CA":
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="20" fill="#FFFFFF" />
          <rect width="7" height="20" x="0" fill="#D80621" />
          <rect width="7" height="20" x="21" fill="#D80621" />
          <path
            d="M14 4L15.1 7.2L17.8 6.4L16.5 9.2L18.5 10.2L15.7 11.4L16.1 13.3L14.5 12.6V16H13.5V12.6L11.9 13.3L12.3 11.4L9.5 10.2L11.5 9.2L10.2 6.4L12.9 7.2L14 4Z"
            fill="#D80621"
          />
        </svg>
      );
    case "NL":
    default:
      return (
        <svg viewBox="0 0 28 20" className={cls} aria-hidden="true">
          <rect width="28" height="6.7" y="0" fill="#AE1C28" />
          <rect width="28" height="6.6" y="6.7" fill="#FFFFFF" />
          <rect width="28" height="6.7" y="13.3" fill="#21468B" />
        </svg>
      );
  }
}

interface CategoryCardProps {
  key?: string | number;
  category: Category;
  planCount: number;
  startingPrice?: number;
  onSelect: () => void;
}

function CategoryCard({ category, planCount, startingPrice, onSelect }: CategoryCardProps) {
  const [customBgFailed, setCustomBgFailed] = useState(false);
  const theme = getCategoryVisualTheme(category.name);
  const Icon = theme.icon;

  useEffect(() => {
    setCustomBgFailed(false);
  }, [category.imageUrl]);

  const bannerSrc =
    category.imageUrl && !customBgFailed ? category.imageUrl : theme.defaultBanner;
  const rawDesc = (category.description || "Explore available server tiers in this category.").trim();
  const descLines = rawDesc
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group text-left rounded-xl border border-slate-800 ${theme.hoverBorderClass} bg-[#0F1624] overflow-hidden transition-all duration-200 cursor-pointer flex flex-col h-full`}
    >
      {/* Category Embed with Background Image */}
      <div className="relative w-full p-5 min-h-[160px] flex-none flex flex-col justify-between overflow-hidden">
        <img
          src={bannerSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => {
            if (category.imageUrl && !customBgFailed) {
              setCustomBgFailed(true);
            }
          }}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#070A11] via-[#070A11]/65 to-[#070A11]/35"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 w-full flex-1">
          <div className="flex items-start justify-between gap-3 w-full">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center border backdrop-blur-xs ${theme.iconBoxClass}`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-200 bg-[#070A11]/70 border border-slate-700/70 px-2.5 py-1 rounded-md backdrop-blur-xs">
              {planCount} {planCount === 1 ? "plan" : "plans"}
            </span>
          </div>

          <div className="space-y-0.5">
            <p className={`text-[11px] font-medium tracking-wide ${theme.accentTextClass}`}>
              {theme.subtitle}
            </p>
            <h3 className="text-xl font-display font-bold text-slate-100 leading-tight drop-shadow-xs">
              {category.name}
            </h3>
          </div>
        </div>
      </div>

      {/* Category Description placed cleanly below the background image */}
      <div className="relative w-full flex-1 flex flex-col justify-between gap-4 px-5 py-4 border-t border-slate-800/90 bg-gradient-to-b from-[#0C1220] to-[#080C16] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${theme.glowGradientClass}`}
        />

        <div className="relative z-10 space-y-2">
          <div className="text-[11px] font-medium tracking-wide text-slate-400">
            {descLines.length > 1 ? "Tier Highlights" : "Overview"}
          </div>

          {descLines.length <= 1 ? (
            <p className="text-[13.5px] text-slate-200 leading-relaxed">
              {descLines[0]}
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/60">
              {descLines.map((rawLine, idx) => {
                const cleanLine = rawLine.replace(/^[-•*]\s+/, "");
                const colonIndex = cleanLine.indexOf(":");
                const hasKeyValue =
                  colonIndex > 0 &&
                  colonIndex <= 20 &&
                  colonIndex < cleanLine.length - 1;

                if (hasKeyValue) {
                  const label = cleanLine.slice(0, colonIndex).trim();
                  const value = cleanLine.slice(colonIndex + 1).trim();
                  return (
                    <li
                      key={idx}
                      className="py-1.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-400 shrink-0">{label}</span>
                      <span className="text-slate-100 font-medium font-mono tabular-nums text-right">
                        {value}
                      </span>
                    </li>
                  );
                }

                return (
                  <li
                    key={idx}
                    className="py-1.5 first:pt-0 last:pb-0 text-xs text-slate-200 leading-relaxed"
                  >
                    {cleanLine}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="relative z-10 pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2 text-xs">
          {typeof startingPrice === "number" ? (
            <span className="font-mono tabular-nums text-slate-300">
              From <strong className="text-slate-100 font-semibold">₹{startingPrice.toLocaleString("en-IN")}</strong>/mo
            </span>
          ) : (
            <span className="text-slate-400">Explore tier</span>
          )}
          <span className={`inline-flex items-center gap-1.5 font-medium transition-colors ${theme.accentTextClass}`}>
            View plans
            <ArrowRight className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${theme.arrowClass}`} />
          </span>
        </div>
      </div>
    </button>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.all([fetchPlans(), fetchCategories(), fetchTeam()])
      .then(([p, c, t]) => {
        if (!isMounted) return;
        const activeCats = c.filter((cat) => cat.active !== false);
        const activeCatIds = new Set(activeCats.map((cat) => cat.id));
        const activePlans = p.filter((plan) => plan.active !== false && activeCatIds.has(plan.categoryId));
        const activeTeam = t.filter((member) => member.active !== false);
        setPlans(activePlans);
        setCategories(activeCats);
        setTeamMembers(activeTeam);
        if (activeCats.length > 0) {
          setSelectedCategoryId(activeCats[0].id);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(err?.message || "Failed to load compute catalog.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading && location.hash) {
      const id = location.hash.replace("#", "");
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [loading, location.hash]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const filteredPlans = plans.filter((p) => p.categoryId === selectedCategoryId);

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
      <PublicHeader />

      {/* 1. Hero Section + 4-Column Infrastructure Strip */}
      <section className="pt-14 pb-16 md:pt-20 md:pb-24 px-4 sm:px-6 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <p className="text-xs font-medium text-indigo-400 tracking-wide">
                KVM Virtualization · NVMe Storage · 10 Gbps Network
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-display font-bold tracking-tight text-slate-100 leading-[1.08] [text-wrap:balance]">
                High-performance cloud servers built for reliability.
              </h1>

              <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-xl">
                Deploy isolated KVM virtual machines, dedicated bare-metal compute, and low-latency game servers with transparent INR billing and automated provisioning.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#plans"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Explore Compute Plans
                  <ArrowRight className="w-4 h-4" />
                </a>

                <Link
                  to={isAuthenticated ? (isAdmin ? "/admin/dashboard" : "/user/dashboard") : "/login"}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {isAuthenticated ? "Open Console" : "Sign In"}
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex"
            >
              <div className="relative w-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-800/80 bg-[#0B101B] flex flex-col items-center justify-center">
                {!heroImgFailed && (
                  <img
                    src={HERO_IMAGE}
                    alt="Astro Cloud obsidian data center racks"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#070A11] via-[#070A11]/65 to-[#070A11]/45 pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center justify-center px-6 pt-6 pb-14">
                  <div className="p-2 rounded-2xl bg-[#070A11]/85 border border-indigo-500/35 shadow-2xl backdrop-blur-sm">
                    <img
                      src="/assets/aistudio/ASTRO_PNG_f08d3f38.jpeg"
                      alt="Astro Cloud"
                      className="w-40 h-40 sm:w-48 sm:h-48 lg:w-52 lg:h-52 rounded-xl object-cover"
                    />
                  </div>
                </div>

                <div className="absolute bottom-5 left-5 right-5 z-10 flex items-center justify-between gap-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src="/assets/aistudio/ASTRO_PNG_f08d3f38.jpeg"
                      alt=""
                      aria-hidden="true"
                      className="w-5 h-5 rounded object-cover border border-indigo-500/30 shrink-0"
                    />
                    <span className="font-medium truncate">AMD EPYC &amp; Pure NVMe Arrays</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">12 Global PoPs</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-Column Infrastructure Metrics Strip */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-800/70 pt-8">
            <div className="p-4 rounded-xl bg-[#0B101B] border border-slate-800/70">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-100 font-mono tabular-nums">
                15,000+
              </div>
              <div className="text-xs text-slate-400 mt-1">Active Virtual Servers</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0B101B] border border-slate-800/70">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-100 font-mono tabular-nums">
                12
              </div>
              <div className="text-xs text-slate-400 mt-1">Global Edge Regions</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0B101B] border border-slate-800/70">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-100 font-mono tabular-nums">
                99.99%
              </div>
              <div className="text-xs text-slate-400 mt-1">Backed Uptime SLA</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0B101B] border border-slate-800/70">
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-100 font-mono tabular-nums">
                10 Gbps
              </div>
              <div className="text-xs text-slate-400 mt-1">Redundant Uplink Port</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Categories & Live Plan Selection */}
      <section id="plans" className="py-20 px-4 sm:px-6 bg-[#0B101B]/60 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-indigo-400">Compute Tiers</p>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-slate-100 tracking-tight [text-wrap:balance]">
                Choose your server architecture
              </h2>
              <p className="text-sm sm:text-base text-slate-400">
                Click any category below to open its dedicated plans page, or browse featured configurations right here.
              </p>
            </div>
            {selectedCategory && (
              <Link
                to={`/plans/${selectedCategory.id}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
              >
                Compare all {selectedCategory.name} plans
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-44 rounded-xl bg-[#0F1624] border border-slate-800 animate-pulse p-5" />
              ))}
            </div>
          ) : loadError ? (
            <div className="p-10 rounded-xl bg-[#0F1624] border border-rose-500/30 text-center text-rose-300 text-sm">
              {loadError}
            </div>
          ) : categories.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#0F1624] border border-slate-800 text-center text-slate-400 text-sm">
              No compute categories are currently published.
            </div>
          ) : (
            <>
              {/* Category Selector Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                {categories.map((cat) => {
                  const catPlans = plans.filter((p) => p.categoryId === cat.id);
                  const startingPrice =
                    catPlans.length > 0
                      ? Math.min(...catPlans.map((p) => p.price))
                      : undefined;

                  return (
                    <CategoryCard
                      key={cat.id}
                      category={cat}
                      planCount={catPlans.length}
                      startingPrice={startingPrice}
                      onSelect={() => navigate(`/plans/${cat.id}`)}
                    />
                  );
                })}
              </div>

              {/* Active Category Plans Grid */}
              <div className="pt-2">
                {filteredPlans.length === 0 ? (
                  <div className="p-10 rounded-xl bg-[#0F1624] border border-slate-800 text-center">
                    <p className="text-sm text-slate-400">
                      No plans available under {selectedCategory?.name || "this category"} yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                    {filteredPlans.map((plan, index) => (
                      <PlanCard
                        key={plan.id}
                        plan={plan}
                        categoryName={selectedCategory?.name}
                        isFeatured={filteredPlans.length >= 3 && index === 1}
                        onSelect={(planId) => navigate(`/checkout/${planId}`)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 3. Capabilities & Global Edge Bento */}
      <section id="capabilities" className="py-20 px-4 sm:px-6 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-indigo-400">Platform Architecture</p>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-slate-100 tracking-tight [text-wrap:balance]">
              Engineered for predictable throughput and low latency
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              Dedicated hardware isolation, always-on DDoS scrubbing, and automated provisioning across twelve global facilities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 p-7 rounded-xl bg-[#0F1624] border border-slate-800 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400">
                  <Shield className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">Up to 1 Tbps Mitigation</span>
              </div>
              <div>
                <h3 className="text-xl font-display font-bold text-slate-100 mb-2">
                  Always-On Layer 3/4/7 DDoS Mitigation
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  Every instance sits behind automated inline packet inspection. Volumetric floods and protocol anomalies are scrubbed at the edge in under a second with zero added latency to legitimate requests.
                </p>
              </div>
            </div>

            <div className="p-7 rounded-xl bg-[#0F1624] border border-slate-800 flex flex-col justify-between gap-6">
              <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-slate-100 mb-2">
                  60-Second Provisioning
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Automated orchestration deploys your OS image, network routing, and SSH access within seconds of order verification.
                </p>
              </div>
            </div>

            <div className="p-7 rounded-xl bg-[#0F1624] border border-slate-800 flex flex-col justify-between gap-6">
              <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-slate-100 mb-2">
                  99.99% Uptime Guarantee
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  N+1 redundant power feeds, dual-homed BGP routing, and enterprise RAID-10 NVMe storage arrays keep workloads online.
                </p>
              </div>
            </div>

            <div className="md:col-span-2 p-7 rounded-xl bg-[#0F1624] border border-slate-800 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#151F32] border border-slate-700/70 flex items-center justify-center text-indigo-400">
                  <Headset className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">Direct Engineer Desk</span>
              </div>
              <div>
                <h3 className="text-xl font-display font-bold text-slate-100 mb-2">
                  Direct Engineer Ticketing &amp; Transparent Billing
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  Open technical or billing tickets directly inside your Client Console and track responses in real time—with zero hidden bandwidth fees or surprise overages.
                </p>
              </div>
            </div>
          </div>

          {/* Global Regions Strip */}
          <div id="infrastructure" className="pt-4 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xl font-display font-bold text-slate-100 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-400" />
                Global Data Center Regions
              </h3>
              <span className="text-xs text-slate-400">Tier-1 multi-homed network PoPs</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {GLOBAL_LOCATIONS.map((loc) => (
                <div
                  key={loc.city}
                  className="p-4 rounded-xl bg-[#0B101B] border border-slate-800/80 hover:border-slate-700 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <RegionFlag country={loc.country} />
                      <span className="text-sm font-semibold text-slate-100 truncate">
                        {loc.city}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-1">
                      {loc.country} · {loc.region}
                    </div>
                  </div>
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Engineering Team & Customer Proof */}
      <section id="team" className="py-20 px-4 sm:px-6 bg-[#0B101B]/60 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto space-y-16">
          {teamMembers.length > 0 && (
            <div className="space-y-8">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-indigo-400">Operations &amp; Architecture</p>
                <h2 className="text-3xl md:text-4xl font-display font-bold text-slate-100 tracking-tight">
                  Meet the team
                </h2>
                <p className="text-sm sm:text-base text-slate-400">
                  The systems engineers maintaining Astro Cloud's global compute fleet.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {teamMembers.map((member, i) => {
                  const fallbackAvatar = TEAM_FALLBACK_AVATARS[i % TEAM_FALLBACK_AVATARS.length];
                  return (
                    <div
                      key={member.id || i}
                      className="p-6 rounded-xl bg-[#0F1624] border border-slate-800 flex items-start gap-4"
                    >
                      <img
                        src={member.imageUrl || fallbackAvatar}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
                        }}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-display font-bold text-slate-100 truncate">
                          {member.name}
                        </h3>
                        <p className="text-xs font-medium text-indigo-400 mb-2">{member.role}</p>
                        <p className="text-xs text-slate-400 leading-relaxed">{member.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Customer Proof Adjacent to Launch CTA */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Rohan Mehta",
                role: "Platform Lead, FinStack Labs",
                quote:
                  "Migrating our staging and API workers to Astro Cloud KVM nodes cut p95 query latency by 38% over 90 days with zero unplanned downtime.",
              },
              {
                name: "Elena Rostova",
                role: "Infrastructure Architect, Northbit",
                quote:
                  "Direct UPI verification and fast engineer ticket turnaround let our distributed team spin up regional EU nodes in minutes.",
              },
              {
                name: "Karan Verma",
                role: "Founder, CraftGrid Hosting",
                quote:
                  "Consistent NVMe disk I/O and reliable DDoS filtering keep our multiplayer servers stable even during peak weekend traffic spikes.",
              },
            ].map((item) => (
              <div
                key={item.name}
                className="p-6 rounded-xl bg-[#0F1624] border border-slate-800 flex flex-col justify-between gap-4"
              >
                <p className="text-sm text-slate-300 leading-relaxed">"{item.quote}"</p>
                <div className="pt-3 border-t border-slate-800/70">
                  <div className="text-sm font-semibold text-slate-100">{item.name}</div>
                  <div className="text-xs text-slate-400">{item.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Focused Conversion CTA */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto p-8 sm:p-12 rounded-2xl bg-[#0F1624] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Instant order review &amp; deployment</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-100 tracking-tight [text-wrap:balance]">
              Ready to deploy your next workload?
            </h2>
            <p className="text-sm text-slate-400">
              Pick a plan, apply your promotional code at checkout, and manage everything from your client dashboard.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#plans"
              className="px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              View All Plans
            </a>
          </div>
        </div>
      </section>

      <PublicFooter categories={categories} />
    </div>
  );
}
