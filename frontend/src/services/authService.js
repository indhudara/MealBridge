import { apiFetch } from "../api";

export const loginUser = (credentials) => {
  return apiFetch("/users/login/", {
    method: "POST",
    body: credentials,
  });
};

export const registerUser = (userData) => {
  return apiFetch("/users/register/", {
    method: "POST",
    body: userData,
  });
};

export const logoutUser = (refreshToken) => {
  return apiFetch("/users/logout/", {
    method: "POST",
    body: {
      refresh: refreshToken,
    },
  });
};