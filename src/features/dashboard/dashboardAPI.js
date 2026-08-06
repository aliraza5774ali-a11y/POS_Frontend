import axiosClient from "../../api/axiosClient";

export async function fetchDashboardRequest() {
  const { data } = await axiosClient.get("/dashboard");
  return data.data;
}