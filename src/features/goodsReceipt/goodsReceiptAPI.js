import axiosClient from "../../api/axiosClient";


const BASE_URL = "/goods-receipts";


// Fetch all GRNs
export const getGoodsReceipts = (params = {}) => {

  return axiosClient.get(BASE_URL, {
    params
  });

};



// Fetch single GRN detail
// Returns:
// expected_items
// received_items
export const getGoodsReceiptById = (id) => {

  return axiosClient.get(`${BASE_URL}/${id}`);

};



// Receive / confirm GRN
// Endpoint example:
// POST /goods-receipts/43/receive
//
// Payload:
// {
//   items:[
//     {
//       purchase_item_id:63,
//       item_id:2,
//       received_qty:5,
//       accepted_qty:5,
//       rejected_qty:0
//     }
//   ],
//   remarks:"Complete delivery"
// }

export const receiveGoodsReceipt = (id, payload) => {

  return axiosClient.post(
    `${BASE_URL}/${id}/receive`,
    payload
  );

};



// Delete GRN (if your backend supports it)
export const deleteGoodsReceipt = (id) => {

  return axiosClient.delete(
    `${BASE_URL}/${id}`
  );

};