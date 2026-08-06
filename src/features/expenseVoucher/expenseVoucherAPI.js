import axiosClient from "../../api/axiosClient";

export async function fetchExpenseVouchersRequest({ from, to, headId, businessUnitId } = {}) {
  const { data } = await axiosClient.get("/expense-vouchers", {
    params: {
      from,
      to,
      head_id: headId,
      business_unit_id: businessUnitId,
    },
  });
  return data.data; // array of vouchers (or { rows } depending on backend — adjust in slice if needed)
}

export async function fetchExpenseHeadsRequest() {
  const { data } = await axiosClient.get("/expense-heads");
  return data.data; // array of expense heads
}

export async function createExpenseVoucherRequest(payload) {
  const { data } = await axiosClient.post("/expense-vouchers", payload);
  return data.data; // created voucher
}

export async function updateExpenseVoucherRequest(id, payload) {
  const { data } = await axiosClient.put(`/expense-vouchers/${id}`, payload);
  return data.data; // updated voucher
}

export async function deleteExpenseVoucherRequest(id) {
  const { data } = await axiosClient.delete(`/expense-vouchers/${id}`);
  return data.data;
}