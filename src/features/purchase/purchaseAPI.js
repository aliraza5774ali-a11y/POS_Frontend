import axiosClient from "../../api/axiosClient"; // adjust path to match your project structure

const BASE_URL = "/purchases";

export const getPurchases = (params = {}) => {
  return axiosClient.get(BASE_URL, { params });
};

export const getPurchaseById = (id) => {
  return axiosClient.get(`${BASE_URL}/${id}`);
};

export const createPurchase = (payload) => {
    console.log(payload)
  return axiosClient.post(BASE_URL, payload);
};

export const updatePurchase = (id, payload) => {
  return axiosClient.put(`${BASE_URL}/${id}`, payload);
};

export const deletePurchase = (id) => {
  return axiosClient.delete(`${BASE_URL}/${id}`);
};