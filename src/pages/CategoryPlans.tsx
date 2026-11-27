import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Category, Plan } from "../types";
import { fetchPlans, fetchCategories } from "../api";
import PublicHeader from "../components/PublicHeader";
import PublicFooter from "../components/PublicFooter";
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  MemoryStick,
  Database,
  Activity,
  Server,
} from "lucide-react";

export default function CategoryPlans() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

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

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-800/80 pb-6">
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-3xl sm:text-4xl font-display font-bold text-slate-100 tracking-tight [text-wrap:balance]">
                {loading ? "Loading Plans..." : category ? `${category.name} Compute Plans` : "Compute Plans"}
              </h1>
              {category && (
                <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                  {category.description}
                </p>
              )}
            </div>

            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#0B101B] border border-slate-800">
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
              className={`grid grid-cols-1 gap-6 ${
                filteredPlans.length === 1
                  ? "md:grid-cols-1 max-w-md mx-auto"
                  : filteredPlans.length === 2
                  ? "md:grid-cols-2 max-w-4xl mx-auto"
                  : "md:grid-cols-3"
              }`}
            >
              {filteredPlans.map((plan, index) => {
                const isRecommended = filteredPlans.length >= 3 && index === 1;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl bg-[#0F1624] border flex flex-col justify-between overflow-hidden transition-colors ${
                      isRecommended
                        ? "border-indigo-500/70"
                        : "border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {isRecommended && (
                      <div className="px-6 py-1.5 bg-indigo-600/15 border-b border-indigo-500/25 text-xs font-semibold text-indigo-300 text-center">
                        Most Popular Configuration
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                      <div>
                        <div className="pb-5 mb-5 border-b border-slate-800/80 flex items-start justify-between gap-4">
                          <div>
                            <div className="text-xs text-slate-400 mb-1">
                              {category?.name || "Compute"} · Monthly
                            </div>
                            <h3 className="text-xl font-display font-bold text-slate-100">
                              {plan.name}
                            </h3>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-display font-bold text-slate-100 font-mono tabular-nums">
                              ₹{plan.price.toLocaleString("en-IN")}
                            </div>
                            <div className="text-xs text-slate-500">/month</div>
                          </div>
                        </div>

                        <dl className="space-y-3.5 text-sm">
                          <div className="flex items-center justify-between pb-3 border-b border-slate-800/50">
                            <dt className="flex items-center gap-2.5 text-slate-400">
                              <Cpu className="w-4 h-4 text-slate-500" />
                              vCPU Cores
                            </dt>
                            <dd className="font-mono tabular-nums font-medium text-slate-100">{plan.cpu}</dd>
                          </div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-800/50">
                            <dt className="flex items-center gap-2.5 text-slate-400">
                              <MemoryStick className="w-4 h-4 text-slate-500" />
                              Memory
                            </dt>
                            <dd className="font-mono tabular-nums font-medium text-slate-100">{plan.ram}</dd>
                          </div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-800/50">
                            <dt className="flex items-center gap-2.5 text-slate-400">
                              <Database className="w-4 h-4 text-slate-500" />
                              NVMe Storage
                            </dt>
                            <dd className="font-mono tabular-nums font-medium text-slate-100">{plan.storage}</dd>
                          </div>
                          <div className="flex items-center justify-between">
                            <dt className="flex items-center gap-2.5 text-slate-400">
                              <Activity className="w-4 h-4 text-slate-500" />
                              Bandwidth
                            </dt>
                            <dd className="font-mono tabular-nums font-medium text-slate-100">{plan.bandwidth}</dd>
                          </div>
                        </dl>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/checkout/${plan.id}`)}
                        className={`w-full py-3 px-4 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                          isRecommended
                            ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                            : "bg-[#151F32] hover:bg-indigo-600 text-slate-100 border border-slate-700/80 hover:border-indigo-500"
                        }`}
                      >
                        Deploy Now
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Specification Comparison Table */}
            {filteredPlans.length >= 2 && (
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
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.cpu}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.ram}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.storage}</td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-slate-300">{plan.bandwidth}</td>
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
