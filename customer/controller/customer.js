import { Product } from "../model/Product.js";
import { CartItem } from "../model/CartItem.js";
import { productApi } from "../services/productApi.js";

const CART_STORAGE_KEY = "PHONESTORE_CART";

let productList = [];
let cart = [];
let cartDrawerInstance = null;

// DOM Elements
const storeNavbarEl = document.getElementById("storeNavbar");
const productListEl = document.getElementById("productList");
const loadingStateEl = document.getElementById("loadingState");
const typeFilterEl = document.getElementById("typeFilter");
const productCountBadgeEl = document.getElementById("productCountBadge");
const footerFilterLinks = document.querySelectorAll("[data-footer-filter]");
const cartTableBodyEl = document.getElementById("cartTableBody");
const cartTotalEl = document.getElementById("cartTotal");
const cartCountEl = document.getElementById("cartCount");
const checkoutBtnEl = document.getElementById("checkoutBtn");
const toastAlertEl = document.getElementById("toastAlert");
const toastMessageEl = document.getElementById("toastMessage");

// Hiển thị thông báo nhanh
function showToast(message) {
  toastMessageEl.textContent = message;
  toastAlertEl.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toastAlertEl.classList.add("hidden");
  }, 2200);
}

// Lưu và tải giỏ hàng từ localStorage
function saveCartToStorage() {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      cart = [];
      return;
    }
    const parsed = JSON.parse(raw);
    cart = parsed.map((item) => new CartItem(item, item.quantity));
  } catch (error) {
    console.error("Lỗi đọc localStorage:", error);
    cart = [];
  }
}

// Render danh sách sản phẩm ra thẻ <div>
function renderProducts(list) {
  if (productCountBadgeEl) {
    productCountBadgeEl.textContent = `${list.length} sản phẩm`;
  }

  if (!list.length) {
    productListEl.innerHTML = `
            <div class="col-span-full text-center py-12 text-gray-500">
                Không tìm thấy sản phẩm nào phù hợp.
            </div>
        `;
    return;
  }

  productListEl.innerHTML = list
    .map(
      (product) => `
            <div class="ps-product-card">
                <div class="ps-product-card__media">
                    <img src="${product.img}" alt="${product.name}"
                        onerror="this.src='https://placehold.co/300x300?text=No+Image'" />
                    <span class="absolute top-3 left-3 text-xs font-semibold uppercase px-2.5 py-0.5 rounded ${
                      (product.type || "").toLowerCase() === "iphone"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-indigo-100 text-indigo-800"
                    }">
                        ${product.type}
                    </span>
                </div>

                <div class="ps-product-card__details">
                    <div class="ps-product-card__head">
                        <h3 class="text-base font-bold text-gray-900 line-clamp-1">${product.name}</h3>
                        <span class="text-base font-extrabold text-blue-700 shrink-0">$${product.price.toLocaleString()}</span>
                    </div>

                    <div class="ps-product-card__extra">
                        <div class="space-y-1.5">
                            <div class="ps-product-card__desc-wrap">
                                <p class="ps-product-card__desc text-xs text-gray-500 line-clamp-2">${product.desc}</p>
                                <button type="button" data-toggle-desc="${product.id}" class="ps-product-card__more-btn hidden">
                                    <span>Xem thêm</span>
                                    <i class="fa-solid fa-chevron-down text-[10px]"></i>
                                </button>
                            </div>
                            <ul class="text-xs text-gray-600 space-y-1 pt-2 border-t border-gray-100">
                                <li class="ps-product-card__spec line-clamp-1"><span class="font-medium text-gray-800">Màn hình:</span> ${product.screen}</li>
                                <li class="ps-product-card__spec line-clamp-1"><span class="font-medium text-gray-800">Camera sau:</span> ${product.backCamera}</li>
                                <li class="ps-product-card__spec line-clamp-1"><span class="font-medium text-gray-800">Camera trước:</span> ${product.frontCamera}</li>
                            </ul>
                        </div>

                        <button type="button" data-add-id="${product.id}"
                            class="w-full inline-flex items-center justify-center gap-2 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-4 py-2.5 transition">
                            <i class="fa-solid fa-cart-plus"></i>
                            <span>Thêm vào giỏ hàng</span>
                        </button>
                    </div>
                </div>
            </div>
        `,
    )
    .join("");

  requestAnimationFrame(updateDescOverflowButtons);
}

// Kiểm tra mô tả dài vượt quá 2 dòng để tự hiện nút "Xem thêm"
function updateDescOverflowButtons() {
  const cards = productListEl.querySelectorAll(".ps-product-card");
  cards.forEach((card) => {
    const descEl = card.querySelector(".ps-product-card__desc");
    const toggleBtn = card.querySelector("[data-toggle-desc]");
    if (!descEl || !toggleBtn) return;

    if (card.classList.contains("is-expanded")) {
      toggleBtn.classList.remove("hidden");
      card.classList.add("has-more");
      return;
    }

    const isOverflowing = descEl.scrollHeight > descEl.clientHeight + 1;
    toggleBtn.classList.toggle("hidden", !isOverflowing);
    card.classList.toggle("has-more", isOverflowing);
  });
}

// Mở rộng / thu gọn khung thẻ sản phẩm khi bấm "Xem thêm" / "Thu gọn"
function toggleCardDescription(toggleBtn) {
  const card = toggleBtn.closest(".ps-product-card");
  if (!card) return;

  const detailsEl = card.querySelector(".ps-product-card__details");
  const descEl = card.querySelector(".ps-product-card__desc");
  const specItems = card.querySelectorAll(".ps-product-card__spec");
  const isTouchLayout = window.matchMedia(
    "(hover: none), (max-width: 640px)",
  ).matches;
  const isExpanding = !card.classList.contains("is-expanded");

  if (isExpanding) {
    const startCardHeight = card.offsetHeight;
    const startDetailsHeight = detailsEl.offsetHeight;

    card.classList.add("is-expanded");
    descEl.classList.remove("line-clamp-2");
    specItems.forEach((li) => li.classList.remove("line-clamp-1"));
    toggleBtn.innerHTML =
      '<span>Thu gọn</span> <i class="fa-solid fa-chevron-up text-[10px]"></i>';

    if (!isTouchLayout) {
      detailsEl.style.transition = "none";
      detailsEl.style.height = "auto";
      const fullDetailsHeight = Math.max(238, detailsEl.offsetHeight);
      detailsEl.style.height = `${startDetailsHeight}px`;
      card.style.height = `${startCardHeight}px`;

      void card.offsetHeight;

      detailsEl.style.transition = "";
      detailsEl.style.height = `${fullDetailsHeight}px`;
      card.style.height = `${204 + fullDetailsHeight}px`;
    }
  } else {
    card.classList.remove("is-expanded");
    descEl.classList.add("line-clamp-2");
    specItems.forEach((li) => li.classList.add("line-clamp-1"));
    toggleBtn.innerHTML =
      '<span>Xem thêm</span> <i class="fa-solid fa-chevron-down text-[10px]"></i>';
    toggleBtn.blur();

    card.style.height = "";
    detailsEl.style.height = "";
  }
}

// Lọc sản phẩm theo dropdown (iphone / samsung / all)
function handleFilterChange() {
  const selectedType = typeFilterEl.value.toLowerCase();

  if (selectedType === "all") {
    renderProducts(productList);
    return;
  }

  const filtered = productList.filter(
    (item) => (item.type || "").toLowerCase() === selectedType,
  );
  renderProducts(filtered);
}

// Thêm sản phẩm vào giỏ hàng
function addToCart(productId) {
  const foundProduct = productList.find(
    (p) => String(p.id) === String(productId),
  );
  if (!foundProduct) return;

  const existingItem = cart.find(
    (item) => String(item.id) === String(productId),
  );
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push(new CartItem(foundProduct, 1));
  }

  saveCartToStorage();
  renderCart();
  showToast(`Đã thêm "${foundProduct.name}" vào giỏ hàng`);
}

// Tăng / giảm số lượng sản phẩm trong giỏ
function updateCartQuantity(productId, delta) {
  const index = cart.findIndex((item) => String(item.id) === String(productId));
  if (index === -1) return;

  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  saveCartToStorage();
  renderCart();
}

// Xóa sản phẩm khỏi giỏ
function removeCartItem(productId) {
  cart = cart.filter((item) => String(item.id) !== String(productId));
  saveCartToStorage();
  renderCart();
}

// In giỏ hàng ra bảng <tr> và tính tổng tiền
function renderCart() {
  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCountEl.textContent = totalQuantity;

  if (!cart.length) {
    cartTableBodyEl.innerHTML = `
            <tr>
                <td colspan="4" class="py-8 text-center text-gray-500">
                    Giỏ hàng đang trống.
                </td>
            </tr>
        `;
    cartTotalEl.textContent = "$0";
    return;
  }

  let grandTotal = 0;

  cartTableBodyEl.innerHTML = cart
    .map((item) => {
      const itemTotal = item.getTotal();
      grandTotal += itemTotal;

      return `
                <tr>
                    <td class="px-2 py-3">
                        <div class="flex items-center gap-2">
                            <img src="${item.img}" alt="${item.name}"
                                onerror="this.src='https://placehold.co/60x60?text=Img'"
                                class="w-10 h-10 object-contain rounded border p-0.5" />
                            <div>
                                <div class="font-semibold text-gray-900 text-xs sm:text-sm">${item.name}</div>
                                <div class="text-xs text-gray-500">$${item.price.toLocaleString()}</div>
                            </div>
                        </div>
                    </td>
                    <td class="px-2 py-3">
                        <div class="flex items-center justify-center gap-1.5">
                            <button type="button" data-dec-id="${item.id}"
                                class="w-6 h-6 rounded bg-gray-200 hover:bg-gray-300 font-bold text-gray-700">-</button>
                            <span class="w-6 text-center font-medium">${item.quantity}</span>
                            <button type="button" data-inc-id="${item.id}"
                                class="w-6 h-6 rounded bg-gray-200 hover:bg-gray-300 font-bold text-gray-700">+</button>
                        </div>
                    </td>
                    <td class="px-2 py-3 text-right font-semibold text-gray-900">
                        $${itemTotal.toLocaleString()}
                    </td>
                    <td class="px-2 py-3 text-center">
                        <button type="button" data-del-id="${item.id}"
                            class="inline-flex items-center gap-1 text-red-600 hover:text-red-800 font-medium text-xs px-2 py-1 rounded hover:bg-red-50">
                            <i class="fa-solid fa-trash-can"></i>
                            <span>Xóa</span>
                        </button>
                    </td>
                </tr>
            `;
    })
    .join("");

  cartTotalEl.textContent = `$${grandTotal.toLocaleString()}`;
}

// Thanh toán -> xóa sạch giỏ hàng
function handleCheckout() {
  if (!cart.length) {
    showToast("Giỏ hàng đang trống!");
    return;
  }
  cart = [];
  saveCartToStorage();
  renderCart();
  if (cartDrawerInstance) {
    cartDrawerInstance.hide();
  }
  showToast("Thanh toán thành công! Cảm ơn bạn đã mua hàng.");
}

// Hiệu ứng chuyển màu header mượt khi cuộn trang qua banner
function handleNavbarScroll() {
  if (!storeNavbarEl) return;
  storeNavbarEl.classList.toggle("is-scrolled", window.scrollY > 80);
}

// Khởi tạo ứng dụng
async function init() {
  handleNavbarScroll();
  window.addEventListener("scroll", handleNavbarScroll, { passive: true });

  // Khởi tạo Drawer Flowbite bằng JS để chủ động đóng/mở
  const drawerEl = document.getElementById("cartDrawer");
  if (drawerEl && window.Drawer) {
    cartDrawerInstance = new window.Drawer(drawerEl, { placement: "right" });
    document
      .getElementById("openCartBtn")
      .addEventListener("click", () => cartDrawerInstance.show());
    document
      .getElementById("closeCartBtn")
      .addEventListener("click", () => cartDrawerInstance.hide());
  }

  loadCartFromStorage();
  renderCart();

  // Sự kiện lọc, thêm giỏ hàng, thao tác trong giỏ, thanh toán
  typeFilterEl.addEventListener("change", handleFilterChange);

  footerFilterLinks.forEach((link) => {
    link.addEventListener("click", () => {
      typeFilterEl.value = link.dataset.footerFilter;
      handleFilterChange();
    });
  });

  productListEl.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest("[data-toggle-desc]");
    if (toggleBtn) {
      toggleCardDescription(toggleBtn);
      return;
    }

    const addBtn = e.target.closest("[data-add-id]");
    if (addBtn) {
      addToCart(addBtn.dataset.addId);
    }
  });

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(updateDescOverflowButtons, 150);
  });

  cartTableBodyEl.addEventListener("click", (e) => {
    const decBtn = e.target.closest("[data-dec-id]");
    const incBtn = e.target.closest("[data-inc-id]");
    const delBtn = e.target.closest("[data-del-id]");

    if (decBtn) updateCartQuantity(decBtn.dataset.decId, -1);
    if (incBtn) updateCartQuantity(incBtn.dataset.incId, 1);
    if (delBtn) removeCartItem(delBtn.dataset.delId);
  });

  checkoutBtnEl.addEventListener("click", handleCheckout);

  // Gọi API lấy danh sách sản phẩm
  try {
    const response = await productApi.getAll();
    productList = response.data.map((item) => new Product(item));
    loadingStateEl.classList.add("hidden");
    renderProducts(productList);
  } catch (error) {
    console.error("Lỗi tải danh sách sản phẩm:", error);
    loadingStateEl.textContent =
      "Không thể tải dữ liệu từ MockAPI. Hãy kiểm tra lại đường dẫn API_URL trong customer/services/productApi.js.";
    loadingStateEl.classList.replace("text-gray-500", "text-red-600");
  }
}

init();
