import axiosClient from '../../api/axiosClient'

const BASE_URL = '/items'

export const fetchItemsRequest = (params) =>
  axiosClient.get(BASE_URL, { params })


export const createItemRequest = (payload) =>
  axiosClient.post(BASE_URL, payload, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })


export const updateItemRequest = (id, payload) =>
  axiosClient.put(`${BASE_URL}/${id}`, payload, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })


export const deleteItemRequest = (id) =>
  axiosClient.delete(`${BASE_URL}/${id}`)