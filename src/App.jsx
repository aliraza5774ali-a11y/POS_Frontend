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
  {/* General */}
  <Route path="/home" element={<Home />} />
  <Route path="/dashboard" element={<Dashboard />} />
  <Route path="/profile" element={<Profile />} />

  {/* Sales & Purchase */}
  <Route path="/items" element={<ItemDefine />} />
  <Route path="/sale" element={<SalesInvoice />} />
  <Route path="/purchase" element={<Purchase />} />
  <Route path="/booking-customers" element={<Bookings />} />

  {/* Stock */}
  <Route path="/stock/opening" element={<OpeningStock />} />
  <Route path="/stock/reorder" element={<ReorderStock />} />
  <Route path="/stock/grn" element={<GoodsReceipt />} />
  <Route path="/stock/transfer" element={<StockTransfer />} />
  <Route path="/stock/sales-return" element={<SalesReturn />} />
  <Route path="/stock/purchase-return" element={<PurchaseReturn />} />

  {/* Finance */}
  <Route
    path="/finance/supplier-account"
    element={<SupplierAccount />}
  />
  <Route
    path="/finance/supplier-account/:id"
    element={<SupplierAccountDetails />}
  />
  <Route
    path="/finance/customer-account"
    element={<CustomerAccount />}
  />
  <Route path="/finance/customer-account/:id" element={<CustomerAccountDetail />} />

  {/* Accounts */}
  <Route path="/daybook" element={<DayBook />} />
  <Route path="/expense/head" element={<ExpenseHead />} />
  <Route path="/expense/voucher" element={<ExpenseVoucher />} />
  <Route path="/expense/report" element={<ExpenseReport />} />

  {/* Customer */}
  <Route
    path="/customer/registration"
    element={<Registration />}
  />
  <Route path="/customers/:id" element={<CustomerDetails />} />

  {/* Setup */}
  <Route path="/setup/suppliers" element={<SupplierPage />} />
  <Route path="/setup/manufacturers" element={<Manufacturers />} />
  <Route path="/setup/item-category" element={<ItemCategory />} />
  <Route path="/setup/item-subcategory" element={<ItemSubCategory />} />
  <Route path="/setup/item-type" element={<ItemTypePage />} />
  <Route path="/setup/item-unit" element={<ItemUnitPage />} />
  <Route path="/expiry-tags" element={<ExpiryTagsPage />} />
  <Route
    path="/setup/shelve-location"
    element={<ItemShelvePage />}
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
        <ProtectedRoute permission="ACCESS.IP.READ">
          <AccessControlIpTracking />
        </ProtectedRoute>
      }
    />

    <Route
      path="control-panel"
      element={
        <ProtectedRoute permission="ACCESS.GROUPS.READ">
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
