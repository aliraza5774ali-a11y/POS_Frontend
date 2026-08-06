import axiosClient from "../../api/axiosClient";

export async function fetchSalesRequest(params = {}) {
  const { data } = await axiosClient.get("/sales", { params });
  return data; // { success, message, data, meta } — unwrapped in the slice
}

export async function fetchSalesSummaryRequest(params = {}) {
  const { data } = await axiosClient.get("/sales/summary", { params });
  return data.data;
}

export async function fetchSaleByIdRequest(id) {
  const { data } = await axiosClient.get(`/sales/${id}`);
  return data.data;
}

export async function fetchNextReceiptNoRequest() {
  const { data } = await axiosClient.get("/sales/next-receipt");
  return data.data.receipt_no;
}

export async function createSaleRequest(payload) {
  const { data } = await axiosClient.post("/sales", payload);
  return data.data;
}

export async function updateSaleRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/sales/${id}`, payload);
  return data.data;
}

export async function deleteSaleRequest(id) {
  await axiosClient.delete(`/sales/${id}`);
  return id;
}