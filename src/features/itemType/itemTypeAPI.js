import axiosClient from '../../api/axiosClient' // adjust path to match your manufacturerAPI.js import

const BASE_URL = '/item-types'

export const fetchItemTypesRequest = (params) =>
  axiosClient.get(BASE_URL, { params })

export const createItemTypeRequest = (payload) =>
  axiosClient.post(BASE_URL, payload)

export const updateItemTypeRequest = (id, payload) =>
  axiosClient.put(`${BASE_URL}/${id}`, payload)

export const deleteItemTypeRequest = (id) =>
  axiosClient.delete(`${BASE_URL}/${id}`)