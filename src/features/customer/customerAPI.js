import axiosClient from "../../api/axiosClient";

export async function fetchCustomersRequest() {
  const { data } = await axiosClient.get("/customers");
  return data.data;
}

export async function fetchCustomerByIdRequest(id) {
  const { data } = await axiosClient.get(`/customers/${id}`);
  return data.data;
}

export async function createCustomerRequest(payload) {
  const { data } = await axiosClient.post("/customers", payload);
  return data.data;
}

export async function updateCustomerRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/customers/${id}`, payload);
  return data.data;
}

export async function deleteCustomerRequest(id) {
  await axiosClient.delete(`/customers/${id}`);
  return id;
}