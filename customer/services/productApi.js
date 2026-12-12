const API_URL = "https://6b1cfc407373e3cd83ecd806.mockapi.io/Products";

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const productApi = {
  getAll() {
    return apiClient.get("");
  },
  getById(id) {
    return apiClient.get(`/${id}`);
  },
  create(productData) {
    return apiClient.post("", productData);
  },
  update(id, productData) {
    return apiClient.put(`/${id}`, productData);
  },
  remove(id) {
    return apiClient.delete(`/${id}`);
  },
};
