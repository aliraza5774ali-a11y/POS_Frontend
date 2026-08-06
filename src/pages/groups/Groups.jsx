import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { DndContext, DragOverlay, useSensor, useSensors, PointerSensor, KeyboardSensor } from "@dnd-kit/core";
import { ChevronRight, Plus, Shield, Save, Trash2, X } from "lucide-react";

import {
  fetchGroups,
  createGroup,
  fetchCatalog,
  fetchGroupPermissions,
  saveGroupPermissions,
  toggleDraftPermission,
  setDraftPermissions,
  clearAccessControlError,
} from "../../features/accessControl/accessControlSlice";
import usePermissions from "../../hooks/usePermissions";
import { PermissionTree } from "../security/components/permission/PermissionTree";
import { buildPermissionTree } from './buildPermissionTree';

// --- Helper to build Tree from flat list ---
const buildTree = (flatPermissions, activeKeysSet) => {
  const root = { key: 'root', children: [] };
  const nodeMap = { root };

  flatPermissions.forEach(p => {
    const parts = p.permission_key.split('.');

    let currentKey = '';
    let parentKey = 'root';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      currentKey = i === 0 ? part : `${currentKey}.${part}`;

      if (!nodeMap[currentKey]) {
        const isLeaf = i === parts.length - 1;
        const node = {
          key: currentKey,
          title: part,
          children: [],
          leafCount: 0,
          rawItem: isLeaf ? p : null,
          isAssigned: activeKeysSet.has(p.permission_key),
        };

        nodeMap[parentKey].children.push(node);
        nodeMap[currentKey] = node;
      } else if (i === parts.length - 1) {
        nodeMap[currentKey].rawItem = p;
        nodeMap[currentKey].isAssigned = activeKeysSet.has(p.permission_key);
      }
      parentKey = currentKey;
    }
  });

  const calculateLeafCount = (node) => {
    if (node.children.length === 0) {
      node.leafCount = 1;
      return 1;
    }
    let count = 0;
    node.children.forEach(c => {
      count += calculateLeafCount(c);
    });
    node.leafCount = count;
    return count;
  };

  root.children.forEach(calculateLeafCount);

  const updateCheckedState = (node) => {
    if (node.children?.length > 0) {
      let checkedCount = 0;
      let indeterminateCount = 0;

      node.children.forEach(child => {
        updateCheckedState(child);
        if (child.checked) checkedCount++;
        if (child.indeterminate) indeterminateCount++;
      });

      node.checked = checkedCount === node.children.length && node.children.length > 0;
      node.indeterminate = (!node.checked && checkedCount > 0) || (indeterminateCount > 0);
    } else {
      node.checked = node.isAssigned;
      node.indeterminate = false;
    }
  };

  root.children.forEach(updateCheckedState);

  const sortTree = (node) => {
    node.children.sort((a, b) => a.title.localeCompare(b.title));
    node.children.forEach(sortTree);
  };
  root.children.forEach(sortTree);

  return root.children;
};

const AccessControlGroups = () => {
  const dispatch = useDispatch();
  const { can } = usePermissions();

  // ── Redux-backed state (replaces the old local useState + axios calls) ──
  const {
    groups,
    groupsLoading,
    catalog,
    catalogLoading,
    activeGroupId,
    activeGroupPermissions,
    activeGroupPermissionsLoading,
    saving,
  } = useSelector((s) => s.accessControl);

  const loading = groupsLoading || catalogLoading;

  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: "", description: "" });

  useEffect(() => {
    dispatch(fetchGroups());
    dispatch(fetchCatalog());
  }, [dispatch]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId],
  );

  // Draft permission keys for whichever group is currently open —
  // this now lives in the slice (activeGroupPermissions) instead of local state,
  // so toggleDraftPermission / setDraftPermissions edit it in place with no API call.
  const assignedKeys = useMemo(
    () => new Set((activeGroupPermissions || []).map((p) => p.permission_key)),
    [activeGroupPermissions],
  );

  const selectGroup = (g) => {
    setSelectedGroupId(g.id);
    dispatch(fetchGroupPermissions(g.id));
  };

  const availableTreeData = useMemo(() => {
  const unassigned = (catalog || []).filter((p) => !assignedKeys.has(p.permission_key));
  return buildPermissionTree(unassigned, assignedKeys);
}, [catalog, assignedKeys]);

const assignedTreeData = useMemo(() => {
  const assignedList = (catalog || []).filter((p) => assignedKeys.has(p.permission_key));
  return buildPermissionTree(assignedList, assignedKeys);
}, [catalog, assignedKeys]);

  // Toggling a node now dispatches toggleDraftPermission (a plain reducer,
  // no network call) instead of mutating local Set state directly.
  const handleToggleCheck = (node) => {
    const toggleLeaf = (leafNode, forceAdd) => {
      if (!leafNode.rawItem) return;
      const isAssigned = assignedKeys.has(leafNode.key);
      if (forceAdd && !isAssigned) {
        dispatch(toggleDraftPermission({
          permissionId: leafNode.rawItem.id,
          permission: leafNode.rawItem,
          effect: "ALLOW",
        }));
      } else if (!forceAdd && isAssigned) {
        dispatch(toggleDraftPermission({ permissionId: leafNode.rawItem.id }));
      }
    };

    if (!node.children || node.children.length === 0) {
      // single leaf — just flip it
      if (node.rawItem) {
        dispatch(toggleDraftPermission({
          permissionId: node.rawItem.id,
          permission: node.rawItem,
          effect: "ALLOW",
        }));
      }
      return;
    }

    // folder node — cascade to every leaf underneath
    const willBeChecked = !node.checked;
    const cascade = (n) => {
      if (n.children?.length) n.children.forEach(cascade);
      else toggleLeaf(n, willBeChecked);
    };
    cascade(node);
  };

  const removeAllAssigned = () => {
    if (!confirm("Remove all assigned permissions?")) return;
    dispatch(setDraftPermissions([]));
  };

  const savePermissions = async () => {

    console.log("===== SAVE START =====");

    console.log(selectedGroupId);

    console.log(activeGroupPermissions);

    const permissions = (activeGroupPermissions || []).map((p) => ({
        permission_id: p.permission_id,
        effect: p.effect || "ALLOW",
    }));

    console.log("Permissions Payload", permissions);

    const result = await dispatch(
        saveGroupPermissions({
            groupId: selectedGroupId,
            permissions,
        })
    );

    console.log("Dispatch Result", result);
}

  // Renamed from `createGroup` to avoid shadowing the imported thunk of the same name.
  const handleCreateGroup = async () => {
    if (!newGroup.name.trim()) {
      toast.error("Group Name is required");
      return;
    }

    const result = await dispatch(createGroup(newGroup));
    if (!result.error) {
      toast.success("Group created successfully");
      setCreateOpen(false);
      setNewGroup({ name: "", description: "" });
      // no need to refetch — createGroup.fulfilled already unshifts the
      // new group into state.groups
    } else {
      toast.error(result.payload || "Failed to create group");
    }
  };

  const closeCreateModal = () => {
    setCreateOpen(false);
    dispatch(clearAccessControlError());
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const [activeItem, setActiveItem] = useState(null);

  const onDragStart = (event) => {
    setActiveItem(event.active.data.current?.node);
  };

  const onDragEnd = (event) => {
    setActiveItem(null);
    const { active, over } = event;
    if (!over) return;

    const sourcePanel = active.data.current?.isAssignedPanel ? "assigned" : "available";
    const targetPanel = over.id;
    const node = active.data.current?.node;

    if (!node) return;

    if (sourcePanel === "available" && targetPanel === "assigned") {
      handleToggleCheck({ ...node, checked: false });
    } else if (sourcePanel === "assigned" && targetPanel === "available") {
      handleToggleCheck({ ...node, checked: true });
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start h-[calc(100vh-16rem)]">

        {/* Left Drawer - Groups List */}
        <div className="xl:col-span-3 bg-white rounded-lg border border-gray-200 h-full flex flex-col min-h-0 overflow-hidden dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0 dark:border-slate-800">
            <span className="text-[12.5px] font-semibold text-gray-800 dark:text-slate-100">Groups</span>
            {can("ACCESS.GROUPS.CREATE") && (
              <button
                onClick={() => setCreateOpen(true)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Plus size={16} />
              </button>
            )}
          </div>
          <div className="flex-1 min-h-0 overflow-auto p-1.5">
            {loading && groups.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-[12px] dark:text-slate-500">Loading…</div>
            )}
            {!loading && groups.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-[12px] dark:text-slate-500">No groups found</div>
            )}
            <div className="space-y-0.5">
              {groups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => selectGroup(g)}
                  className={`w-full text-left px-2.5 py-2 rounded-md transition-colors flex items-center justify-between group
                    ${selectedGroupId === g.id
                      ? "bg-primary-50 text-primary-700 font-medium dark:bg-primary-500/15 dark:text-primary-300"
                      : "hover:bg-gray-50 text-gray-700 dark:text-slate-300 dark:hover:bg-slate-800/50"}
                  `}
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] truncate">{g.name}</div>
                    {g.code && <div className="text-[10px] font-mono text-gray-400 mt-0.5 dark:text-slate-500">{g.code}</div>}
                  </div>
                  {selectedGroupId === g.id && <ChevronRight size={14} className="text-primary-500 shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Area - Permissions Assignment Split Panels */}
        <div className="xl:col-span-9 bg-white rounded-lg border border-gray-200 h-full flex flex-col min-h-0 overflow-hidden dark:bg-slate-900 dark:border-slate-800">
          {!selectedGroup ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-slate-600">
              <Shield size={40} className="mb-3 opacity-30" />
              <p className="text-[12.5px]">Select a group from the left to manage permissions</p>
            </div>
          ) : (
            <>
              {/* Sticky Header */}
              <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-white z-20 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h3 className="text-[13px] font-semibold text-gray-900 flex items-center gap-2 dark:text-white">
                    <Shield size={15} className="text-primary-500" />
                    {selectedGroup.name}
                    <span className="text-[10.5px] font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                      {activeGroupPermissionsLoading ? "…" : `${assignedKeys.size} permissions assigned`}
                    </span>
                  </h3>
                </div>
                <button
                  onClick={savePermissions}
                  disabled={saving || activeGroupPermissionsLoading}
                  className="flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-60"
                >
                  <Save size={14} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>

              {/* DND Context — flex-1 + min-h-0 lets this region fill remaining height and scroll internally */}
              <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 dark:divide-slate-800">

                  {/* Left Panel: Available Permissions */}
                  <div className="flex flex-col min-h-0 bg-gray-50/40 dark:bg-slate-800/20">
                    <PermissionTree
                      id="available"
                      title="AVAILABLE PERMISSIONS"
                      subtitle="Search and drag to assign"
                      nodes={availableTreeData}
                      isAssignedPanel={false}
                      onCheck={(node) => handleToggleCheck(node)}
                    />
                  </div>

                  {/* Right Panel: Assigned Permissions */}
                  <div className="flex flex-col min-h-0 bg-white relative dark:bg-slate-900">
                    <PermissionTree
                      id="assigned"
                      title="ASSIGNED TO THIS GROUP"
                      subtitle="Checked items are assigned"
                      nodes={assignedTreeData}
                      isAssignedPanel={true}
                      onCheck={(node) => handleToggleCheck(node)}
                      headerAction={
                        assignedKeys.size > 0 && (
                          <button
                            onClick={removeAllAssigned}
                            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[10.5px] font-medium text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors dark:hover:bg-rose-500/10"
                          >
                            <Trash2 size={12} /> Clear All
                          </button>
                        )
                      }
                    />
                  </div>

                  {/* Drag Overlay */}
                  <DragOverlay dropAnimation={null}>
                    {activeItem ? (
                      <div className="bg-white border-2 border-primary-500 shadow-lg rounded-md p-2 flex items-center gap-2 opacity-90 scale-105 dark:bg-slate-800">
                        <span className="text-[12.5px] font-semibold text-gray-800 dark:text-slate-100">{activeItem.title}</span>
                        {activeItem.children?.length > 0 && (
                          <span className="text-[11px] text-primary-600 font-medium dark:text-primary-400">({activeItem.leafCount} items)</span>
                        )}
                      </div>
                    ) : null}
                  </DragOverlay>

                </div>
              </DndContext>
            </>
          )}
        </div>
      </div>

      {/* ── Create Group modal — plain markup, no shadcn Dialog ── */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold text-gray-900 dark:text-white">Create New Group</h2>
                <p className="mt-0.5 text-[11.5px] text-gray-500 dark:text-slate-400">Add a new role group to the system.</p>
              </div>
              <button
                onClick={closeCreateModal}
                className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors dark:text-slate-500 dark:hover:bg-slate-800"
              >
                <X size={15} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-gray-700 dark:text-slate-300">Group Name</span>
                <input
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                  placeholder="e.g. Billing Clerk"
                  className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-[12.5px] text-gray-900 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  autoFocus
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-gray-700 dark:text-slate-300">Description</span>
                <input
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                  placeholder="Optional description"
                  className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-[12.5px] text-gray-900 outline-none transition-colors focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={closeCreateModal}
                className="rounded-md px-3.5 py-2 text-[12px] font-medium text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateGroup}
                disabled={saving}
                className="rounded-md bg-primary-500 px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-60"
              >
                {saving ? "Creating..." : "Create Group"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessControlGroups;