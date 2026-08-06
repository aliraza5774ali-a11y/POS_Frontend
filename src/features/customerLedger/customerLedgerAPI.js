import axiosClient from "../../api/axiosClient";

export async function fetchCustomerLedgerRequest(customerId) {
  const { data } = await axiosClient.get(`/customer-ledger/${customerId}`);
  return data.data;
}

export async function fetchSupplierLedgerRequest(supplierId) {
  const { data } = await axiosClient.get(`/supplier-ledger/${supplierId}`);
  return data.data;
}