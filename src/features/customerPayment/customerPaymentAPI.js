import axiosClient from "../../api/axiosClient";

export async function fetchCustomerPaymentsRequest(customerId) {
  const { data } = await axiosClient.get("/customer-payments", {
    params: { customer_id: customerId },   // ← changed key to snake_case
  });
  return data.data;
}

export async function fetchCustomerPaymentByIdRequest(id) {
  const { data } = await axiosClient.get(`/customer-payments/${id}`);
  return data.data;
}

export async function createCustomerPaymentRequest(payload) {
  const { data } = await axiosClient.post("/customer-payments", payload);
  return data.data;
}

export async function updateCustomerPaymentRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/customer-payments/${id}`, payload);
  return data.data;
}

export async function deleteCustomerPaymentRequest(id) {
  await axiosClient.delete(`/customer-payments/${id}`);
  return id;
}