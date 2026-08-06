import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PageShell, StatusAlert } from "../components/layout/PageShell.jsx";
import {
  changePassword,
  clearError,
  fetchCurrentUser,
  updateProfile,
} from "../features/auth/authSlice";
import {
  MdPerson,
  MdLock,
  MdEdit,
  MdSave,
  MdClose,
  MdEmail,
  MdBadge,
  MdCalendarToday,
  MdShield,
} from "react-icons/md";

function SectionCard({ title, icon: Icon, children, subtitle }) {
  return (
    <div className="rounded-[28px] border border-white/60 dark:border-white/10 bg-white/75 dark:bg-slate-950/55 backdrop-blur-xl shadow-[0_20px_80px_-25px_rgba(15,23,42,0.28)] overflow-hidden transition-all duration-300">
      <div className="px-6 py-5 border-b border-slate-200/70 dark:border-white/10 bg-gradient-to-r from-teal-500/10 via-emerald-500/5 to-cyan-500/10">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-500/20 flex items-center justify-center">
            <Icon className="text-[20px]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function InputField({
  label,
  type = "text",
  value,
  onChange,
  disabled,
  placeholder,
  required,
}) {
  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full h-12 rounded-2xl border px-4 text-[14px] outline-none transition-all duration-200 ${
          disabled
            ? "bg-slate-50/80 dark:bg-slate-900/70 border-slate-200/70 dark:border-white/10 text-slate-400 cursor-not-allowed"
            : "bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10 focus:-translate-y-0.5"
        }`}
      />
    </div>
  );
}

export default function Profile() {
  const dispatch = useDispatch();
  const { user, role, error, changePasswordStatus, updateProfileStatus } = useSelector(
    (state) => state.auth
  );

  const [editingInfo, setEditingInfo] = useState(false);
  const [editingPass, setEditingPass] = useState(false);
  const [infoSuccess, setInfoSuccess] = useState("");
  const [passSuccess, setPassSuccess] = useState("");
  const [infoError, setInfoError] = useState("");
  const [passError, setPassError] = useState("");
  const [profileData, setProfileData] = useState(user);

  const [infoForm, setInfoForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });

  const [passForm, setPassForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (!user) dispatch(fetchCurrentUser());
  }, [dispatch, user]);

  useEffect(() => {
    setProfileData(user);
    setInfoForm({
      name: user?.name || "",
      email: user?.email || "",
    });
  }, [user]);

  useEffect(() => {
    return () => dispatch(clearError());
  }, [dispatch]);

  const initials = useMemo(() => {
    const name = profileData?.name || user?.name || "U";
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, [profileData, user]);

  async function handleInfoSubmit(e) {
    e.preventDefault();
    if (!infoForm.name.trim() || !infoForm.email.trim()) {
      setInfoError("Name and Email are required.");
      return;
    }

    setInfoError("");
    try {
      await dispatch(
        updateProfile({
          name: infoForm.name.trim(),
          email: infoForm.email.trim(),
        })
      ).unwrap();

      setInfoSuccess("Profile updated successfully.");
      setEditingInfo(false);
    } catch (err) {
      setInfoError(err || "Could not update profile.");
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();

    if (
      !passForm.currentPassword ||
      !passForm.newPassword ||
      !passForm.confirmPassword
    ) {
      setPassError("All password fields are required.");
      return;
    }

    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassError("New passwords do not match.");
      return;
    }

    if (passForm.newPassword.length < 6) {
      setPassError("New password must be at least 6 characters.");
      return;
    }

    setPassError("");
    try {
      await dispatch(
        changePassword({
          currentPassword: passForm.currentPassword,
          newPassword: passForm.newPassword,
        })
      ).unwrap();

      setPassSuccess("Password changed successfully.");
      setEditingPass(false);
      setPassForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setPassError(err || "Could not change password.");
    }
  }

  function cancelInfo() {
    setEditingInfo(false);
    setInfoError("");
    setInfoSuccess("");
    setInfoForm({
      name: profileData?.name || user?.name || "",
      email: profileData?.email || user?.email || "",
    });
  }

  function cancelPass() {
    setEditingPass(false);
    setPassError("");
    setPassSuccess("");
    setPassForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  }

  return (
    <PageShell
      title="My Profile"
      description="Manage your account information and security"
      accent="from-teal-600 via-emerald-600 to-cyan-700"
    >
      <div className="min-h-[calc(100vh-120px)] bg-[radial-gradient(circle_at_top_left,_rgba(20,184,166,0.12),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.10),_transparent_28%),linear-gradient(to_bottom,_rgba(248,250,252,0.7),_rgba(241,245,249,0.95))] dark:bg-[radial-gradient(circle_at_top_left,_rgba(45,212,191,0.12),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(34,197,94,0.10),_transparent_28%),linear-gradient(to_bottom,_rgba(2,6,23,0.9),_rgba(15,23,42,1))]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="rounded-[32px] border border-white/60 dark:border-white/10 bg-white/70 dark:bg-slate-950/55 backdrop-blur-xl shadow-[0_24px_100px_-30px_rgba(15,23,42,0.3)] overflow-hidden">
            <div className="h-32 sm:h-40 bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-500 relative" />
            <div className="px-6 sm:px-8 pb-6 relative">
              <div className="flex flex-col sm:flex-row sm:items-end gap-5 -mt-10 sm:-mt-12">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-gradient-to-br from-teal-500 to-emerald-500 p-[3px] shadow-[0_24px_50px_-15px_rgba(20,184,166,0.45)]">
                  <div className="w-full h-full rounded-[25px] bg-slate-950/90 flex items-center justify-center border border-white/10">
                    <span className="text-white text-3xl font-bold tracking-tight">
                      {initials}
                    </span>
                  </div>
                </div>

                <div className="pb-1 flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                        {profileData?.name || user?.name || "User"}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 capitalize">
                        {role || profileData?.role || "User"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { icon: MdEmail, label: profileData?.email || user?.email || "—" },
                        { icon: MdBadge, label: role || "User" },
                        { icon: MdCalendarToday, label: "Joined Jul 2026" },
                      ].map((pill, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 rounded-full border border-white/70 dark:border-white/10 bg-white/70 dark:bg-white/5 px-4 py-2 shadow-sm backdrop-blur-md"
                        >
                          <pill.icon className="text-teal-500 text-[15px]" />
                          <span className="text-[12px] font-medium text-slate-600 dark:text-slate-300">
                            {pill.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <SectionCard
            title="Personal Information"
            icon={MdPerson}
            subtitle="Update your name and email address"
          >
            <StatusAlert type="error" message={infoError || error} />
            <StatusAlert type="success" message={infoSuccess} />

            <form onSubmit={handleInfoSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Full Name"
                  required
                  value={infoForm.name}
                  onChange={(e) =>
                    setInfoForm((p) => ({ ...p, name: e.target.value }))
                  }
                  disabled={!editingInfo}
                  placeholder="Your full name"
                />
                <InputField
                  label="Email Address"
                  type="email"
                  required
                  value={infoForm.email}
                  onChange={(e) =>
                    setInfoForm((p) => ({ ...p, email: e.target.value }))
                  }
                  disabled={!editingInfo}
                  placeholder="your@email.com"
                />
              </div>

              <div className="flex justify-end gap-3 pt-1">
                {editingInfo ? (
                  <>
                    <button
                      type="button"
                      onClick={cancelInfo}
                      className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-sm font-medium text-slate-600 dark:text-slate-300"
                    >
                      <MdClose className="text-base" /> Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updateProfileStatus === "loading"}
                      className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 text-sm font-semibold text-white shadow-lg shadow-teal-500/20 disabled:opacity-60"
                    >
                      <MdSave className="text-base" />
                      {updateProfileStatus === "loading" ? "Saving..." : "Save Changes"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingInfo(true)}
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-teal-200 dark:border-teal-500/20 bg-teal-50/80 dark:bg-teal-500/10 text-sm font-semibold text-teal-700 dark:text-teal-300"
                  >
                    <MdEdit className="text-base" /> Edit Profile
                  </button>
                )}
              </div>
            </form>
          </SectionCard>

          <SectionCard
            title="Change Password"
            icon={MdLock}
            subtitle="Use a strong password to keep your account secure"
          >
            <StatusAlert type="error" message={passError} />
            <StatusAlert type="success" message={passSuccess} />

            {!editingPass ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    {[...Array(8)].map((_, i) => (
                      <div
                        key={i}
                        className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600"
                      />
                    ))}
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    Update your password regularly
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPass(true)}
                  className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50/80 dark:bg-rose-500/10 text-sm font-semibold text-rose-700 dark:text-rose-300"
                >
                  <MdShield className="text-base" /> Change Password
                </button>
              </div>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="space-y-5">
                <InputField
                  label="Current Password"
                  type="password"
                  required
                  value={passForm.currentPassword}
                  onChange={(e) =>
                    setPassForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  placeholder="Enter current password"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    label="New Password"
                    type="password"
                    required
                    value={passForm.newPassword}
                    onChange={(e) =>
                      setPassForm((p) => ({ ...p, newPassword: e.target.value }))
                    }
                    placeholder="Min. 6 characters"
                  />
                  <InputField
                    label="Confirm New Password"
                    type="password"
                    required
                    value={passForm.confirmPassword}
                    onChange={(e) =>
                      setPassForm((p) => ({
                        ...p,
                        confirmPassword: e.target.value,
                      }))
                    }
                    placeholder="Repeat new password"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={cancelPass}
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-sm font-medium text-slate-600 dark:text-slate-300"
                  >
                    <MdClose className="text-base" /> Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={changePasswordStatus === "loading"}
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 text-sm font-semibold text-white shadow-lg shadow-rose-500/20 disabled:opacity-60"
                  >
                    <MdShield className="text-base" />
                    {changePasswordStatus === "loading"
                      ? "Updating..."
                      : "Update Password"}
                  </button>
                </div>
              </form>
            )}
          </SectionCard>
        </div>
      </div>
    </PageShell>
  );
}