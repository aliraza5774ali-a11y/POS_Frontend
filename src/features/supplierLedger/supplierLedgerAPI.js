import axiosClient from "../../api/axiosClient";

export async function fetchSupplierLedgerRequest(supplierId) {
  const { data } = await axiosClient.get(`/supplier-ledger/${supplierId}`);
  return data.data;
}