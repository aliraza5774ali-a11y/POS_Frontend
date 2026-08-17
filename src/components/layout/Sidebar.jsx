import React, { useState, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import ThemeToggle from "./ThemeToggle";
import { useSidebar } from "./SidebarContext";
import {
  MdHome,
  MdDashboard,
  MdSettings,
  MdInventory,
  MdMonetizationOn,
  MdPeople,
  MdShoppingCart,
  MdExpandMore,
  MdLogout,
  MdWarehouse,
  MdAddBox,
  MdRemoveCircle,
  MdRefresh,
  MdCategory,
  MdLabel,
  MdLocationOn,
  MdReceipt,
  MdAccountBalance,
  MdAssessment,
  MdLocalOffer,
  MdCalendarToday,
  MdSecurity,
  MdPerson,
  MdFactory,
  MdLocalShipping,
  MdStorefront,
  MdOutlineLayers,
  MdSwapHoriz,
  MdMenu,
  MdClose,
  MdBolt,
} from "react-icons/md";
import usePermissions from "../../hooks/usePermissions";
import { logout } from "../../features/auth/authSlice";
import { SIDEBAR_CATALOG } from "../config/sidebarCatalog.js";

// ── Icon name → component resolver ──────────────────────────
const ICON_MAP = {
  Home: MdHome,
  LayoutDashboard: MdDashboard,
  Boxes: MdInventory,
  Receipt: MdReceipt,
  ShoppingCart: MdShoppingCart,
  CalendarDays: MdCalendarToday,
  Warehouse: MdWarehouse,
  PackagePlus: MdAddBox,
  RefreshCcw: MdRefresh,
  ArrowLeftRight: MdSwapHoriz,
  MinusCircle: MdRemoveCircle,
  Landmark: MdAccountBalance,
  Factory: MdFactory,
  Users: MdPeople,
  CircleDollarSign: MdMonetizationOn,
  BarChart3: MdAssessment,
  Settings: MdSettings,
  Truck: MdLocalShipping,
  Layers: MdOutlineLayers,
  Tags: MdCategory,
  Tag: MdLocalOffer,
  Label: MdLabel,
  MapPin: MdLocationOn,
  ShieldCheck: MdSecurity,
};

function resolveIcon(name) {
  return ICON_MAP[name] || null;
}

function pathMatchesItem(item, pathname) {
  if (item.path) return pathname.startsWith(item.path);
  return item.children?.some((c) => pathMatchesItem(c, pathname));
}

const ACTIVE_ROW =
  "bg-teal-50/80 text-teal-700 font-semibold shadow-xs " +
  "dark:bg-teal-500/20 dark:text-teal-200 dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-teal-400/30";
const INACTIVE_ROW =
  "text-slate-600 dark:text-slate-400 " +
  "hover:bg-slate-100/80 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200 transition-colors";
const ACTIVE_ICON = "text-teal-600 dark:text-teal-300";
const INACTIVE_ICON = "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300";

function NavBadge({ badge }) {
  if (!badge) return null;
  const isNew = badge.tone === "new";
  return (
    <span
      className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none tracking-wide ${
        isNew
          ? "bg-teal-50 text-teal-600 dark:bg-teal-400/15 dark:text-teal-300"
          : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      {badge.text}
    </span>
  );
}

function NestedDropdown({ item, openId, setOpenId }) {
  const location = useLocation();
  const isActive = item.children?.some((c) =>
    pathMatchesItem(c, location.pathname),
  );
  const isOpen = openId === item.id;
  const Icon = resolveIcon(item.icon);

  return (
    <div>
      <button
        onClick={() => setOpenId(isOpen ? null : item.id)}
        className={`w-full flex items-center justify-between rounded-md pl-2 pr-2 py-1.5 text-[13.5px] transition-colors duration-150 ${
          isActive ? ACTIVE_ROW : INACTIVE_ROW
        }`}
      >
        <div className="flex items-center gap-2">
          {Icon && (
            <Icon className={`text-[16px] shrink-0 ${isActive ? ACTIVE_ICON : INACTIVE_ICON}`} />
          )}
          {item.label}
          <NavBadge badge={item.badge} />
        </div>
        <MdExpandMore
          className={`text-sm transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="ml-2.5 mt-0.5 mb-1 border-l border-gray-200 dark:border-slate-800 pl-2 space-y-0.5">
          {item.children.map((child) => {
            const ChildIcon = resolveIcon(child.icon);
            return (
              <NavLink
                key={child.path}
                to={child.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors duration-150 ${
                    isActive ? ACTIVE_ROW : INACTIVE_ROW
                  }`
                }
              >
                {ChildIcon && <ChildIcon className="text-[14px] shrink-0" />}
                {child.label}
                <NavBadge badge={child.badge} />
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NestedChildren({ children, onNavigate }) {
  const [nestedOpenId, setNestedOpenId] = useState(() => {
    const loc = window.location.pathname;
    for (const c of children) {
      if (c.children?.some((gc) => loc.startsWith(gc.path))) return c.id;
    }
    return null;
  });

  return children.map((child) => {
    if (child.children) {
      return (
        <NestedDropdown
          key={child.id}
          item={child}
          openId={nestedOpenId}
          setOpenId={setNestedOpenId}
        />
      );
    }
    const ChildIcon = resolveIcon(child.icon);
    return (
      <NavLink
        key={child.path}
        to={child.path}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-2 rounded-md px-2 py-1.5 text-[13.5px] transition-colors duration-150 ${
            isActive ? ACTIVE_ROW : INACTIVE_ROW
          }`
        }
      >
        {ChildIcon && <ChildIcon className="text-[15px] shrink-0" />}
        {child.label}
        <NavBadge badge={child.badge} />
      </NavLink>
    );
  });
}

// ── Collapsed (icons-only) row — used when sidebar.collapsed is true ──
function CollapsedItem({ item }) {
  const location = useLocation();
  const isActive = pathMatchesItem(item, location.pathname);
  const Icon = resolveIcon(item.icon);
  if (!Icon) return null;

  // In collapsed mode, dropdown items just link to their first child
  // (or do nothing if there's no path anywhere in the branch) since
  // there's no room to render a flyout submenu here.
  const target = item.path || item.children?.find((c) => c.path)?.path;

  if (!target) return null;

  return (
    <NavLink
      to={target}
      title={item.label}
      className={`flex items-center justify-center rounded-md p-2 transition-colors duration-150 ${
        isActive ? ACTIVE_ROW : INACTIVE_ROW
      }`}
    >
      <Icon className={`text-[18px] ${isActive ? ACTIVE_ICON : INACTIVE_ICON}`} />
    </NavLink>
  );
}

function SidebarItem({ item, openId, setOpenId, onNavigate }) {
  const location = useLocation();
  const isActive = pathMatchesItem(item, location.pathname);
  const isOpen = openId === item.id;
  const Icon = resolveIcon(item.icon);

  if (item.path) {
    return (
      <NavLink
        to={item.path}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-2 rounded-md pl-2 pr-2 py-1.5 text-[13.5px] transition-colors duration-150 ${
            isActive ? ACTIVE_ROW : INACTIVE_ROW
          }`
        }
      >
        {({ isActive }) => (
          <>
            {Icon && (
              <Icon className={`text-[16px] shrink-0 ${isActive ? ACTIVE_ICON : INACTIVE_ICON}`} />
            )}
            <span>{item.label}</span>
            <NavBadge badge={item.badge} />
          </>
        )}
      </NavLink>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpenId(isOpen ? null : item.id)}
        className={`w-full flex items-center justify-between rounded-md pl-2 pr-2 py-1.5 text-[13.5px] transition-colors duration-150 ${
          isActive ? ACTIVE_ROW : INACTIVE_ROW
        }`}
      >
        <div className="flex items-center gap-2">
          {Icon && (
            <Icon className={`text-[16px] shrink-0 ${isActive ? ACTIVE_ICON : INACTIVE_ICON}`} />
          )}
          <span>{item.label}</span>
          <NavBadge badge={item.badge} />
        </div>
        <MdExpandMore
          className={`text-sm shrink-0 transition-transform duration-200 text-gray-400 dark:text-slate-500 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="ml-2.5 mt-0.5 mb-1 space-y-0.5 border-l border-gray-200 dark:border-slate-800 pl-2">
          <NestedChildren children={item.children} onNavigate={onNavigate} />
        </div>
      )}
    </div>
  );
}

function isVisible(item, can) {
  const ownAccess = !item.permission || can(item.permission);
  if (!item.children) return ownAccess;
  const anyChildVisible = item.children.some((child) => isVisible(child, can));
  return ownAccess || anyChildVisible;
}

function filterCatalog(items, can) {
  return items
    .filter((item) => isVisible(item, can))
    .map((item) =>
      item.children
        ? { ...item, children: filterCatalog(item.children, can) }
        : item,
    )
    .filter((item) => !item.children || item.children.length > 0);
}

function SidebarContent({ onNavigate, collapsed }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const { can } = usePermissions();

  const filteredCatalog = filterCatalog(SIDEBAR_CATALOG, can);

  const [openId, setOpenId] = useState(() => {
    for (const item of filteredCatalog) {
      if (item.children && pathMatchesItem(item, location.pathname))
        return item.id;
    }
    return null;
  });

  return (
    <div
      className={`relative z-30 flex h-screen max-h-screen max-w-[85vw] flex-col overflow-hidden border-r border-gray-200 bg-white transition-[width] duration-200 dark:border-slate-800 dark:bg-[#192234] ${
        collapsed ? "w-16" : "w-56"
      }`}
    >
      <div className="flex h-14 items-center justify-between border-b border-gray-200 px-3 shrink-0 transition-colors duration-300 dark:border-slate-800">
        <div className={`flex items-center gap-2 min-w-0 ${collapsed ? "justify-center w-full" : ""}`}>
          <div className="w-7 h-7 bg-teal-500 rounded-md flex items-center justify-center shrink-0">
            <MdStorefront className="text-white text-[15px]" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <h1 className="text-[13px] font-semibold text-gray-900 dark:text-white leading-tight">
                POS System
              </h1>
              <p className="text-[9.5px] font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500">
                Management
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {collapsed
          ? filteredCatalog.map((item) => <CollapsedItem key={item.id} item={item} />)
          : filteredCatalog.map((item) => (
              <SidebarItem
                key={item.id}
                item={item}
                openId={openId}
                setOpenId={setOpenId}
                onNavigate={onNavigate}
              />
            ))}
      </div>

      <div className="mt-auto border-t border-gray-200 p-2 shrink-0 transition-colors duration-300 dark:border-slate-800">
        {user && (
          <div className={`flex items-center gap-1.5 ${collapsed ? "flex-col" : ""}`}>
            <NavLink
              to="/profile"
              title={user.username || user.name}
              className={`flex items-center gap-2 rounded-md hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                collapsed ? "justify-center p-1.5" : "flex-1 min-w-0 px-2 py-1.5"
              }`}
            >
              <div
                className="rounded-full bg-teal-100 dark:bg-teal-400/15 flex items-center justify-center shrink-0"
                style={{ width: "26px", height: "26px" }}
              >
                <MdPerson className="text-teal-600 dark:text-teal-300 text-[13px]" />
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-gray-700 dark:text-slate-200 truncate">
                    {user.username || user.name}
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-slate-500 truncate capitalize">
                    {user.role || "User"}
                  </p>
                </div>
              )}
            </NavLink>

            <button
              title="Logout"
              onClick={() => dispatch(logout())}
              className="flex items-center justify-center w-8 h-8 rounded-md text-red-500 dark:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-900/20 transition-colors duration-150 shrink-0"
            >
              <MdLogout className="text-[15px]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const Sidebar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const overlayRef = useRef(null);
  const location = useLocation();
  const { collapsed } = useSidebar();

  useEffect(() => {
    const timer = setTimeout(() => setMobileOpen(false), 0);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className={`fixed left-3 top-3 z-50 flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 shadow-sm transition-all hover:bg-gray-50 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden ${
          mobileOpen ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
        aria-label="Open menu"
      >
        <MdMenu className="text-lg" />
      </button>

      <div className="hidden h-screen shrink-0 lg:flex">
        <div className="sticky top-0 h-screen self-start">
          <SidebarContent onNavigate={() => {}} collapsed={collapsed} />
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              ref={overlayRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.22, ease: "easeOut" }}
              className="relative z-10 flex h-full max-w-[85vw]"
            >
              {/* Mobile drawer always shows the full (non-collapsed) sidebar */}
              <SidebarContent onNavigate={() => setMobileOpen(false)} collapsed={false} />
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                aria-label="Close menu"
              >
                <MdClose className="text-base" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;