import { Product } from "../model/Product.js";
import { productApi } from "../services/productApi.js";

let productList = [];
let productModalInstance = null;

// DOM Elements
const adminTableBodyEl = document.getElementById("adminTableBody");
const searchInputEl = document.getElementById("searchInput");
const sortPriceSelectEl = document.getElementById("sortPriceSelect");
const productFormEl = document.getElementById("productForm");
const modalTitleEl = document.getElementById("modalTitle");
const submitBtnEl = document.getElementById("submitBtn");

const fields = [
  "name",
  "price",
  "type",
  "screen",
  "backCamera",
  "frontCamera",
  "img",
  "desc",
];

// Xóa thông báo lỗi validation
function clearValidationErrors() {
  fields.forEach((field) => {
    const inputEl = document.getElementById(field);
    const errEl = document.getElementById(`err-${field}`);
    inputEl.classList.remove("border-red-500");
    errEl.textContent = "";
    errEl.classList.add("hidden");
  });
}

function setFieldError(field, message) {
  const inputEl = document.getElementById(field);
  const errEl = document.getElementById(`err-${field}`);
  inputEl.classList.add("border-red-500");
  errEl.textContent = message;
  errEl.classList.remove("hidden");
}

// Kiểm tra validation form
function validateForm(data) {
  clearValidationErrors();
  let isValid = true;

  if (!data.name.trim()) {
    setFieldError("name", "Tên sản phẩm không được để trống.");
    isValid = false;
  }

  if (
    data.price === "" ||
    isNaN(Number(data.price)) ||
    Number(data.price) <= 0
  ) {
    setFieldError("price", "Giá sản phẩm phải là số lớn hơn 0.");
    isValid = false;
  }

  if (!data.type) {
    setFieldError("type", "Vui lòng chọn loại sản phẩm (iphone hoặc samsung).");
    isValid = false;
  }

  if (!data.screen.trim()) {
    setFieldError("screen", "Thông số màn hình không được để trống.");
    isValid = false;
  }

  if (!data.backCamera.trim()) {
    setFieldError("backCamera", "Thông số camera sau không được để trống.");
    isValid = false;
  }

  if (!data.frontCamera.trim()) {
    setFieldError("frontCamera", "Thông số camera trước không được để trống.");
    isValid = false;
  }

  if (!data.img.trim()) {
    setFieldError("img", "Đường dẫn hình ảnh không được để trống.");
    isValid = false;
  } else if (!/^(https?:\/\/|\.\.?\/|\/).+/i.test(data.img.trim())) {
    setFieldError(
      "img",
      "Link ảnh phải là URL (http://, https://) hoặc đường dẫn tương đối (../../asset/img/...).",
    );
    isValid = false;
  }

  if (!data.desc.trim()) {
    setFieldError("desc", "Mô tả sản phẩm không được để trống.");
    isValid = false;
  }

  return isValid;
}

// Kết hợp tìm kiếm theo tên và sắp xếp theo giá
function getFilteredAndSortedProducts() {
  const keyword = searchInputEl.value.trim().toLowerCase();
  const sortOrder = sortPriceSelectEl.value;

  let result = productList.filter((item) =>
    (item.name || "").toLowerCase().includes(keyword),
  );

  if (sortOrder === "asc") {
    result = [...result].sort((a, b) => a.price - b.price);
  } else if (sortOrder === "desc") {
    result = [...result].sort((a, b) => b.price - a.price);
  }

  return result;
}

// Render bảng quản trị
function renderAdminTable() {
  const displayList = getFilteredAndSortedProducts();

  if (!displayList.length) {
    adminTableBodyEl.innerHTML = `
            <tr>
                <td colspan="8" class="px-4 py-8 text-center text-gray-500">
                    Không có sản phẩm nào phù hợp.
                </td>
            </tr>
        `;
    return;
  }

  adminTableBodyEl.innerHTML = displayList
    .map(
      (item) => `
            <tr class="hover:bg-gray-50">
                <td class="px-4 py-3 font-medium text-gray-900">${item.id}</td>
                <td class="px-4 py-3">
                    <img src="${item.img}" alt="${item.name}"
                        onerror="this.src='https://placehold.co/60x60?text=No+Img'"
                        class="w-12 h-12 object-contain rounded border bg-white p-1" />
                </td>
                <td class="px-4 py-3 font-semibold text-gray-900">${item.name}</td>
                <td class="px-4 py-3 font-bold text-blue-700">$${item.price.toLocaleString()}</td>
                <td class="px-4 py-3">
                    <span class="text-xs font-semibold uppercase px-2.5 py-0.5 rounded ${
                      (item.type || "").toLowerCase() === "iphone"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-indigo-100 text-indigo-800"
                    }">
                        ${item.type}
                    </span>
                </td>
                <td class="px-4 py-3 text-xs text-gray-600 space-y-0.5">
                    <div><b>Màn hình:</b> ${item.screen}</div>
                    <div><b>Cam sau:</b> ${item.backCamera}</div>
                    <div><b>Cam trước:</b> ${item.frontCamera}</div>
                </td>
                <td class="px-4 py-3 text-xs text-gray-600 max-w-xs">${item.desc}</td>
                <td class="px-4 py-3 text-center">
                    <div class="inline-flex items-center gap-2">
                        <button type="button" data-edit-id="${item.id}"
                            class="inline-flex items-center gap-1.5 text-amber-700 bg-amber-100 hover:bg-amber-200 font-medium rounded-lg text-xs px-3 py-1.5 transition">
                            <i class="fa-solid fa-pen-to-square"></i>
                            <span>Sửa</span>
                        </button>
                        <button type="button" data-delete-id="${item.id}"
                            class="inline-flex items-center gap-1.5 text-red-700 bg-red-100 hover:bg-red-200 font-medium rounded-lg text-xs px-3 py-1.5 transition">
                            <i class="fa-solid fa-trash-can"></i>
                            <span>Xóa</span>
                        </button>
                    </div>
                </td>
            </tr>
        `,
    )
    .join("");
}

// Tải lại danh sách từ API
async function fetchProducts() {
  adminTableBodyEl.innerHTML = `
        <tr>
            <td colspan="8" class="px-4 py-8 text-center text-gray-500">Đang tải dữ liệu...</td>
        </tr>
    `;
  try {
    const res = await productApi.getAll();
    productList = res.data.map((item) => new Product(item));
    renderAdminTable();
  } catch (error) {
    console.error("Lỗi lấy danh sách:", error);
    adminTableBodyEl.innerHTML = `
            <tr>
                <td colspan="8" class="px-4 py-8 text-center text-red-600">
                    Lỗi kết nối MockAPI. Kiểm tra lại URL trong admin/services/productApi.js
                </td>
            </tr>
        `;
  }
}

// Mở modal Thêm mới
function openCreateModal() {
  productFormEl.reset();
  document.getElementById("productId").value = "";
  clearValidationErrors();
  modalTitleEl.innerHTML = `<i class="fa-solid fa-circle-plus text-emerald-600"></i><span>Thêm sản phẩm mới</span>`;
  submitBtnEl.innerHTML = `<i class="fa-solid fa-circle-plus"></i><span>Thêm sản phẩm</span>`;
  productModalInstance?.show();
}

// Mở modal Chỉnh sửa
function openEditModal(id) {
  const product = productList.find((item) => String(item.id) === String(id));
  if (!product) return;

  clearValidationErrors();
  document.getElementById("productId").value = product.id;
  document.getElementById("name").value = product.name;
  document.getElementById("price").value = product.price;
  document.getElementById("type").value = (product.type || "").toLowerCase();
  document.getElementById("screen").value = product.screen;
  document.getElementById("backCamera").value = product.backCamera;
  document.getElementById("frontCamera").value = product.frontCamera;
  document.getElementById("img").value = product.img;
  document.getElementById("desc").value = product.desc;

  modalTitleEl.innerHTML = `<i class="fa-solid fa-pen-to-square text-amber-600"></i><span>Cập nhật sản phẩm #${product.id}</span>`;
  submitBtnEl.innerHTML = `<i class="fa-solid fa-floppy-disk"></i><span>Cập nhật</span>`;
  productModalInstance?.show();
}

// Xử lý Submit Thêm / Cập nhật
async function handleFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById("productId").value;
  const rawData = {
    name: document.getElementById("name").value.trim(),
    price: document.getElementById("price").value.trim(),
    type: document.getElementById("type").value.trim(),
    screen: document.getElementById("screen").value.trim(),
    backCamera: document.getElementById("backCamera").value.trim(),
    frontCamera: document.getElementById("frontCamera").value.trim(),
    img: document.getElementById("img").value.trim(),
    desc: document.getElementById("desc").value.trim(),
  };

  if (!validateForm(rawData)) return;

  const payload = new Product({ ...rawData, id });
  submitBtnEl.disabled = true;

  try {
    if (id) {
      await productApi.update(id, payload);
    } else {
      const { id: _unusedId, ...createPayload } = payload;
      await productApi.create(createPayload);
    }
    productModalInstance?.hide();
    await fetchProducts();
  } catch (error) {
    console.error("Lỗi lưu sản phẩm:", error);
    alert("Có lỗi xảy ra khi lưu sản phẩm lên MockAPI.");
  } finally {
    submitBtnEl.disabled = false;
  }
}

// Xóa sản phẩm
async function handleDeleteProduct(id) {
  const confirmed = confirm("Bạn có chắc chắn muốn xóa sản phẩm này không?");
  if (!confirmed) return;

  try {
    await productApi.remove(id);
    await fetchProducts();
  } catch (error) {
    console.error("Lỗi xóa sản phẩm:", error);
    alert("Không thể xóa sản phẩm.");
  }
}

// Khởi tạo trang Admin
function init() {
  const modalEl = document.getElementById("productModal");
  if (modalEl && window.Modal) {
    productModalInstance = new window.Modal(modalEl, { backdrop: "static" });
    document
      .getElementById("openAddModalBtn")
      .addEventListener("click", openCreateModal);
    document
      .getElementById("closeModalIconBtn")
      .addEventListener("click", () => productModalInstance.hide());
    document
      .getElementById("cancelModalBtn")
      .addEventListener("click", () => productModalInstance.hide());
  }

  productFormEl.addEventListener("submit", handleFormSubmit);
  searchInputEl.addEventListener("input", renderAdminTable);
  sortPriceSelectEl.addEventListener("change", renderAdminTable);

  adminTableBodyEl.addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit-id]");
    const delBtn = e.target.closest("[data-delete-id]");

    if (editBtn) openEditModal(editBtn.dataset.editId);
    if (delBtn) handleDeleteProduct(delBtn.dataset.deleteId);
  });

  fetchProducts();
}

init();
