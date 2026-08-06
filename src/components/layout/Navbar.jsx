import React, { useEffect, useRef, useState } from "react";
import {
  MdNotifications,
  MdLogout,
  MdDoneAll,
  MdPerson,
  MdExpandMore,
  MdSearch,
  MdMenuOpen,
  MdMenu,
} from "react-icons/md";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { logout } from "../../features/auth/authSlice";
import { motion, AnimatePresence } from "framer-motion";
import ThemeToggle from "./ThemeToggle";
import { useSidebar } from "./SidebarContext";
import CommandPalette from "./CommandPalette";

const pageTitles = {};

const sampleNotifications = [
  { id: 1, title: "Welcome to the system", read: false },
  { id: 2, title: "Your profile was updated", read: false },
  { id: 3, title: "New feature available", read: true },
];

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const location = useLocation();
  const { collapsed, toggleCollapsed } = useSidebar();

  const [notifications, setNotifications] = useState(sampleNotifications);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getPageTitle = () => {
    const path = location.pathname;
    if (pageTitles[path]) return pageTitles[path];
    const parentPath = Object.keys(pageTitles).find((p) =>
      path.startsWith(p + "/"),
    );
    if (parentPath) return pageTitles[parentPath];

    const fallbackTitle = path
      .split("/")
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

    return fallbackTitle || "Dashboard";
  };

  const pageTitle = getPageTitle();

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target))
        setShowNotif(false);
      if (profileRef.current && !profileRef.current.contains(e.target))
        setShowProfile(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Ctrl+K / ⌘K opens the command palette.
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = () => dispatch(logout());

  const initials = (user?.name || "A")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="relative flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-2 transition-colors duration-300 z-40 dark:border-slate-800 dark:bg-slate-900 sm:gap-3 sm:px-4">
      {/* ── Left: Collapse toggle + Page Title ── */}
      <div className="flex min-w-0 items-center gap-2 pl-11 lg:pl-0">
        <button
          onClick={toggleCollapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          {collapsed ? (
            <MdMenu className="text-[17px]" />
          ) : (
            <MdMenuOpen className="text-[17px]" />
          )}
        </button>
        <h2 className="truncate text-[13.5px] font-semibold text-gray-900 dark:text-slate-100">
          {pageTitle}
        </h2>
      </div>

      {/* ── Center: Search → opens command palette ── */}
      <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 sm:max-w-sm sm:mx-4">
        <button
          onClick={() => setPaletteOpen(true)}
          className="flex w-full items-center gap-2 rounded-md border border-gray-200 bg-gray-50 py-1.5 pl-2.5 pr-2 text-left text-[12.5px] text-gray-400 outline-none transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-500 dark:hover:bg-slate-800"
        >
          <MdSearch className="text-[15px] shrink-0" />
          <span className="flex-1">Search for a command...</span>
          <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500 sm:flex">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* ── Right: Actions ── */}
      <div className="flex items-center gap-1">
        <ThemeToggle />

        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setShowNotif(!showNotif);
              setShowProfile(false);
            }}
            className={`relative flex items-center justify-center w-8 h-8 rounded-md transition-colors ${
              showNotif
                ? "bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400"
                : "text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800"
            }`}
          >
            <MdNotifications className="text-[17px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] bg-red-500 rounded-full text-white text-[9px] flex items-center justify-center font-semibold px-1 ring-2 ring-white dark:ring-slate-900">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotif && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-x-3 top-[3.25rem] z-50 rounded-lg border border-gray-200 bg-white shadow-lg overflow-hidden dark:border-slate-700 dark:bg-slate-800 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80"
              >
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-3 py-2.5 dark:border-slate-700">
                  <h3 className="text-[12.5px] font-semibold text-gray-800 dark:text-slate-100">
                    Notifications
                  </h3>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-primary-600 hover:underline dark:text-primary-400"
                    >
                      <MdDoneAll className="text-xs" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-[min(60vh,20rem)] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-8 text-center text-gray-400">
                      <MdNotifications className="mb-2 text-2xl text-gray-200 dark:text-slate-700" />
                      <p className="text-[11.5px]">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => markAsRead(n.id)}
                        className={`cursor-pointer border-b border-gray-50 px-3 py-2.5 transition-colors hover:bg-gray-50 dark:border-slate-700/50 dark:hover:bg-slate-700/40 ${
                          !n.read ? "bg-primary-50/40 dark:bg-primary-900/10" : ""
                        }`}
                      >
                        <p
                          className={`pr-6 text-[11.5px] leading-5 ${
                            !n.read
                              ? "font-semibold text-slate-800 dark:text-slate-100"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {n.title}
                        </p>
                        {!n.read && (
                          <span className="mt-1.5 inline-flex rounded-full bg-primary-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                            New
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="w-px h-5 bg-gray-200 dark:bg-slate-700 mx-0.5" />

        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotif(false);
            }}
            className={`flex items-center gap-2 pl-1 pr-1.5 py-1 rounded-md transition-colors ${
              showProfile
                ? "bg-primary-50 dark:bg-primary-900/25"
                : "hover:bg-gray-100 dark:hover:bg-slate-800"
            }`}
          >
            <div
              className="rounded-full bg-primary-500 flex items-center justify-center shrink-0"
              style={{ width: "26px", height: "26px" }}
            >
              <span className="text-white text-[10.5px] font-semibold">
                {initials}
              </span>
            </div>
            <div className="text-left hidden md:block">
              <p className="text-[12px] font-medium text-gray-800 dark:text-slate-100 leading-none">
                {user?.name || "Admin User"}
              </p>
              <p className="text-[9.5px] font-medium text-gray-400 dark:text-slate-500 mt-1 uppercase tracking-wide">
                {user?.role || "Administrator"}
              </p>
            </div>
            <MdExpandMore
              className={`hidden text-base text-gray-400 transition-transform dark:text-slate-500 sm:block ${
                showProfile ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-[min(14rem,calc(100vw-1.5rem))] rounded-lg border border-gray-200 bg-white shadow-lg z-50 overflow-hidden dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="px-3 py-3 border-b border-gray-100 dark:border-slate-700">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="rounded-full bg-primary-500 flex items-center justify-center shrink-0"
                      style={{ width: "32px", height: "32px" }}
                    >
                      <span className="text-white text-[12px] font-semibold">
                        {initials}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-gray-900 dark:text-white">
                        {user?.name || "Admin User"}
                      </p>
                      <p className="text-[10px] font-medium text-primary-600 dark:text-primary-400 uppercase tracking-wide">
                        {user?.role || "Administrator"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <button
                    onClick={() => {
                      navigate("/profile");
                      setShowProfile(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-[12px] font-medium text-slate-600 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <MdPerson className="text-[15px]" /> My Profile
                  </button>

                  <div className="h-px bg-gray-100 dark:bg-slate-700/50 mx-1.5" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-[12px] font-medium text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                  >
                    <MdLogout className="text-[15px]" /> Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  );
};

export default Navbar;