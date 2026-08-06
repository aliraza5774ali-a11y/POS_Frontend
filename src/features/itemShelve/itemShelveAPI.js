import axiosClient from '../../api/axiosClient' // adjust path to match your project

const BASE_URL = '/shelve-locations'

export const fetchShelvesRequest = (params) =>
  axiosClient.get(BASE_URL, { params })

export const createShelveRequest = (payload) =>
  axiosClient.post(BASE_URL, payload)

export const updateShelveRequest = (id, payload) =>
  axiosClient.put(`${BASE_URL}/${id}`, payload)

export const deleteShelveRequest = (id) =>
  axiosClient.delete(`${BASE_URL}/${id}`)