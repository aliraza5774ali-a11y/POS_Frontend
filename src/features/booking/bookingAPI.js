import axiosClient from "../../api/axiosClient";

// ─── Bookings CRUD ─────────────────────────────────────────────────────────
export async function fetchBookingsRequest(params = {}) {
  const { data } = await axiosClient.get("/bookings", { params });
  return data.data;
}

export async function fetchBookingByIdRequest(id) {
  const { data } = await axiosClient.get(`/bookings/${id}`);
  return data.data;
}

export async function createBookingRequest(payload) {
  const { data } = await axiosClient.post("/bookings", payload);
  return data.data;
}

export async function updateBookingRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/bookings/${id}`, payload);
  return data.data;
}

export async function deleteBookingRequest(id) {
  await axiosClient.delete(`/bookings/${id}`);
  return id;
}

// ─── Status transitions ────────────────────────────────────────────────────
// NOTE: confirm exact route/method with backend — adjust path if it differs
// (e.g. PATCH /bookings/:id/status with a body instead of two separate routes).
export async function completeBookingRequest(id) {
  const { data } = await axiosClient.patch(`/bookings/${id}/complete`);
  return data.data;
}

export async function rejectBookingRequest(id) {
  const { data } = await axiosClient.patch(`/bookings/${id}/reject`);
  return data.data;
}