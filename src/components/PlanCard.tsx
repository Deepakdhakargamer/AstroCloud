import { useEffect, useState } from "react";
import { Plan } from "../types";
import { ArrowRight, Server } from "lucide-react";

interface PlanCardProps {
  key?: string | number;
  plan: Plan;
  categoryName?: string;
  isFeatured?: boolean;
  onSelect: (planId: string) => void;
}

export default function PlanCard({
  plan,
  categoryName,
  isFeatured = false,
  onSelect,
}: PlanCardProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [plan.logoUrl]);

  const legacyLine1 = [plan.cpu, plan.ram].filter(Boolean).join(" · ");
  const legacyLine2 = [plan.storage, plan.bandwidth].filter(Boolean).join(" · ");

  const description1 = plan.description1?.trim() || legacyLine1;
  const description2 = plan.description2?.trim() || legacyLine2;

  return (
    <article
      className={`group rounded-xl bg-[#0F1624] border overflow-hidden flex flex-col justify-between transition-colors ${
        isFeatured
          ? "border-indigo-500/65"
          : "border-slate-800 hover:border-slate-700"
      }`}
    >
      {/* Card Top: Logo + Plan Name, Price, and Description 1 */}
      <div className="p-6 pb-5 flex flex-col gap-3.5">
        {/* Header: Logo + Plan Name (Left) & Price (Top Right) */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-[#0B101B] border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center">
              {plan.logoUrl && !logoFailed ? (
                <img
                  src={plan.logoUrl}
                  alt={`${plan.name} logo`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Server className="w-5 h-5 text-indigo-400" />
              )}
            </div>

            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-display font-bold text-slate-100 leading-tight truncate">
                {plan.name}
              </h3>
              {(categoryName || isFeatured) && (
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {categoryName || "Compute"}
                  {isFeatured ? " · Recommended" : ""}
                </p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xl sm:text-2xl font-display font-bold text-slate-100 font-mono tabular-nums leading-tight">
              ₹{plan.price.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400">per month</div>
          </div>
        </div>

        {/* Description 1 (Small Text) */}
        {description1 && (
          <p className="text-xs font-medium text-indigo-300/90 leading-relaxed">
            {description1}
          </p>
        )}
      </div>

      {/* Embedded Section: Description 2 & Action */}
      <div className="relative flex-1 flex flex-col justify-between gap-5 p-6 border-t border-slate-800/90 bg-gradient-to-b from-[#0C1220] to-[#080C16] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            isFeatured
              ? "bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),transparent_72%)]"
              : "bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.06),transparent_70%)]"
          }`}
        />

        <div className="relative z-10 flex-1 flex flex-col justify-between gap-5">
          {description2 ? (
            (() => {
              const lines = description2
                .split(/\r?\n/)
                .map((line) => line.trim())
                .filter(Boolean);

              if (lines.length <= 1) {
                return (
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-slate-400 tracking-wide">
                      Plan Details
                    </div>
                    <p className="text-[14.5px] text-slate-200 leading-relaxed">
                      {lines[0]}
                    </p>
                  </div>
                );
              }

              return (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-medium text-slate-400 tracking-wide">
                    Included Highlights
                  </div>
                  <ul className="divide-y divide-slate-800/60">
                    {lines.map((rawLine, idx) => {
                      const cleanLine = rawLine.replace(/^[-•*]\s+/, "");
                      const colonIndex = cleanLine.indexOf(":");
                      const hasKeyValue =
                        colonIndex > 0 &&
                        colonIndex <= 22 &&
                        colonIndex < cleanLine.length - 1;

                      if (hasKeyValue) {
                        const label = cleanLine.slice(0, colonIndex).trim();
                        const value = cleanLine.slice(colonIndex + 1).trim();
                        return (
                          <li
                            key={idx}
                            className="py-2 first:pt-0 last:pb-0 flex items-baseline justify-between gap-4 text-sm"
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
                          className="py-2 first:pt-0 last:pb-0 text-sm text-slate-200 leading-relaxed"
                        >
                          {cleanLine}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })()
          ) : (
            <div />
          )}

          <div className="pt-4 border-t border-slate-800/60">
            <button
              type="button"
              onClick={() => onSelect(plan.id)}
              className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isFeatured
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                  : "bg-[#151F32] hover:bg-indigo-600 text-slate-100 border border-slate-700/80 hover:border-indigo-500"
              }`}
            >
              Deploy Now
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
