import axiosClient from "../../api/axiosClient";

export async function fetchPaymentsByBookingRequest(bookingId) {
  const { data } = await axiosClient.get(`/booking-payments`, {
    params: { booking_id: bookingId },
  });
  return data.data;
}

export async function createPaymentRequest(payload) {
  const { data } = await axiosClient.post("/booking-payments", payload);
  return data.data;
}

export async function fetchAllBookingPaymentsRequest() {
  const { data } = await axiosClient.get("/booking-payments");
  return data.data;
}