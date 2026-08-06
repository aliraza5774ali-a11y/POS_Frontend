import axiosClient from "../../api/axiosClient";

export async function fetchSuppliersRequest() {
  const { data } = await axiosClient.get("/suppliers");
  return data.data;
}

export async function createSupplierRequest(payload) {
  const { data } = await axiosClient.post("/suppliers", payload);
  return data.data;
}

export async function updateSupplierRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/suppliers/${id}`, payload);
  return data.data;
}

export async function deleteSupplierRequest(id) {
  await axiosClient.delete(`/suppliers/${id}`);
  return id;
}

export async function fetchSupplierByIdRequest(id) {
  const { data } = await axiosClient.get(`/suppliers/${id}`);
  return data.data;
}