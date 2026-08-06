import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { SlidersHorizontal, Save } from "lucide-react";
import {
  fetchSettings,
  updateSettings,
} from "../../../features/accessControl/accessControlSlice.js";

const SETTINGS_META = [
  { key: "enforce_2fa", label: "Enforce Two-Factor Authentication", description: "Require all users to set up 2FA on login." },
  { key: "lock_after_failed_attempts", label: "Lock Account After Failed Logins", description: "Auto-lock accounts after 5 failed login attempts." },
  { key: "session_ip_binding", label: "Bind Sessions to IP", description: "Invalidate a session if the request IP changes." },
  { key: "log_permission_changes", label: "Audit Log Permission Changes", description: "Record every group/permission change to the audit trail." },
];

const AccessControlPanel = () => {
  const dispatch = useDispatch();
  const { settings, loading, saving } = useSelector((state) => state.accessControl);

  const [draft, setDraft] = useState({});

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  useEffect(() => {
    if (settings) setDraft(settings);
  }, [settings]);

  const toggle = (key) => {
    setDraft((s) => ({ ...s, [key]: !s[key] }));
  };

  const saveSettings = async () => {
    const result = await dispatch(updateSettings(draft));
    if (!result.error) {
      toast.success("Settings updated");
    } else {
      toast.error(result.error.message || "Failed to update settings");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border-l-4 sm:border-l-8 border-blue-600 overflow-hidden">
        {/* Header */}
        <div className="py-4 px-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2 text-slate-800">
            <SlidersHorizontal size={18} className="text-blue-600" />
            Control Panel
          </h2>
          <button
            onClick={saveSettings}
            disabled={saving || loading}
            className="inline-flex items-center px-4 h-9 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : <><Save size={16} className="mr-2" /> Save Changes</>}
          </button>
        </div>

        {/* Settings list */}
        <div className="p-4 sm:p-6">
          {loading ? (
            <div className="text-center py-10 text-slate-400 text-sm">Loading settings...</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {SETTINGS_META.map((s) => (
                <div key={s.key} className="flex items-center justify-between py-4 gap-4">
                  <div>
                    <label htmlFor={s.key} className="text-sm font-medium text-slate-800">
                      {s.label}
                    </label>
                    <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>
                  </div>
                  <button
                    id={s.key}
                    role="switch"
                    aria-checked={!!draft[s.key]}
                    onClick={() => toggle(s.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      draft[s.key] ? "bg-blue-600" : "bg-slate-200"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        draft[s.key] ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccessControlPanel;