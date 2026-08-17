/**
 * buildPermissionTree.js
 *
 * Frontend utility — takes the FLAT permission catalog already fetched from
 * the backend (state.accessControl.catalog, same shape as basePermissions.js
 * rows: { id, permission_key, module, description }) and nests it into the
 * SIDEBAR_CATALOG-shaped tree, with checked/indeterminate state computed
 * against whichever keys are currently assigned.
 *
 * Drop-in replacement for the local `buildTree()` helper in
 * AccessControlGroups.jsx — same call signature, same node shape
 * (key, title, children, checked, indeterminate, leafCount, rawItem),
 * so <PermissionTree /> needs no changes. The difference from the old
 * buildTree is that grouping follows the real Stock/Setup/Security
 * architecture instead of naively splitting permission_key on ".".
 *
 * Usage (inside AccessControlGroups.jsx):
 *   import { buildPermissionTree } from './buildPermissionTree';
 *   const availableTreeData = buildPermissionTree(unassignedCatalog, assignedKeys);
 *   const assignedTreeData  = buildPermissionTree(assignedCatalog, assignedKeys);
 */

// Parent menu -> ordered list of its direct child modules. Mirrors SIDEBAR_CATALOG.
const PARENT_CHILD_MAP = {
  STOCK: [
    'OPENING_STOCK',
    'REORDER_STOCK',
    'GOODS_RECEIPT',
    'STOCK_TRANSFER',
    'SALES_RETURN',
    'PURCHASE_RETURN',
  ],
  FINANCE: ['SUPPLIER_ACCOUNT', 'CUSTOMER_ACCOUNT'],
  ACCOUNTS: ['DAY_BOOK', 'EXPENSE_HEAD', 'EXPENSE_VOUCHER', 'EXPENSE_REPORT'],
  CUSTOMERS: ['CUSTOMER_REGISTRATION'],
  SECURITY: ['GROUPS', 'USER_GROUPS', 'PERMISSIONS', 'CONTROL_PANEL', 'IP_TRACKING'],
};

const SETUP_DIRECT_CHILDREN = ['SUPPLIERS', 'MANUFACTURERS'];
const SETUP_ITEM_GROUP_CHILDREN = [
  'ITEM_CATEGORY',
  'ITEM_SUBCATEGORY',
  'ITEM_TYPE',
  'ITEM_UNIT',
  'EXPIRY_TAGS',
  'SHELVE_LOCATION',
];

const STANDALONE_ORDER = ['DASHBOARD', 'ITEMS', 'SALES', 'PURCHASES', 'BOOKINGS'];

const PARENT_MODULES = new Set([...Object.keys(PARENT_CHILD_MAP), 'SETUP']);
const CHILD_MODULES_IN_MAP = new Set([
  ...Object.values(PARENT_CHILD_MAP).flat(),
  ...SETUP_DIRECT_CHILDREN,
  ...SETUP_ITEM_GROUP_CHILDREN,
]);

function titleCase(str) {
  return String(str || '')
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// Group the flat, already-filtered permission list by `module`.
function groupByModule(flatPermissions) {
  const map = new Map();
  for (const p of flatPermissions || []) {
    if (!map.has(p.module)) map.set(p.module, []);
    map.get(p.module).push(p);
  }
  return map;
}

function buildActionLeaf(p, assignedKeysSet) {
  const action = String(p.permission_key).split('.').pop();
  return {
    key: p.permission_key,
    title: action,
    children: [],
    leafCount: 1,
    rawItem: p,
    checked: assignedKeysSet.has(p.permission_key),
    indeterminate: false,
  };
}

function buildModuleNode(moduleName, moduleMap, assignedKeysSet) {
  const rows = (moduleMap.get(moduleName) || []).sort((a, b) =>
    a.permission_key.localeCompare(b.permission_key)
  );
  const children = rows.map((p) => buildActionLeaf(p, assignedKeysSet));
  const checkedCount = children.filter((c) => c.checked).length;

  return {
    key: moduleName,
    title: titleCase(moduleName),
    children,
    leafCount: children.length,
    rawItem: null,
    checked: children.length > 0 && checkedCount === children.length,
    indeterminate: checkedCount > 0 && checkedCount < children.length,
  };
}

function rollUpFolder(key, title, children) {
  const leafCount = children.reduce((sum, c) => sum + c.leafCount, 0);
  const allChecked = children.length > 0 && children.every((c) => c.checked);
  const anyChecked = children.some((c) => c.checked || c.indeterminate);

  return {
    key,
    title,
    children,
    leafCount,
    rawItem: null,
    checked: allChecked,
    indeterminate: !allChecked && anyChecked,
  };
}

function buildParentNode(parentKey, childModules, moduleMap, assignedKeysSet) {
  const children = childModules
    .filter((m) => moduleMap.has(m))
    .map((m) => buildModuleNode(m, moduleMap, assignedKeysSet));
  return rollUpFolder(parentKey, titleCase(parentKey), children);
}

function buildSetupNode(moduleMap, assignedKeysSet) {
  const directChildren = SETUP_DIRECT_CHILDREN.filter((m) => moduleMap.has(m)).map((m) =>
    buildModuleNode(m, moduleMap, assignedKeysSet)
  );
  const itemGroupChildren = SETUP_ITEM_GROUP_CHILDREN.filter((m) => moduleMap.has(m)).map((m) =>
    buildModuleNode(m, moduleMap, assignedKeysSet)
  );

  const children = [...directChildren];
  if (itemGroupChildren.length > 0) {
    children.push(rollUpFolder('SETUP_ITEM_GROUP', 'Item', itemGroupChildren));
  }

  return rollUpFolder('SETUP', 'Setup', children);
}

/**
 * @param {Array<{permission_key: string, module: string, description?: string, id?: any}>} flatPermissions
 *   Already-filtered list (e.g. only unassigned, or only assigned) — same as
 *   what the old buildTree(flatPermissions, activeKeysSet) received.
 * @param {Set<string>} assignedKeysSet - full set of currently-assigned permission_key values
 * @returns {Array} tree nodes, same shape <PermissionTree/> already consumes
 */
export function buildPermissionTree(flatPermissions, assignedKeysSet) {
  const moduleMap = groupByModule(flatPermissions);
  const tree = [];

  STANDALONE_ORDER.forEach((m) => {
    if (moduleMap.has(m)) tree.push(buildModuleNode(m, moduleMap, assignedKeysSet));
  });

  if (
    Object.values(PARENT_CHILD_MAP)
      .flat()
      .some((m) => moduleMap.has(m))
  ) {
    tree.push(buildParentNode('STOCK', PARENT_CHILD_MAP.STOCK, moduleMap, assignedKeysSet));
    tree.push(buildParentNode('FINANCE', PARENT_CHILD_MAP.FINANCE, moduleMap, assignedKeysSet));
    tree.push(buildParentNode('ACCOUNTS', PARENT_CHILD_MAP.ACCOUNTS, moduleMap, assignedKeysSet));
    tree.push(buildParentNode('CUSTOMERS', PARENT_CHILD_MAP.CUSTOMERS, moduleMap, assignedKeysSet));
  }

  if (
    SETUP_DIRECT_CHILDREN.some((m) => moduleMap.has(m)) ||
    SETUP_ITEM_GROUP_CHILDREN.some((m) => moduleMap.has(m))
  ) {
    tree.push(buildSetupNode(moduleMap, assignedKeysSet));
  }

  if (PARENT_CHILD_MAP.SECURITY.some((m) => moduleMap.has(m))) {
    tree.push(buildParentNode('SECURITY', PARENT_CHILD_MAP.SECURITY, moduleMap, assignedKeysSet));
  }

  // Safety net — any module present in the fetched catalog that isn't in our
  // known map yet (new module added to basePermissions.js but not wired here).
  // These fall at the end, in whatever order groupByModule encountered them.
  moduleMap.forEach((_rows, moduleName) => {
    if (PARENT_MODULES.has(moduleName)) return;
    if (CHILD_MODULES_IN_MAP.has(moduleName)) return;
    if (STANDALONE_ORDER.includes(moduleName)) return;
    tree.push(buildModuleNode(moduleName, moduleMap, assignedKeysSet));
  });

  // Remove any empty parent/group nodes (e.g. Setup with zero matching children
  // in a filtered — e.g. "unassigned only" — list)
  const prune = (nodes) =>
    nodes
      .map((n) => ({ ...n, children: n.children?.length ? prune(n.children) : n.children }))
      .filter((n) => n.children.length > 0 || n.rawItem);

  // NOTE: intentionally NOT re-sorting alphabetically here — `tree` is
  // already in sidebar order (Standalone -> Stock -> Finance -> Accounts ->
  // Customers -> Setup -> Security). Sorting by title would undo that.
  return prune(tree);
}

export default buildPermissionTree;