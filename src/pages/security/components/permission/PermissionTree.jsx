import React, { useMemo, useState, useEffect } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useDroppable } from '@dnd-kit/core';
import { TreeNode } from './TreeNode';
import { Search, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';

export const PermissionTree = ({
    nodes,
    id, // droppable id usually "available" or "assigned"
    title,
    subtitle,
    onCheck,
    isAssignedPanel = false,
    headerAction
}) => {
    const { setNodeRef, isOver } = useDroppable({ id });
    const [expandedKeys, setExpandedKeys] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [initialized, setInitialized] = useState(false);

    // Collect all parent keys from the tree
    const allParentKeys = useMemo(() => {
        const keys = new Set();
        const traverse = (n) => {
            if (n.children?.length) {
                keys.add(n.key);
                n.children.forEach(traverse);
            }
        };
        nodes?.forEach(traverse);
        return keys;
    }, [nodes]);

    const isAllCollapsed = expandedKeys.size === 0;

    const collapseAll = () => setExpandedKeys(new Set());
    const expandAll = () => setExpandedKeys(new Set(allParentKeys));

    // Initial expand
    useEffect(() => {
        if (initialized || !nodes || nodes.length === 0) return;
        setExpandedKeys(new Set(allParentKeys));
        setInitialized(true);
    }, [nodes, initialized, allParentKeys]);

    // Flatten tree to a 1D array for virtualization
    const flattenedNodes = useMemo(() => {
        const result = [];
        const query = searchQuery.toLowerCase();

        const flatten = (nodeList, depth = 0, parentMatched = false, lineageLast = []) => {
            for (let i = 0; i < nodeList.length; i++) {
                const node = nodeList[i];
                const isLastChild = i === nodeList.length - 1;
                const nodeMatched = node.key.toLowerCase().includes(query) || (node.title && node.title.toLowerCase().includes(query));
                const isMatch = nodeMatched || parentMatched;

                // If we are searching, check if any child matches to keep parent
                let hasMatchedChild = false;
                if (query && node.children) {
                    const checkChildren = (children) => {
                        return children.some(c =>
                            c.key.toLowerCase().includes(query) ||
                            (c.title && c.title.toLowerCase().includes(query)) ||
                            (c.children && checkChildren(c.children))
                        );
                    };
                    hasMatchedChild = checkChildren(node.children);
                }

                if (!query || isMatch || hasMatchedChild) {
                    result.push({ ...node, depth, isLastChild, lineageLast });

                    if (node.children?.length && (expandedKeys.has(node.key) || query)) {
                        flatten(node.children, depth + 1, isMatch, [...lineageLast, isLastChild]);
                    }
                }
            }
        };

        if (nodes) flatten(nodes);
        return result;
    }, [nodes, expandedKeys, searchQuery]);

    const toggleExpand = (key) => {
        setExpandedKeys(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    // Virtualizer setup
    const parentRef = React.useRef(null);
    const rowVirtualizer = useVirtualizer({
        count: flattenedNodes.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 32, // estimated row height
        overscan: 10,
    });

    return (
        // min-h-0 is critical — without it a flex child ignores overflow and expands unboundedly
        <div className="flex flex-col h-full min-h-0 bg-white dark:bg-slate-900">
            {/* Header — shrink-0 keeps it from being squeezed by the growing scroll area */}
            <div className="shrink-0 p-3 border-b border-gray-100 bg-white z-10 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex flex-col">
                        <span className="text-[12.5px] font-semibold text-gray-800 dark:text-slate-100">{title}</span>
                        {subtitle && <span className="text-[11px] text-gray-500 dark:text-slate-400">{subtitle}</span>}
                    </div>
                    <div className="flex items-center gap-1">
                        {/* Collapse / Expand All toggle */}
                        {allParentKeys.size > 0 && !searchQuery && (
                            <button
                                type="button"
                                onClick={isAllCollapsed ? expandAll : collapseAll}
                                title={isAllCollapsed ? 'Expand all' : 'Collapse all'}
                                className="flex h-7 items-center gap-1 rounded-md px-2 text-[10.5px] font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                                {isAllCollapsed
                                    ? <ChevronsUpDown size={12} />
                                    : <ChevronsDownUp size={12} />
                                }
                                {isAllCollapsed ? 'Expand' : 'Collapse'}
                            </button>
                        )}
                        {headerAction}
                    </div>
                </div>
                <div className="relative">
                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search permissions..."
                        className="h-8 w-full rounded-md border border-gray-200 bg-gray-50 pl-8 pr-3 text-[12px] text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-primary-500 focus:bg-white focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:border-primary-500"
                    />
                </div>
            </div>

            {/* Virtualized List Container */}
            <div
                ref={(el) => {
                    setNodeRef(el);
                    parentRef.current = el;
                }}
                className={`flex-1 min-h-0 overflow-y-auto relative transition-colors custom-scrollbar ${isOver ? 'bg-primary-50/40 ring-2 ring-inset ring-primary-400 dark:bg-primary-500/10' : ''
                    }`}
            >
                <div
                    style={{
                        height: `${rowVirtualizer.getTotalSize()}px`,
                        width: '100%',
                        position: 'relative',
                    }}
                >
                    {rowVirtualizer.getVirtualItems().map((virtualItem) => {
                        const node = flattenedNodes[virtualItem.index];
                        if (!node) return null;
                        return (
                            <div
                                key={`${id}-${node.key}`}
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: `${virtualItem.size}px`,
                                    transform: `translateY(${virtualItem.start}px)`,
                                }}
                            >
                                <TreeNode
                                    node={node}
                                    isExpanded={expandedKeys.has(node.key) || searchQuery.length > 0}
                                    onToggleExpand={toggleExpand}
                                    onToggleCheck={onCheck}
                                    isAssignedPanel={isAssignedPanel}
                                />
                            </div>
                        );
                    })}
                </div>

                {flattenedNodes.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 p-6 text-center dark:text-slate-500">
                        <span className="text-[12.5px]">No permissions found.</span>
                    </div>
                )}
            </div>
        </div>
    );
};