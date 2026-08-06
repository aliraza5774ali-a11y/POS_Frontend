import React from "react";

export default function GroupList({ groups, selectedGroupId, onSelect }) {
  return (
    <div className="bg-white rounded-xl shadow-lg border-l-4 sm:border-l-8 border-blue-600 overflow-hidden">
      <div className="py-4 px-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-800">Groups</h2>
      </div>
      <div className="p-2">
        {groups.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-sm">No groups</div>
        ) : (
          <ul className="space-y-1">
            {groups.map((g) => {
              const isSelected = g.id === selectedGroupId;
              return (
                <li key={g.id}>
                  <button
                    onClick={() => onSelect(g)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {g.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}