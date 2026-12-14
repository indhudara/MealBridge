import Cookies from "js-cookie";

export const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const apiUrl = (path) => {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_URL}/api${cleanPath}`;
};

export const getAccessToken = () => Cookies.get("jwt_token");

export const getRefreshToken = () => Cookies.get("refresh_token");

export const saveTokens = (access, refresh) => {
  if (access) Cookies.set("jwt_token", access);
  if (refresh) Cookies.set("refresh_token", refresh);
};

export const clearTokens = () => {
  Cookies.remove("jwt_token");
  Cookies.remove("refresh_token");
};

let refreshPromise = null;

const refreshAccessToken = async () => {
  const refresh = getRefreshToken();

  if (!refresh) {
    throw new Error("Refresh token missing");
  }

  if (!refreshPromise) {
    refreshPromise = fetch(apiUrl("/users/token/refresh/"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh }),
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.access) {
          throw new Error("Token refresh failed");
        }

        saveTokens(data.access, data.refresh);
        return data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

const parseResponse = async (response) => {
  if (response.status === 204 || response.status === 205) {
    return null;
  }

  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export const apiFetch = async (path, options = {}, retry = true) => {
  const url = path.startsWith("http") ? path : apiUrl(path);

  const headers = new Headers(options.headers || {});
  const token = getAccessToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let body = options.body;

  if (
    body &&
    typeof body === "object" &&
    !(body instanceof FormData) &&
    !(body instanceof Blob)
  ) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  if (
    body &&
    !(body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    body,
  });

  const isAuthEndpoint =
    url.includes("/users/login/") ||
    url.includes("/users/register/") ||
    url.includes("/users/logout/") ||
    url.includes("/users/token/refresh/");

  if (response.status === 401 && retry && !isAuthEndpoint) {
    try {
      const newAccessToken = await refreshAccessToken();

      const retryHeaders = new Headers(headers);
      retryHeaders.set("Authorization", `Bearer ${newAccessToken}`);

      return apiFetch(
        path,
        {
          ...options,
          headers: retryHeaders,
        },
        false
      );
    } catch (error) {
      clearTokens();
      window.dispatchEvent(new Event("auth:expired"));
      throw error;
    }
  }

  const data = await parseResponse(response);

  if (!response.ok) {
    const error = new Error(
      data?.detail ||
        data?.message ||
        "Something went wrong"
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
};