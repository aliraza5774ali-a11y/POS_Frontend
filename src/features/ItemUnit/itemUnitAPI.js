import axiosClient from '../../api/axiosClient' // adjust path to match your project

const BASE_URL = '/item-units'

export const fetchItemUnitsRequest = (params) =>
  axiosClient.get(BASE_URL, { params })

export const createItemUnitRequest = (payload) =>
  axiosClient.post(BASE_URL, payload)

export const updateItemUnitRequest = (id, payload) =>
  axiosClient.put(`${BASE_URL}/${id}`, payload)

export const deleteItemUnitRequest = (id) =>
  axiosClient.delete(`${BASE_URL}/${id}`)