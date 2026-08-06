import React from "react";
import { PRIMARY } from "./tokens";

const VARIANTS = {
  primary:
    "bg-[#1ec2bc] hover:bg-[#18a29d] text-white shadow-xs focus:ring-2 focus:ring-[#1ec2bc]/30",
  secondary:
    "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/60 dark:hover:border-slate-600 focus:ring-2 focus:ring-slate-400/20",
  danger:
    "border border-rose-300 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-400 dark:border-rose-800/80 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/40 focus:ring-2 focus:ring-rose-500/20",
};

const Button = React.forwardRef(
  ({ variant = "primary", className = "", children, disabled, type = "button", ...props }, ref) => {
    const variantClasses = VARIANTS[variant] || VARIANTS.primary;
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={`h-9 inline-flex items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export default Button;
