
import { configureStore } from "@reduxjs/toolkit";
import authReducer, { bindAuthInterceptor } from "../features/auth/authSlice";
import groupsReducer from "../features/groups/groupsSlice";
import usersReducer from "../features/users/userSlice";
import accessControlReducer from "../features/accessControl/accessControlSlice";
import manufacturerReducer from "../features/manufacturer/manufacturerSlice";
import supplierReducer from "../features/supplier/supplierSlice";
import categoryReducer from "../features/category/categorySlice";
import subCategoryReducer from "../features/subCategory/subCategorySlice";
import itemTypeReducer from "../features/itemType/itemTypeSlice";
import itemUnitReducer from '../features/ItemUnit/itemUnitSlice'
import itemShelveReducer from '../features/itemShelve/itemShelveSlice'
import itemsReducer from '../features/items/itemsSlice'
import customerReducer from '../features/customer/customerSlice'
import salesReducer from '../features/sale/saleSlice'
import purchaseReducer from '../features/purchase/purchaseSlice'
import businessUnitsReducer from '../features/businessUnit/businessUnitSlice'
import goodsReceiptReducer from '../features/goodsReceipt/goodsReceiptSlice'
import openingStockReducer from '../features/openingStock/openingStockSlice'
import bookingReducer from '../features/booking/bookingSlice'
import bookingPaymentReducer from '../features/bookingPayment/bookingPaymentSlice'
import custoemrLedgerReducer from '../features/customerLedger/customerLedgerSlice'
import customerPaymentReducer from '../features/customerPayment/customerPaymentSlice'
import supplierLedgerReducer from '../features/supplierLedger/supplierLedgerSlice'
import supplierPaymentReducer from '../features/supplierPayment/supplierPaymentSlice'
import purchaseReturnReducer from '../features/purchaseReturn/purchaseReturnSlice'
import dayBookReducer from '../features/dayBook/dayBookSlice'
import expenseReportReducer from '../features/expenseReport/expenseReportSlice'
import expenseVoucherReducer from '../features/expenseVoucher/expenseVoucherSlice'
import expenseHeadReducer from '../features/expenseHead/expenseHeadSlice'
import dashboardReducer from '../features/dashboard/dashboardSlice'
import expiryTagsReducer from '../features/expiryTag/expiryTagSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    groups: groupsReducer,
    users: usersReducer,
    accessControl: accessControlReducer,
    manufacturers : manufacturerReducer,
    suppliers : supplierReducer,
    categories : categoryReducer,
    subcategories : subCategoryReducer,
    itemTypes : itemTypeReducer,
    itemUnits : itemUnitReducer,
    shelves : itemShelveReducer,
    items : itemsReducer,
    customers : customerReducer,
    sales : salesReducer,
    purchases  : purchaseReducer,
    businessUnits : businessUnitsReducer,
    goodsReceipt : goodsReceiptReducer,
    openingStock : openingStockReducer,
    bookings : bookingReducer,
    payments : bookingPaymentReducer,
    ledger : custoemrLedgerReducer,
    customerPayments : customerPaymentReducer,
    supplierPayment : supplierPaymentReducer,
    supplierLedger : supplierLedgerReducer,
    purchaseReturn : purchaseReturnReducer,
    daybook : dayBookReducer,
    expenseReport : expenseReportReducer,
    expenseVoucher : expenseVoucherReducer,
    expenseHead: expenseHeadReducer,
    dashboard : dashboardReducer,
    expiryTags : expiryTagsReducer,
  },
});

// Let axios trigger a Redux logout on 401 without a circular import between
// axiosClient <-> authSlice.
bindAuthInterceptor(store.dispatch);

export default store;