import axiosClient from "../../api/axiosClient"; // adjust path to match your project structure

const BASE_URL = "/business-units";

export const getBusinessUnits = (params = {}) => {
  return axiosClient.get(BASE_URL, { params });
};

export const getBusinessUnitById = (id) => {
  return axiosClient.get(`${BASE_URL}/${id}`);
};

export const createBusinessUnit = (payload) => {
  return axiosClient.post(BASE_URL, payload);
};

export const updateBusinessUnit = (id, payload) => {
  return axiosClient.put(`${BASE_URL}/${id}`, payload);
};

export const deleteBusinessUnit = (id) => {
  return axiosClient.delete(`${BASE_URL}/${id}`);
};