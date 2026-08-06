import axiosClient from "../../api/axiosClient";

export async function fetchExpenseReportRequest({ from, to, businessUnitId, headId, paymentMethod } = {}) {
  const { data } = await axiosClient.get("/expense-reports", {
    params: {
      from,
      to,
      business_unit_id: businessUnitId,
      head_id: headId,
      payment_method: paymentMethod,
    },
  });
  return data.data; // { rows, summary }
}