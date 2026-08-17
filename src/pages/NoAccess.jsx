import React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldOff } from "lucide-react";

export default function NoAccess() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
      <div className="bg-slate-800/60 border border-slate-700 rounded-full p-5 mb-6">
        <ShieldOff className="w-12 h-12 text-[#1ec2bc]" />
      </div>
      <h1 className="text-2xl font-semibold text-white mb-2">
        Access Denied
      </h1>
      <p className="text-slate-400 max-w-md mb-8">
        You don't have permission to view this page. If you believe this is a
        mistake, contact your administrator to request access.
      </p>
      <button
        onClick={() => navigate("/home")}
        className="px-6 py-2.5 rounded-lg bg-[#1ec2bc] text-white font-medium hover:bg-[#1aa9a4] transition-colors"
      >
        Go Back to Home
      </button>
    </div>
  );
}