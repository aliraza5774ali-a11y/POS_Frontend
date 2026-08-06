import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import * as LucideIcons from "lucide-react";
import { Receipt, ShoppingCart, Warehouse, CircleDollarSign, ArrowRight, Circle } from "lucide-react";
import usePermissions from "../hooks/usePermissions";
import { SIDEBAR_CATALOG } from "../components/config/sidebarCatalog.js"; 
import { Link, useNavigate } from "react-router-dom";
import homeLogo from '../assets/homeLogo.jpg'
// Resolve a lucide icon by the string name used in SIDEBAR_CATALOG.
// Falls back to a plain circle if the name doesn't match an export.
function resolveIcon(name) {
  return LucideIcons[name] || Circle;
}

// Flatten the sidebar tree into a list of leaf items (things with a real
// `path`) so we can show every module the user can access, not just the
// top-level groups.
function flattenCatalog(nodes, acc = []) {
  for (const node of nodes) {
    if (node.children?.length) {
      flattenCatalog(node.children, acc);
    } else if (node.path) {
      acc.push(node);
    }
  }
  return acc;
}

// Module cards shown on the home page.
// Labels/icons/paths are pulled straight from SIDEBAR_CATALOG so this stays
// in sync with the sidebar. Swap the `image` field for your own assets.
const HOME_MODULES = [
  {
    id: "sale",
    label: "Sales Invoice",
    description: "Ring up sales and print receipts",
    path: "/sale",
    permission: "ACCESS.SALES.READ",
    Icon: Receipt,
    image:
      "https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=800&q=80",
  },
  {
    id: "purchase",
    label: "Purchase",
    description: "Record incoming stock and supplier bills",
    path: "/purchase",
    permission: "ACCESS.PURCHASES.READ",
    Icon: ShoppingCart,
    image:
      "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=800&q=80",
  },
  {
    id: "stock",
    label: "Stock",
    description: "Track inventory across your locations",
    path: "/stock",
    permission: "ACCESS.STOCK.READ",
    Icon: Warehouse,
    image:
      "https://images.unsplash.com/photo-1553413077-190dd305871c?w=800&q=80",
  },
  {
    id: "accounts",
    label: "Accounts",
    description: "Day book, expenses, and reports",
    path: "/daybook",
    permission: "ACCESS.ACCOUNTS.READ",
    Icon: CircleDollarSign,
    image:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80",
  },
];

function ModuleCard({ mod, canAccess }) {
  const navigate = useNavigate()
  const { Icon, label, description, image } = mod;

  return (
    <button
      type="button"
      disabled={!canAccess}
      onClick={() => canAccess && navigate(mod.path)}
      className="group relative overflow-hidden rounded-2xl h-28 sm:h-32 text-left shadow-sm
                 disabled:cursor-not-allowed disabled:opacity-50
                 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
    >
      {/* Background image, dimmed + slightly blurred */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 blur-[1.5px]
                   transition-transform duration-500 group-hover:scale-110"
        style={{ backgroundImage: `url(${image})` }}
      />
      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-slate-900/60 group-hover:bg-slate-900/50 transition-colors duration-300" />

      {/* Content */}
      <div className="relative z-10 h-full flex items-center gap-3 p-4">
        <div className="w-9 h-9 shrink-0 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white">
          <Icon className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <h3 className="text-white font-bold text-sm leading-tight truncate">{label}</h3>
          <p className="text-slate-200 text-[11px] mt-0.5 truncate">{description}</p>
        </div>

        <ArrowRight className="w-3.5 h-3.5 text-white ml-auto shrink-0 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
      </div>
    </button>
  );
}

export default function Home() {
  const { user } = useSelector((state) => state.auth);
  const { role, can } = usePermissions();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isAdmin = role === "admin";

  // Every leaf module in the sidebar the current user can actually open.
  const accessibleModules = useMemo(() => {
    const all = flattenCatalog(SIDEBAR_CATALOG);
    return all.filter((m) => isAdmin || !m.permission || can(m.permission));
  }, [isAdmin, can]);

  const getGreeting = () => {
    const hour = time.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-8">
      {/* Full-width hero banner — cancels out <main>'s own padding
          (px-3 py-3 sm:px-4 sm:py-4 lg:px-6 lg:py-6) so it touches both
          edges of the content area next to the sidebar, not the whole
          viewport. Safe because <main> already has overflow-x-hidden. */}
      <div className="relative -mx-3 -mt-3 sm:-mx-4 sm:-mt-4 lg:-mx-6 lg:-mt-6 min-h-[320px] sm:min-h-[380px] lg:min-h-[460px] overflow-hidden">
        <img
          src={homeLogo}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-slate-950/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
        {/* Fades the hero's top edge into the page background in light mode
            so it doesn't read as a separate image dropped on a white page.
            No-op in dark mode since the page bg is already near-black. */}
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-gray-50 dark:from-transparent to-transparent" />
        {/* Fades the hero's bottom edge into the page background so it doesn't
            cut off abruptly — colors match main's bg in each theme. */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-gray-50 dark:from-slate-950 to-transparent" />

        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col justify-center min-h-[320px] sm:min-h-[380px] lg:min-h-[460px]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold tracking-widest uppercase mb-4 text-teal-200 w-fit border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Retail Network
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-2 max-w-xl">
            {getGreeting()}, {user?.name || user?.username || "there"}
          </h1>
          <p className="text-slate-200 max-w-md text-sm sm:text-base leading-relaxed mt-3">
            Manage sales, inventory, and checkout from a connected point-of-sale workspace.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-white text-xs font-semibold">
              Role: <span className="capitalize">{isAdmin ? "Admin" : user?.role || "User"}</span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> System online
            </div>
          </div>
        </div>
      </div>

      {/* Module cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Quick access</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOME_MODULES.map((mod) => (
            <ModuleCard key={mod.id} mod={mod} canAccess={isAdmin || can(mod.permission)} />
          ))}
        </div>

        {/* All modules the current user has access to */}
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mt-8 mb-4">
          Your modules
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {accessibleModules.map((mod) => {
            const Icon = resolveIcon(mod.icon);
            return (
              <Link
                key={mod.id}
                to={mod.path}
                className="flex items-center gap-2.5 rounded-xl border border-slate-100 dark:border-slate-800
                           bg-white dark:bg-slate-900 px-3.5 py-3 hover:border-teal-300 hover:shadow-sm transition"
              >
                <div className="w-8 h-8 shrink-0 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                  {mod.label}
                </span>
              </Link>
            );
          })}
          {accessibleModules.length === 0 && (
            <p className="col-span-full text-sm text-slate-400">
              No modules available for your role yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}