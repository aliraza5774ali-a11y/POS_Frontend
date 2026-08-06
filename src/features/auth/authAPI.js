import axiosClient from "../../api/axiosClient";

export async function loginRequest({ identifier, password }) {
  const { data } = await axiosClient.post("/auth/login", { identifier, password });
  return data.data; // { token, user }
}

export async function fetchCurrentUserRequest() {
  const { data } = await axiosClient.get("/auth/me");
  return data.data; // user
}

export async function changePasswordRequest({ currentPassword, newPassword }) {
  const { data } = await axiosClient.post("/auth/change-password", {
    currentPassword,
    newPassword,
  });
  return data.message;
}

// Updates the logged-in user's own name/email.
export async function updateProfileRequest({ name, email }) {
  const { data } = await axiosClient.put("/auth/me", { name, email });
  return data.data; // updated user
}

export async function fetchPermissionsRequest() {
  const { data } = await axiosClient.get("/access-control/me/permissions");
  return data.data; // e.g. ["ACCESS.GROUPS.READ", "ACCESS.USERS.CREATE", ...] or ["*"]
}
