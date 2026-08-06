import { labelBase } from "./tokens";

export default function Field({ label, required, className = "", children }) {
  return (
    <div className={className}>
      {label && (
        <label className={labelBase}>
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
    </div>
  );
}
