import axiosClient from "../../api/axiosClient";

export async function fetchDaybookRequest({ from, to }) {
  const { data } = await axiosClient.get("/daybook", { params: { from, to } });
  return data.data; // { entries, totalCashIn, totalCashOut, netBalance }
}