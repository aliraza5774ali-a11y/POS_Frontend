import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { loginUser, clearError } from "../../features/auth/authSlice";
import { MdVisibility, MdVisibilityOff, MdStorefront, MdArrowForward } from "react-icons/md";
import loginVideo from "../../assets/videos/POSLOGIN.mp4";

export default function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  // Send the user back where they were headed (RequireAuth stashes this in
  // location.state.from), or to the dashboard by default.
  useEffect(() => {
    if (isAuthenticated) {
      const redirectTo = location.state?.from?.pathname || "/";
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (identifier && password) {
      dispatch(loginUser({ identifier, password }));
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-black">
      {/* ── Left: form, black panel ── */}
      <div className="flex w-full flex-col justify-center px-8 py-12 sm:px-14 lg:w-[25%] lg:min-w-[380px] lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          {/* Mark */}
          <div className="mb-10 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-500">
              <MdStorefront className="text-[16px] text-white" />
            </div>
            <span className="text-[13px] font-semibold tracking-tight text-white">
              POS System
            </span>
          </div>

          <h1 className="text-[26px] font-semibold tracking-tight text-white">
            Welcome back
          </h1>
          <p className="mt-1.5 text-[13px] text-zinc-400">
            Sign in with your email or username to continue.
          </p>

          {error && (
            <div className="mt-6 rounded-md bg-red-500/10 px-3 py-2.5 text-[12.5px] font-medium text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {/* Identifier */}
            <div>
              <label
                htmlFor="identifier"
                className="mb-1.5 block text-[12px] font-medium text-zinc-300"
              >
                Email or username
              </label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                placeholder="name@company.com"
                className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-[13.5px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15"
              />
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-[12px] font-medium text-zinc-300"
                >
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2.5 pr-10 text-[13.5px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-zinc-300"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <MdVisibilityOff className="text-[17px]" />
                  ) : (
                    <MdVisibility className="text-[17px]" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !identifier || !password}
              className="group flex w-full items-center justify-center gap-1.5 rounded-md bg-primary-500 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <MdArrowForward className="text-[15px] transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-[12.5px] text-zinc-500">
            Don't have an account?{" "}
            <span className="font-medium text-zinc-300">
              Contact your system administrator for access.
            </span>
          </p>
        </div>
      </div>

      {/* ── Right: video, dimmed to match the black form panel ── */}
      <div className="relative hidden lg:block lg:w-[75%]">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={loginVideo}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          controls={false}
        />
        {/* Uniform dim layer so the footage sits at the same tonal depth as the black panel */}
        <div className="pointer-events-none absolute inset-0 bg-black/45" />
        {/* Extra fade at the seam and bottom for text legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        <div className="pointer-events-none absolute bottom-8 left-8 text-white/90">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
            Point of Sale
          </p>
          <p className="mt-1 text-[15px] font-medium text-white/90">
            Inventory, sales, and accounts — in one place.
          </p>
        </div>
      </div>
    </div>
  );
}