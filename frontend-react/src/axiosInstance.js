import axios from "axios";

const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
const baseURL = rawBaseUrl.replace(/\/+$/, "");

const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
axiosInstance.interceptors.request.use(
  function (config) {
    const accessToken = localStorage.getItem("accessToken");
    if (accessToken) {
      config.headers["Authorization"] = `Bearer ${accessToken}`;
    }
    return config;
  },
  function (error) {
    return Promise.reject(error);
  }
);

// Response interceptor
axiosInstance.interceptors.response.use(
  function (response) {
    return response;
  },
  async function (error) {
    if (!error.response) {
      console.error("Network error or backend server is offline:", error);
      return Promise.reject(error);
    }

    const originalRequest = error.config;

    if (error.response.status === 429) {
      const retryAfterRaw = error.response.headers?.["retry-after"];
      const retryAfterSeconds = retryAfterRaw ? Number(retryAfterRaw) : null;
      const waitHint =
        retryAfterSeconds && !Number.isNaN(retryAfterSeconds)
          ? ` Please wait ~${retryAfterSeconds}s and try again.`
          : " Please wait a moment and try again.";

      error.userMessage = `Rate limit reached.${waitHint}`;
      error.retryAfterSeconds =
        retryAfterSeconds && !Number.isNaN(retryAfterSeconds)
          ? retryAfterSeconds
          : null;

      return Promise.reject(error);
    }

    if (error.response.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem("refreshToken");

      if (!refreshToken) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(`${baseURL}/token/refresh/`, {
          refresh: refreshToken,
        });
        const newAccessToken = response.data.access;
        localStorage.setItem("accessToken", newAccessToken);
        originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;