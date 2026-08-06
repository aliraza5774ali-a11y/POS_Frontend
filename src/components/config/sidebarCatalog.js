export const SIDEBAR_CATALOG = [
  { id: "home", icon: "Home", label: "Home", path: "/home" },
  { id: "dashboard", icon: "LayoutDashboard", label: "Dashboard", path: "/dashboard", permission: "ACCESS.DASHBOARD.READ" },

  { id: "items", icon: "Boxes", label: "Item Define", path: "/items", permission: "ACCESS.ITEMS.READ" },
  { id: "sale", icon: "Receipt", label: "Sales Invoice", path: "/sale", permission: "ACCESS.SALES.READ" },
  { id: "purchase", icon: "ShoppingCart", label: "Purchase", path: "/purchase", permission: "ACCESS.PURCHASES.READ" },
  { id: "booking-customers", icon: "CalendarDays", label: "Bookings", path: "/booking-customers", permission: "ACCESS.BOOKINGS.READ" },

  {
    id: "stock", label: "Stock", icon: "Warehouse", permission: "ACCESS.STOCK.READ",
    children: [
      { id: "stock.opening", icon: "PackagePlus", label: "Opening Stock", path: "/stock/opening", permission: "ACCESS.OPENING_STOCK.READ" },
      { id: "stock.reorder", icon: "RefreshCcw", label: "Reorder Stock", path: "/stock/reorder", permission: "ACCESS.REORDER_STOCK.READ" },
      { id: "stock.grn", icon: "Receipt", label: "Goods Receipt", path: "/stock/grn", permission: "ACCESS.GOODS_RECEIPT.READ" },
      { id: "stock.transfer", icon: "ArrowLeftRight", label: "Stock Transfer", path: "/stock/transfer", permission: "ACCESS.STOCK_TRANSFER.READ" },
      { id: "stock.sales-return", icon: "MinusCircle", label: "Sales Return", path: "/stock/sales-return", permission: "ACCESS.SALES_RETURN.READ" },
      { id: "stock.purchase-return", icon: "MinusCircle", label: "Purchase Return", path: "/stock/purchase-return", permission: "ACCESS.PURCHASE_RETURN.READ" },
    ],
  },

  {
    id: "finance", label: "Finance", icon: "Landmark", permission: "ACCESS.FINANCE.READ",
    children: [
      { id: "finance.supplier-account", icon: "Factory", label: "Supplier Account", path: "/finance/supplier-account", permission: "ACCESS.SUPPLIER_ACCOUNT.READ" },
      { id: "finance.customer-account", icon: "Users", label: "Customer Account", path: "/finance/customer-account", permission: "ACCESS.CUSTOMER_ACCOUNT.READ" },
    ],
  },
  {
    id: "accounts", label: "Accounts", icon: "CircleDollarSign", badge: { text: "New", tone: "new" }, permission: "ACCESS.ACCOUNTS.READ",
    children: [
      { id: "accounts.daybook", icon: "CalendarDays", label: "Day Book", path: "/daybook", permission: "ACCESS.DAY_BOOK.READ" },
      { id: "accounts.expense-head", icon: "Landmark", label: "Expense Head", path: "/expense/head", permission: "ACCESS.EXPENSE_HEAD.READ" },
      { id: "accounts.expense-voucher", icon: "Receipt", label: "Expense Voucher", path: "/expense/voucher", permission: "ACCESS.EXPENSE_VOUCHER.READ" },
      { id: "accounts.expense-report", icon: "BarChart3", label: "Expense Report", path: "/expense/report", permission: "ACCESS.EXPENSE_REPORT.READ" },
    ],
  },

  {
    id: "customer", label: "Customer", icon: "Users", permission: "ACCESS.CUSTOMERS.READ",
    children: [
      { id: "customer.registration", icon: "Landmark", label: "Registration", path: "/customer/registration", permission: "ACCESS.CUSTOMER_REGISTRATION.READ" },
    ],
  },

  {
    id: "setup", label: "Setup", icon: "Settings", permission: "ACCESS.SETUP.READ",
    children: [
      { id: "setup.suppliers", icon: "Truck", label: "Suppliers", path: "/setup/suppliers", permission: "ACCESS.SUPPLIERS.READ" },
      { id: "setup.manufacturers", icon: "Factory", label: "Manufacturers", path: "/setup/manufacturers", permission: "ACCESS.MANUFACTURERS.READ" },
      {
        id: "setup.item", label: "Item", icon: "Layers", permission: "ACCESS.SETUP.READ",
        children: [
          { id: "setup.item.category", icon: "Tags", label: "Item Category", path: "/setup/item-category", permission: "ACCESS.ITEM_CATEGORY.READ" },
          { id: "setup.item.subcategory", icon: "Tag", label: "Item Subcategory", path: "/setup/item-subcategory", permission: "ACCESS.ITEM_SUBCATEGORY.READ" },
          { id: "setup.item.type", icon: "Boxes", label: "Item Type", path: "/setup/item-type", permission: "ACCESS.ITEM_TYPE.READ" },
          { id: "setup.item.unit", icon: "Label", label: "Item Unit", path: "/setup/item-unit", permission: "ACCESS.ITEM_UNIT.READ" },
          { id: "setup.item.expiry-tags", icon: "Tag", label: "Expiry Tags", path: "/expiry-tags", permission: "ACCESS.EXPIRY_TAGS.READ" },
          { id: "setup.item.shelve-location", icon: "MapPin", label: "Shelve Location", path: "/setup/shelve-location", permission: "ACCESS.SHELVE_LOCATION.READ" },
        ],
      },
      {
        id: "setup.accounts", label: "Accounts", icon: "Landmark", permission: "ACCESS.SETUP.READ",
        children: [
          { id: "setup.accounts.bank-information", icon: "Banknote", label: "Bank Information", path: "/setup/bank-information", permission: "ACCESS.BANK_INFORMATION.READ" },
        ],
      },
      {
        id: "setup.payroll", label: "Payroll", icon: "Users", permission: "ACCESS.PAYROLL.READ",
        children: [
          { id: "setup.payroll.departments", icon: "Building2", label: "Departments", path: "/setup/payroll/departments", permission: "ACCESS.DEPARTMENTS.READ" },
          { id: "setup.payroll.designations", icon: "IdCard", label: "Designations", path: "/setup/payroll/designations", permission: "ACCESS.DESIGNATIONS.READ" },
          { id: "setup.payroll.duty-shifts", icon: "Clock", label: "Duty Shifts", path: "/setup/payroll/duty-shifts", permission: "ACCESS.DUTY_SHIFTS.READ" },
        ],
      },
    ],
  },
  {
    id: "security-settings", label: "Security", icon: "ShieldCheck", permission: "ACCESS.SECURITY.READ",
    children: [
      { id: "security-settings.access-control", icon: "ShieldCheck", label: "Access Control", path: "/security/access_control", permission: "ACCESS.SECURITY.READ" },
    ],
  },
];