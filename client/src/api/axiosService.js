import axiosInstance from "./axiosInstance";

// Common API function: every request in the app goes through this
const commonAPI = async (method, url, data = {}) => {
  const config = { method, url, data };
  const response = await axiosInstance(config);
  return response.data;
};

export default commonAPI;
