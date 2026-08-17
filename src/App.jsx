import React, { useEffect } from "react";
import { Provider, useDispatch } from "react-redux";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { BASE_PATH } from "./config/env";
import store from "./app/store";
import { fetchCurrentUser, fetchPermissions } from "./features/auth/authSlice";
import ProtectedRoute from "./components/routing/ProtectedRoute";
import Login from "./pages/auth/Login";
import GroupsPage from "./pages/groups/Groups";
import Home from "./pages/Home";
import Layout from "./components/layout/Layout";
import Profile from "./pages/Profile";
import NoAccess from "./pages/NoAccess";
import AccessControl from "./pages/security/AccessControl";
import AccessControlUsers from "./pages/security/components/UsersTab";
import PermissionTab from "./pages/security/components/permission/PermissionTab";
import AccessControlIpTracking from "./pages/security/components/IpTrackingTab";
import AccessControlPanel from "./pages/security/components/ControlPanel";
import { ToastContainer } from "react-toastify";

import Dashboard from "./pages/Dashboard";
import ItemDefine from "./pages/ItemDefine";
import SalesInvoice from "./pages/sales/SalesInvoice";
import Purchase from "./pages/purchase/Purchase";
import Bookings from "./pages/booking/Booking";
import OpeningStock from "./pages/stock/OpeningStock";
import ReorderStock from "./pages/stock/ReorderStock";
import GoodsReceipt from "./pages/stock/GoodsReceipt";
import StockTransfer from "./pages/stock/StocKTransfer";
import SalesReturn from "./pages/stock/SalesReturn";
import PurchaseReturn from "./pages/stock/PurchaseReturn";
import SupplierAccount from "./pages/finance/SupplierAccountList";
import SupplierAccountDetails from "./pages/finance/SupplierAccountDetails";
import CustomerAccount from "./pages/finance/CustomerAccountList";
import DayBook from "./pages/accounts/DayBook";
import ExpenseHead from "./pages/accounts/ExpenseHead";
import ExpenseVoucher from "./pages/accounts/ExpenseVoucher";
import ExpenseReport from "./pages/accounts/ExpenseReport";
import Registration from "./pages/customer/Registration";
import Manufacturers from "./pages/setup/Manufacturer";
import SupplierPage from "./pages/setup/Supplier";
import ItemCategory from "./pages/setup/item/ItemCategory";
import ItemSubCategory from "./pages/setup/item/ItemSubCategory";
import ItemTypePage from "./pages/setup/item/ItemType";
import ItemUnitPage from "./pages/setup/item/ItemUnits";
import ItemShelvePage from "./pages/setup/item/ShelveLocation";
import CustomerDetails from "./pages/customer/CustomerDetails";
import CustomerAccountDetail from "./pages/finance/CustomerAccountDetails";
import { ConfirmDialogProvider } from "./components/ui/ConfimDialog";
import ExpiryTagsPage from "./pages/setup/item/ExpiryTag";

// ── Rehydrates the session on refresh if a token is present ───────────────────
function SessionBootstrap({ children }) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (localStorage.getItem("pos_token")) {
      dispatch(fetchCurrentUser());
      dispatch(fetchPermissions());
    }
  }, [dispatch]);

  return children;
}

// ── App routes ──────────────────────────────────────────────────────────────
export default function App() {
  return (
    <Provider store={store}>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />
       <ConfirmDialogProvider />
      <SessionBootstrap>
        {/* basename tracks Vite's `base`, so the same build works whether the
            app is served from the domain root or a subfolder like /pos. */}
        <BrowserRouter basename={BASE_PATH}>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />

            {/* Root redirect */}
            <Route path="/" element={<Navigate to="/home" replace />} />

            {/* Protected Layout */}
            <Route
  element={
    <ProtectedRoute>
      <Layout />
    </ProtectedRoute>
  }
>
  {/* General — no module permission required, just auth */}
  <Route path="/home" element={<Home />} />
  <Route path="/no-access" element={<NoAccess />} />
  <Route path="/dashboard" element={
    <ProtectedRoute permission="ACCESS.DASHBOARD.READ">
      <Dashboard />
    </ProtectedRoute>
  } />
  <Route path="/profile" element={<Profile />} />

  {/* Sales & Purchase */}
  <Route path="/items" element={
    <ProtectedRoute permission="ACCESS.ITEMS.READ">
      <ItemDefine />
    </ProtectedRoute>
  } />
  <Route path="/sale" element={
    <ProtectedRoute permission="ACCESS.SALES.READ">
      <SalesInvoice />
    </ProtectedRoute>
  } />
  <Route path="/purchase" element={
    <ProtectedRoute permission="ACCESS.PURCHASES.READ">
      <Purchase />
    </ProtectedRoute>
  } />
  <Route path="/booking-customers" element={
    <ProtectedRoute permission="ACCESS.BOOKINGS.READ">
      <Bookings />
    </ProtectedRoute>
  } />

  {/* Stock */}
  <Route path="/stock/opening" element={
    <ProtectedRoute permission="ACCESS.OPENING_STOCK.READ">
      <OpeningStock />
    </ProtectedRoute>
  } />
  <Route path="/stock/reorder" element={
    <ProtectedRoute permission="ACCESS.REORDER_STOCK.READ">
      <ReorderStock />
    </ProtectedRoute>
  } />
  <Route path="/stock/grn" element={
    <ProtectedRoute permission="ACCESS.GOODS_RECEIPT.READ">
      <GoodsReceipt />
    </ProtectedRoute>
  } />
  <Route path="/stock/transfer" element={
    <ProtectedRoute permission="ACCESS.STOCK_TRANSFER.READ">
      <StockTransfer />
    </ProtectedRoute>
  } />
  <Route path="/stock/sales-return" element={
    <ProtectedRoute permission="ACCESS.SALES_RETURN.READ">
      <SalesReturn />
    </ProtectedRoute>
  } />
  <Route path="/stock/purchase-return" element={
    <ProtectedRoute permission="ACCESS.PURCHASE_RETURN.READ">
      <PurchaseReturn />
    </ProtectedRoute>
  } />

  {/* Finance */}
  <Route
    path="/finance/supplier-account"
    element={
      <ProtectedRoute permission="ACCESS.SUPPLIER_ACCOUNT.READ">
        <SupplierAccount />
      </ProtectedRoute>
    }
  />
  <Route
    path="/finance/supplier-account/:id"
    element={
      <ProtectedRoute permission="ACCESS.SUPPLIER_ACCOUNT.READ">
        <SupplierAccountDetails />
      </ProtectedRoute>
    }
  />
  <Route
    path="/finance/customer-account"
    element={
      <ProtectedRoute permission="ACCESS.CUSTOMER_ACCOUNT.READ">
        <CustomerAccount />
      </ProtectedRoute>
    }
  />
  <Route
    path="/finance/customer-account/:id"
    element={
      <ProtectedRoute permission="ACCESS.CUSTOMER_ACCOUNT.READ">
        <CustomerAccountDetail />
      </ProtectedRoute>
    }
  />

  {/* Accounts */}
  <Route path="/daybook" element={
    <ProtectedRoute permission="ACCESS.DAY_BOOK.READ">
      <DayBook />
    </ProtectedRoute>
  } />
  <Route path="/expense/head" element={
    <ProtectedRoute permission="ACCESS.EXPENSE_HEAD.READ">
      <ExpenseHead />
    </ProtectedRoute>
  } />
  <Route path="/expense/voucher" element={
    <ProtectedRoute permission="ACCESS.EXPENSE_VOUCHER.READ">
      <ExpenseVoucher />
    </ProtectedRoute>
  } />
  <Route path="/expense/report" element={
    <ProtectedRoute permission="ACCESS.EXPENSE_REPORT.READ">
      <ExpenseReport />
    </ProtectedRoute>
  } />

  {/* Customer */}
  <Route
    path="/customer/registration"
    element={
      <ProtectedRoute permission="ACCESS.CUSTOMER_REGISTRATION.READ">
        <Registration />
      </ProtectedRoute>
    }
  />
  <Route path="/customers/:id" element={
    <ProtectedRoute permission="ACCESS.CUSTOMER_REGISTRATION.READ">
      <CustomerDetails />
    </ProtectedRoute>
  } />

  {/* Setup */}
  <Route path="/setup/suppliers" element={
    <ProtectedRoute permission="ACCESS.SUPPLIERS.READ">
      <SupplierPage />
    </ProtectedRoute>
  } />
  <Route path="/setup/manufacturers" element={
    <ProtectedRoute permission="ACCESS.MANUFACTURERS.READ">
      <Manufacturers />
    </ProtectedRoute>
  } />
  <Route path="/setup/item-category" element={
    <ProtectedRoute permission="ACCESS.ITEM_CATEGORY.READ">
      <ItemCategory />
    </ProtectedRoute>
  } />
  <Route path="/setup/item-subcategory" element={
    <ProtectedRoute permission="ACCESS.ITEM_SUBCATEGORY.READ">
      <ItemSubCategory />
    </ProtectedRoute>
  } />
  <Route path="/setup/item-type" element={
    <ProtectedRoute permission="ACCESS.ITEM_TYPE.READ">
      <ItemTypePage />
    </ProtectedRoute>
  } />
  <Route path="/setup/item-unit" element={
    <ProtectedRoute permission="ACCESS.ITEM_UNIT.READ">
      <ItemUnitPage />
    </ProtectedRoute>
  } />
  <Route path="/expiry-tags" element={
    <ProtectedRoute permission="ACCESS.EXPIRY_TAGS.READ">
      <ExpiryTagsPage />
    </ProtectedRoute>
  } />
  <Route
    path="/setup/shelve-location"
    element={
      <ProtectedRoute permission="ACCESS.SHELVE_LOCATION.READ">
        <ItemShelvePage />
      </ProtectedRoute>
    }
  />

  {/* Security */}
  <Route
    path="/security/access_control"
    element={
      <ProtectedRoute permission="ACCESS.GROUPS.READ">
        <AccessControl />
      </ProtectedRoute>
    }
  >
    <Route index element={<Navigate to="groups" replace />} />

    <Route
      path="groups"
      element={
        <ProtectedRoute permission="ACCESS.GROUPS.READ">
          <GroupsPage />
        </ProtectedRoute>
      }
    />

    <Route
      path="users"
      element={
        <ProtectedRoute permission="ACCESS.USER_GROUPS.READ">
          <AccessControlUsers />
        </ProtectedRoute>
      }
    />

    <Route
      path="permissions"
      element={
        <ProtectedRoute permission="ACCESS.PERMISSIONS.READ">
          <PermissionTab />
        </ProtectedRoute>
      }
    />

    <Route
      path="ip-tracking"
      element={
        <ProtectedRoute permission="ACCESS.IP_TRACKING.READ">
          <AccessControlIpTracking />
        </ProtectedRoute>
      }
    />

    <Route
      path="control-panel"
      element={
        <ProtectedRoute permission="ACCESS.CONTROL_PANEL.READ">
          <AccessControlPanel />
        </ProtectedRoute>
      }
    />
  </Route>
</Route>

            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </BrowserRouter>
      </SessionBootstrap>
    </Provider>
  );
}