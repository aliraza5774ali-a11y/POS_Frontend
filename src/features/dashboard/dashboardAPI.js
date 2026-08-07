import axiosClient from "../../api/axiosClient";

export async function fetchDashboardRequest(params = {}) {
  const { data } = await axiosClient.get("/dashboard", { params });
  return data.data;
}