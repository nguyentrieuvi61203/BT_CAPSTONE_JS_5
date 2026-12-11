const API_URL = "https://6b1b9e8911ecea21e8b73d29.mockapi.io/api/Project_JS";

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const productApi = {
  getAll() {
    return apiClient.get("/");
  },
  getById(id) {
    return apiClient.get(`/${id}`);
  },
  create(productData) {
    return apiClient.post("/", productData);
  },
  update(id, productData) {
    return apiClient.put(`/${id}`, productData);
  },
  remove(id) {
    return apiClient.delete(`/${id}`);
  },
};
