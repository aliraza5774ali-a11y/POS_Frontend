import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { ChevronRight, Check, Minus, Folder, FileText } from 'lucide-react';

export const TreeNode = ({
    node,
    isExpanded,
    onToggleExpand,
    onToggleCheck,
    isAssignedPanel,
    isDraggable = true
}) => {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: isAssignedPanel ? `assigned_${node.key}` : `available_${node.key}`,
        data: { node, isAssignedPanel },
        disabled: !isDraggable
    });

    const hasChildren = node.children && node.children.length > 0;
    const { depth = 0, isLastChild = true, lineageLast = [] } = node;

    const renderCheckbox = () => {
        if (!onToggleCheck) return null;

        let icon = null;
        let bgClass = "bg-white border-gray-300 dark:bg-slate-900 dark:border-slate-600";

        if (node.checked) {
            icon = <Check size={10} strokeWidth={4} className="text-white" />;
            bgClass = "bg-primary-500 border-primary-500";
        } else if (node.indeterminate) {
            icon = <Minus size={10} strokeWidth={4} className="text-white" />;
            bgClass = "bg-primary-500 border-primary-500";
        }

        return (
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    onToggleCheck(node);
                }}
                className={`w-[14px] h-[14px] rounded-[3px] border flex items-center justify-center transition-colors shrink-0 ${bgClass}`}
            >
                {icon}
            </button>
        );
    };

    const indentWidth = 24;

    return (
        <div className="flex flex-col w-full h-full relative">
            <div
                ref={setNodeRef}
                {...listeners}
                {...attributes}
                className={`
                    group flex items-center hover:bg-gray-100/60 dark:hover:bg-slate-800/50 transition-colors w-full cursor-grab active:cursor-grabbing h-8
                    ${isDragging ? 'opacity-30' : 'opacity-100'}
                `}
            >
                {/* Visual Connectors Area */}
                <div className="flex items-center h-full shrink-0" style={{ paddingLeft: '8px' }}>
                    {lineageLast.map((isLast, i) => (
                        <div key={i} className="h-full relative shrink-0" style={{ width: `${indentWidth}px` }}>
                            {!isLast && (
                                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-gray-200 dark:bg-slate-800" />
                            )}
                        </div>
                    ))}

                    <div className="h-full relative flex items-center justify-center shrink-0" style={{ width: `${indentWidth}px` }}>
                        {depth > 0 && (
                            <>
                                {/* Vertical elbow line */}
                                <div className={`absolute top-0 left-1/2 w-px bg-gray-200 dark:bg-slate-800 ${isLastChild ? 'h-1/2' : 'h-full'}`} />
                                {/* Horizontal elbow line */}
                                <div className="absolute top-1/2 left-1/2 right-0 h-px bg-gray-200 dark:bg-slate-800" />
                            </>
                        )}

                        {hasChildren && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleExpand(node.key);
                                }}
                                className="relative z-10 w-4 h-4 rounded-sm bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 text-gray-500 transition-colors dark:bg-slate-900 dark:border-slate-700 dark:hover:bg-slate-800 dark:text-slate-400"
                            >
                                <ChevronRight
                                    size={10}
                                    className={`transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                                />
                            </button>
                        )}
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-4 pl-1 select-none">
                    {renderCheckbox()}

                    {/* Node Icon */}
                    {hasChildren ? (
                        <Folder size={14} className="text-primary-500 shrink-0" fill="currentColor" fillOpacity={0.2} />
                    ) : (
                        <FileText size={14} className="text-gray-400 shrink-0 dark:text-slate-500" />
                    )}

                    <span className="text-[12.5px] font-medium text-gray-700 truncate ml-0.5 dark:text-slate-200" style={{ letterSpacing: '-0.01em' }}>
                        {node.title}
                    </span>

                    {/* Count Badge for Parents */}
                    {hasChildren && (
                        <span className="text-[9px] text-gray-500 font-semibold shrink-0 bg-gray-100 px-1.5 py-0.5 rounded-md ml-1 border border-gray-200/60 leading-none dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                            {node.leafCount}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};