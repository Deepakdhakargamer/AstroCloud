import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Category, Plan } from "../types";
import { fetchPlans, fetchCategories } from "../api";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";
import PlanCard from "../components/PlanCard";
import { getCategoryVisualTheme } from "../utils/categoryVisuals";
import {
  ArrowLeft,
  Server,
} from "lucide-react";

export default function CategoryPlans() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setBgFailed(false);
  }, [categoryId]);

  useEffect(() => {
    let isMounted = true;
    Promise.all([fetchPlans(), fetchCategories()])
      .then(([p, c]) => {
        if (!isMounted) return;
        const activeCats = c.filter((cat) => cat.active !== false);
        const activeCatIds = new Set(activeCats.map((cat) => cat.id));
        setCategories(activeCats);
        setPlans(p.filter((plan) => plan.active !== false && activeCatIds.has(plan.categoryId)));
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(err?.message || "Failed to load compute plans.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const category = categories.find((c) => c.id === categoryId);
  const filteredPlans = category ? plans.filter((p) => p.categoryId === category.id) : [];
  const theme = category ? getCategoryVisualTheme(category.name) : null;
  const CategoryIcon = theme?.icon || Server;
  const bannerSrc =
    category && (category.imageUrl && !bgFailed ? category.imageUrl : theme?.defaultBanner);

  const descLines = (category?.description || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
      <PublicHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Top Context & Category Switcher Tabs */}
        <div className="space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>

          <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F1624]">
            {category && bannerSrc && (
              <div className="relative h-44 sm:h-52 w-full overflow-hidden border-b border-slate-800/80">
                <img
                  src={bannerSrc}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (category.imageUrl && !bgFailed) {
                      setBgFailed(true);
                    }
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0F1624] via-[#070A11]/60 to-[#070A11]/35 pointer-events-none"
                />
                <div className="relative z-10 h-full p-6 sm:p-8 flex items-end justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center border backdrop-blur-xs shrink-0 ${
                        theme?.iconBoxClass || "bg-indigo-500/20 border-indigo-400/50 text-indigo-300"
                      }`}
                    >
                      <CategoryIcon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-medium tracking-wide ${theme?.accentTextClass || "text-indigo-300"}`}>
                        {theme?.subtitle || "Cloud Infrastructure"}
                      </p>
                      <h1 className="text-3xl sm:text-4xl font-display font-bold text-slate-100 tracking-tight truncate">
                        {category.name} Compute Plans
                      </h1>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex text-xs font-mono tabular-nums text-slate-200 bg-[#070A11]/75 border border-slate-700/70 px-3 py-1.5 rounded-lg backdrop-blur-xs shrink-0">
                    {filteredPlans.length} {filteredPlans.length === 1 ? "plan" : "plans"}
                  </span>
                </div>
              </div>
            )}

            <div className="relative p-6 sm:p-8 bg-gradient-to-b from-[#0C1220] to-[#080C16] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              {theme && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 ${theme.glowGradientClass}`}
                />
              )}

              <div className="relative z-10 space-y-2.5 max-w-2xl">
                {!category && (
                  <h1 className="text-3xl sm:text-4xl font-display font-bold text-slate-100 tracking-tight">
                    {loading ? "Loading Plans..." : "Compute Plans"}
                  </h1>
                )}

                {descLines.length <= 1 ? (
                  descLines[0] && (
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {descLines[0]}
                    </p>
                  )
                ) : (
                  <div className="flex flex-wrap gap-x-6 gap-y-2">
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
                          <div key={idx} className="text-xs sm:text-sm flex items-baseline gap-2">
                            <span className="text-slate-400">{label}:</span>
                            <span className="text-slate-100 font-medium">{value}</span>
                          </div>
                        );
                      }
                      return (
                        <p key={idx} className="text-xs sm:text-sm text-slate-200">
                          {cleanLine}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>

              {categories.length > 0 && (
                <div className="relative z-10 flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#0B101B] border border-slate-800 shrink-0">
                  {categories.map((cat) => {
                    const isActive = cat.id === categoryId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => navigate(`/plans/${cat.id}`)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400 hover:text-slate-100 hover:bg-[#151F32]"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Plans Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-80 rounded-xl bg-[#0F1624] border border-slate-800 animate-pulse p-6" />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-12 rounded-xl bg-[#0F1624] border border-rose-500/30 text-center space-y-3">
            <Server className="w-8 h-8 text-rose-400 mx-auto" />
            <h2 className="text-lg font-display font-semibold text-rose-300">
              Unable to load plans
            </h2>
            <p className="text-sm text-slate-400">{loadError}</p>
          </div>
        ) : !category ? (
          <div className="p-12 rounded-xl bg-[#0F1624] border border-slate-800 text-center space-y-3">
            <Server className="w-8 h-8 text-slate-500 mx-auto" />
            <h2 className="text-lg font-display font-semibold text-slate-200">
              Category not found or inactive
            </h2>
            <p className="text-sm text-slate-400">
              Switch to another infrastructure category above or return to the homepage.
            </p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="p-12 rounded-xl bg-[#0F1624] border border-slate-800 text-center space-y-3">
            <Server className="w-8 h-8 text-slate-500 mx-auto" />
            <h2 className="text-lg font-display font-semibold text-slate-200">
              No plans in this category yet
            </h2>
            <p className="text-sm text-slate-400">
              Switch to another infrastructure category above or return to the homepage.
            </p>
          </div>
        ) : (
          <>
            <div
              className={`grid grid-cols-1 gap-6 items-stretch ${
                filteredPlans.length === 1
                  ? "md:grid-cols-1 max-w-md mx-auto"
                  : filteredPlans.length === 2
                  ? "md:grid-cols-2 max-w-4xl mx-auto"
                  : "md:grid-cols-3"
              }`}
            >
              {filteredPlans.map((plan, index) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  categoryName={category?.name}
                  isFeatured={filteredPlans.length >= 3 && index === 1}
                  onSelect={(id) => navigate(`/checkout/${id}`)}
                />
              ))}
            </div>

            {/* Specification Comparison Table (shown when specs exist) */}
            {filteredPlans.length >= 2 &&
              filteredPlans.some((p) => p.cpu || p.ram || p.storage || p.bandwidth) && (
              <div className="pt-4 space-y-4">
                <h2 className="text-xl font-display font-bold text-slate-100">
                  Specification Comparison
                </h2>
                <div className="rounded-xl bg-[#0F1624] border border-slate-800 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#0B101B] border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="py-3.5 px-5">Plan</th>
                          <th className="py-3.5 px-5">vCPU</th>
                          <th className="py-3.5 px-5">Memory</th>
                          <th className="py-3.5 px-5">Storage</th>
                          <th className="py-3.5 px-5">Bandwidth</th>
                          <th className="py-3.5 px-5 text-right">Monthly Price</th>
                          <th className="py-3.5 px-5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {filteredPlans.map((plan) => (
                          <tr key={plan.id} className="hover:bg-[#151F32]/50 transition-colors">
                            <td className="py-3.5 px-5 font-semibold text-slate-100">{plan.name}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.cpu || "—"}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.ram || "—"}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.storage || "—"}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.bandwidth || "—"}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums font-semibold text-slate-100 text-right">
                              ₹{plan.price.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => navigate(`/checkout/${plan.id}`)}
                                className="px-3 py-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Select
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <PublicFooter categories={categories} />
    </div>
  );
}
