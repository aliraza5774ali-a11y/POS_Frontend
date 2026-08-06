import axiosClient from "../../api/axiosClient";

export async function fetchManufacturersRequest() {
  const { data } = await axiosClient.get("/manufacturers");
  return data.data;
}

export async function createManufacturerRequest(payload) {
  const { data } = await axiosClient.post("/manufacturers", payload);
  return data.data;
}

export async function updateManufacturerRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/manufacturers/${id}`, payload);
  return data.data;
}

export async function deleteManufacturerRequest(id) {
  await axiosClient.delete(`/manufacturers/${id}`);
  return id;
}