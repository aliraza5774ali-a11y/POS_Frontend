import { AnimatePresence, motion } from "framer-motion";
import { MdCheckCircle, MdError } from "react-icons/md";

export default function StatusAlert({ message, type = "error" }) {
  if (!message) return null;

  const isError = type === "error";
  const Icon = isError ? MdError : MdCheckCircle;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${
          isError
            ? "border-rose-200 bg-rose-50 text-rose-600"
            : "border-emerald-200 bg-emerald-50 text-emerald-600"
        }`}
      >
        <Icon className="text-[16px] shrink-0" />
        {message}
      </motion.div>
    </AnimatePresence>
  );
}