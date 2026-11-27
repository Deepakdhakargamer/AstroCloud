import { Link } from "react-router-dom";
import { Category } from "../types";

interface PublicFooterProps {
  categories?: Category[];
}

export default function PublicFooter({ categories = [] }: PublicFooterProps) {
  return (
    <footer className="border-t border-slate-800/70 bg-[#070A11] pt-14 pb-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 mb-12">
        <div className="space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5 text-lg font-display font-bold text-slate-100">
            <img
              src="/assets/aistudio/ASTRO_PNG_f08d3f38.jpeg"
              alt="Astro Cloud Logo"
              className="w-9 h-9 rounded-lg object-cover border border-indigo-500/30 shrink-0"
            />
            <span>Astro Cloud</span>
          </Link>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
            High-frequency KVM compute, NVMe block storage, and dedicated infrastructure provisioned with predictable pricing.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-display font-semibold text-slate-200 mb-3.5">Infrastructure</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            {categories.length > 0 ? (
              categories.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <Link to={`/plans/${cat.id}`} className="hover:text-slate-100 transition-colors">
                    {cat.name} Hosting
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link to="/#plans" className="hover:text-slate-100 transition-colors">
                  Explore Compute Plans
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-display font-semibold text-slate-200 mb-3.5">Platform</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li>
              <Link to="/#infrastructure" className="hover:text-slate-100 transition-colors">
                Global Locations
              </Link>
            </li>
            <li>
              <Link to="/#capabilities" className="hover:text-slate-100 transition-colors">
                Security & DDoS Shield
              </Link>
            </li>
            <li>
              <Link to="/#team" className="hover:text-slate-100 transition-colors">
                Engineering Team
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-display font-semibold text-slate-200 mb-3.5">Account & Support</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li>
              <Link to="/user/orders" className="hover:text-slate-100 transition-colors">
                My Orders
              </Link>
            </li>
            <li>
              <Link to="/user/tickets" className="hover:text-slate-100 transition-colors">
                Support Tickets
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-slate-100 transition-colors">
                Client Sign In
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Astro Cloud Infrastructure. All rights reserved.</p>
        <p className="tabular-nums">99.99% Uptime SLA · Layer 3/4/7 Mitigation</p>
      </div>
    </footer>
  );
}
