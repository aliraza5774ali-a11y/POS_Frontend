import axiosClient from "../../api/axiosClient";

export async function fetchSubcategoriesRequest() {
  const { data } = await axiosClient.get("/sub-categories");
  return data.data;
}

export async function createSubcategoryRequest(payload) {
  const { data } = await axiosClient.post("/sub-categories", payload);
  return data.data;
}

export async function updateSubcategoryRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/sub-categories/${id}`, payload);
  return data.data;
}

export async function deleteSubcategoryRequest(id) {
  await axiosClient.delete(`/sub-categories/${id}`);
  return id;
}