import axiosClient from "../../api/axiosClient";

export async function fetchSupplierPaymentsRequest(supplierId) {
  const { data } = await axiosClient.get("/supplier-payments", {
    params: { supplierId },
  });
  return data.data;
}

export async function fetchSupplierPaymentByIdRequest(id) {
  const { data } = await axiosClient.get(`/supplier-payments/${id}`);
  return data.data;
}

export async function createSupplierPaymentRequest(payload) {
  const { data } = await axiosClient.post("/supplier-payments", payload);
  return data.data;
}

export async function updateSupplierPaymentRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/supplier-payments/${id}`, payload);
  return data.data;
}

export async function deleteSupplierPaymentRequest(id) {
  await axiosClient.delete(`/supplier-payments/${id}`);
  return id;
}