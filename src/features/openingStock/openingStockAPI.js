import axiosClient from "../../api/axiosClient";

export async function fetchOpeningStocksRequest(params) {
  const { data } = await axiosClient.get("/opening-stocks", { params });
  return data; // { data: [...], meta: {...} } — slice keeps both
}

export async function fetchOpeningStockByIdRequest(id) {
  const { data } = await axiosClient.get(`/opening-stocks/${id}`);
  return data.data;
}

export async function createOpeningStockRequest(payload) {
  const { data } = await axiosClient.post("/opening-stocks", payload);
  return data.data;
}

export async function deleteOpeningStockRequest(id) {
  await axiosClient.delete(`/opening-stocks/${id}`);
  return id;
}

export async function fetchBusinessUnitsRequest() {
  const { data } = await axiosClient.get("/business-units");
  return data.data;
}

export async function fetchUnitsRequest() {
  const { data } = await axiosClient.get("/item-units");
  return data.data;
}

export async function fetchItemStockByBranchRequest(business_unit_id) {
  const { data } = await axiosClient.get(`/opening-stocks/item-stock/${business_unit_id}`);
  return data.data; // [{ item_id, stock }, ...]
}