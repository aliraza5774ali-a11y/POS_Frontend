import axiosClient from "../../api/axiosClient";

export async function fetchExpenseHeadsRequest({ page, limit, search, status } = {}) {
  const { data } = await axiosClient.get("/expense-heads", {
    params: { page, limit, search, status },
  });
  return { items: data.data, meta: data.meta }; // { items: [...], meta: { page, totalPages } }
}

export async function createExpenseHeadRequest(payload) {
  const { data } = await axiosClient.post("/expense-heads", payload);
  return data.data; // created expense head
}

export async function updateExpenseHeadRequest(id, payload) {
  const { data } = await axiosClient.put(`/expense-heads/${id}`, payload);
  return data.data; // updated expense head
}

export async function deleteExpenseHeadRequest(id) {
  const { data } = await axiosClient.delete(`/expense-heads/${id}`);
  return data.data;
}