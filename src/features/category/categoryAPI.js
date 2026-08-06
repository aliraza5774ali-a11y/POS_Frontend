import axiosClient from "../../api/axiosClient";

export async function fetchCategoriesRequest() {
  const { data } = await axiosClient.get("/categories");
  return data.data;
}

export async function createCategoryRequest(payload) {
  const { data } = await axiosClient.post("/categories", payload);
  return data.data;
}

export async function updateCategoryRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/categories/${id}`, payload);
  return data.data;
}

export async function deleteCategoryRequest(id) {
  await axiosClient.delete(`/categories/${id}`);
  return id;
}