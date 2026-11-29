const demoSessionKey = "temanbrandDemoAuthenticated";
const demoAccountsKey = "temanbrandDemoAccounts";
const pendingRememberKey = "temanbrandPendingRemember";
const rememberedUsernameKey = "temanbrandRememberedUsername";
const isLoginPage = window.location.pathname.endsWith("/login.html") || window.location.pathname === "login.html";

if (isLoginPage && sessionStorage.getItem(demoSessionKey) === "true") {
  window.location.replace("index.html");
} else if (!isLoginPage && sessionStorage.getItem(demoSessionKey) !== "true") {
  window.location.replace("login.html");
}

function getDemoAccounts() {
  const savedAccounts = localStorage.getItem(demoAccountsKey);
  const accounts = savedAccounts ? JSON.parse(savedAccounts) : [];
  if (!Array.isArray(accounts)) {
    throw new Error("Data akun demo tidak valid.");
  }
  return accounts;
}

async function hashPassword(password) {
  const encodedPassword = new TextEncoder().encode(password);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", encodedPassword);
  return Array.from(new Uint8Array(hashBuffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function enterWebsite(username) {
  sessionStorage.setItem(demoSessionKey, "true");
  sessionStorage.setItem(pendingRememberKey, username);
  window.location.replace("index.html");
}

const authViews = {
  choice: document.getElementById("authChoice"),
  login: document.getElementById("loginView"),
  register: document.getElementById("registerView")
};
document.querySelectorAll("[data-auth-view]").forEach((button) => {
  button.addEventListener("click", () => {
    Object.entries(authViews).forEach(([viewName, view]) => {
      view.hidden = viewName !== button.dataset.authView;
    });
  });
});

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  const loginUsernameInput = document.getElementById("loginUsername");
  loginUsernameInput.value = localStorage.getItem(rememberedUsernameKey) || "";

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const usernameOrEmail = loginUsernameInput.value.trim();
    const password = document.getElementById("loginPassword").value;
    const feedback = document.getElementById("loginFeedback");
    const account = getDemoAccounts().find((savedAccount) =>
      savedAccount.username.toLowerCase() === usernameOrEmail.toLowerCase() ||
      savedAccount.email.toLowerCase() === usernameOrEmail.toLowerCase()
    );
    if (!account || account.passwordHash !== await hashPassword(password)) {
      feedback.textContent = "Username/Gmail atau kata sandi tidak cocok. Periksa kembali atau daftar akun baru.";
      return;
    }

    enterWebsite(account.username);
  });
}

let pendingAccount = null;
let expectedOtp = "";
const signupForm = document.getElementById("signupForm");
const googleSignupBtn = document.getElementById("googleSignupBtn");
if (signupForm && googleSignupBtn) {
  googleSignupBtn.addEventListener("click", () => {
    signupForm.hidden = false;
    googleSignupBtn.hidden = true;
    document.getElementById("signupEmail").focus();
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("signupEmail").value.trim().toLowerCase();
    const username = document.getElementById("signupUsername").value.trim();
    const password = document.getElementById("signupPassword").value;
    const passwordConfirm = document.getElementById("signupPasswordConfirm").value;
    const feedback = document.getElementById("signupFeedback");
    const accounts = getDemoAccounts();

    if (password !== passwordConfirm) {
      feedback.textContent = "Kata sandi dan konfirmasi kata sandi belum sama.";
      return;
    }
    if (accounts.some((account) =>
      account.email.toLowerCase() === email || account.username.toLowerCase() === username.toLowerCase()
    )) {
      feedback.textContent = "Gmail atau username sudah terdaftar di browser ini.";
      return;
    }
    if (!window.crypto || !window.crypto.subtle) {
      feedback.textContent = "Browser ini tidak mendukung proses demo akun. Buka situs melalui HTTPS atau browser terbaru.";
      return;
    }

    pendingAccount = { email, username, passwordHash: await hashPassword(password) };
    expectedOtp = String(window.crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    document.getElementById("otpDestination").textContent = `Kode demo untuk ${email}:`;
    document.getElementById("otpDemoCode").textContent = expectedOtp;
    document.getElementById("otpInput").value = "";
    document.getElementById("otpFeedback").textContent = "";
    document.getElementById("otpModal").hidden = false;
    document.getElementById("otpInput").focus();
  });
}

const otpForm = document.getElementById("otpForm");
if (otpForm) {
  otpForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const otpInput = document.getElementById("otpInput");
    const feedback = document.getElementById("otpFeedback");
    if (!pendingAccount || otpInput.value !== expectedOtp) {
      feedback.textContent = "Kode OTP tidak sesuai. Masukkan kode demo yang ditampilkan.";
      return;
    }

    const accounts = getDemoAccounts();
    accounts.push(pendingAccount);
    try {
      localStorage.setItem(demoAccountsKey, JSON.stringify(accounts));
    } catch (error) {
      if (error instanceof DOMException && (error.name === "QuotaExceededError" || error.name === "SecurityError")) {
        feedback.textContent = "Browser tidak mengizinkan penyimpanan akun demo. Periksa pengaturan penyimpanan browser.";
        return;
      }
      throw error;
    }

    enterWebsite(pendingAccount.username);
  });
}

document.querySelectorAll("[data-logout]").forEach((button) => {
  button.addEventListener("click", () => {
    sessionStorage.removeItem(demoSessionKey);
    sessionStorage.removeItem(pendingRememberKey);
    window.location.replace("login.html");
  });
});

const rememberModal = document.getElementById("rememberModal");
if (rememberModal) {
  const pendingUsername = sessionStorage.getItem(pendingRememberKey);
  if (pendingUsername) {
    document.getElementById("rememberMessage").textContent =
      `Simpan username "${pendingUsername}" di perangkat ini agar lebih mudah login berikutnya? Kata sandi tidak disimpan.`;
    rememberModal.hidden = false;
  }

  rememberModal.querySelectorAll("[data-remember]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.remember === "save") {
        localStorage.setItem(rememberedUsernameKey, pendingUsername);
      } else {
        localStorage.removeItem(rememberedUsernameKey);
      }
      sessionStorage.removeItem(pendingRememberKey);
      rememberModal.hidden = true;
    });
  });
}

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const filterBtns = document.querySelectorAll(".filter-btn");
const productCards = document.querySelectorAll(".product-card");
const catalogGrid = document.getElementById("catalogGrid");
const catalogSearch = document.getElementById("catalogSearch");
const catalogSort = document.getElementById("catalogSort");
const catalogCount = document.getElementById("catalogCount");
const catalogEmpty = document.getElementById("catalogEmpty");
const originalCatalogOrder = Array.from(productCards);

function updateCatalog() {
  const activeFilter = document.querySelector(".filter-btn.active");
  const filterValue = activeFilter ? activeFilter.getAttribute("data-filter") : "semua";
  const searchValue = catalogSearch ? catalogSearch.value.trim().toLocaleLowerCase("id-ID") : "";
  const sortValue = catalogSort ? catalogSort.value : "featured";
  const visibleCards = [];

  productCards.forEach((card) => {
    const matchesCategory = filterValue === "semua" || card.getAttribute("data-category") === filterValue;
    const matchesSearch = !searchValue || card.textContent.toLocaleLowerCase("id-ID").includes(searchValue);
    const isVisible = matchesCategory && matchesSearch;
    card.classList.toggle("hidden", !isVisible);
    if (isVisible) visibleCards.push(card);
  });

  const sorters = {
    featured: (first, second) => originalCatalogOrder.indexOf(first) - originalCatalogOrder.indexOf(second),
    "commission-desc": (first, second) => Number(second.dataset.commission) - Number(first.dataset.commission),
    "price-asc": (first, second) => Number(first.dataset.price) - Number(second.dataset.price),
    "price-desc": (first, second) => Number(second.dataset.price) - Number(first.dataset.price)
  };
  if (catalogGrid) {
    visibleCards.sort(sorters[sortValue] || sorters.featured);
    visibleCards.forEach((card) => catalogGrid.appendChild(card));
  }
  if (catalogCount) {
    catalogCount.textContent = `Menampilkan ${visibleCards.length} dari ${productCards.length} produk`;
  }
  if (catalogEmpty) catalogEmpty.hidden = visibleCards.length > 0;
}

filterBtns.forEach((button) => {
  button.addEventListener("click", () => {
    filterBtns.forEach((filterButton) => {
      filterButton.classList.remove("active");
      filterButton.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    updateCatalog();
  });
});
if (catalogSearch) catalogSearch.addEventListener("input", updateCatalog);
if (catalogSort) catalogSort.addEventListener("change", updateCatalog);
if (catalogGrid) updateCatalog();

const peranMitraSelect = document.getElementById("peranMitra");
const produkMinatInput = document.getElementById("produkMinat");
if (peranMitraSelect && produkMinatInput) {
  const params = new URLSearchParams(window.location.search);
  const selectedProduct = params.get("produk");
  const selectedRole = params.get("peran");
  if (selectedProduct) {
    peranMitraSelect.value = "Kreator / Affiliator";
    produkMinatInput.value = selectedProduct;
  } else if (selectedRole === "brand") {
    peranMitraSelect.value = "Brand / Pemilik Produk";
  }

  const creatorFields = document.getElementById("creatorFields");
  const brandFields = document.getElementById("brandFields");
  const updatePartnerFields = () => {
    const isBrand = peranMitraSelect.value === "Brand / Pemilik Produk";
    creatorFields.hidden = isBrand;
    brandFields.hidden = !isBrand;
    creatorFields.querySelectorAll("input, select").forEach((input) => {
      input.disabled = isBrand;
      input.required = !isBrand && input.id !== "produkMinat";
    });
    brandFields.querySelectorAll("input, select").forEach((input) => {
      input.disabled = !isBrand;
      input.required = isBrand && (input.id === "namaProdukBrand" || input.id === "kategoriProdukBrand");
    });
  };
  peranMitraSelect.addEventListener("change", updatePartnerFields);
  updatePartnerFields();
}

const hitungKomisiBtn = document.getElementById("hitungKomisiBtn");
if (hitungKomisiBtn) {
  const productSelection = document.getElementById("produkPilihan");
  const hargaInput = document.getElementById("hargaProduk");
  const persenInput = document.getElementById("persenKomisi");
  const applyProductPreset = (option) => {
    if (!option || !option.dataset.price) return;
    hargaInput.value = option.dataset.price;
    persenInput.value = option.dataset.commission;
  };

  if (productSelection) {
    const productId = new URLSearchParams(window.location.search).get("produk");
    const productOption = Array.from(productSelection.options).find((option) => option.value === productId);
    if (productOption && productId !== "custom") {
      productSelection.value = productId;
      applyProductPreset(productSelection.selectedOptions[0]);
    }
    productSelection.addEventListener("change", () => {
      applyProductPreset(productSelection.selectedOptions[0]);
    });
  }

  hitungKomisiBtn.addEventListener("click", () => {
    const terjualInput = document.getElementById("jumlahTerjual");
    const feedback = document.getElementById("calcFeedback");

    if (!hargaInput.value || !persenInput.value || !terjualInput.value ||
        !hargaInput.checkValidity() || !persenInput.checkValidity() || !terjualInput.checkValidity()) {
      feedback.textContent = "Isi semua nilai dengan angka yang sesuai batas yang tersedia.";
      return;
    }
    feedback.textContent = "";

    const harga = Number(hargaInput.value);
    const persen = Number(persenInput.value);
    const terjual = Number(terjualInput.value);
    const komisiPerItem = Math.round(harga * (persen / 100));
    const formatRupiah = (nilai) => `Rp ${nilai.toLocaleString("id-ID")}`;

    document.getElementById("komisiSatuan").textContent = formatRupiah(komisiPerItem);
    document.getElementById("totalOmzet").textContent = formatRupiah(harga * terjual);
    document.getElementById("totalKomisi").textContent = formatRupiah(komisiPerItem * terjual);
    document.getElementById("komisiTigaBulan").textContent = formatRupiah(komisiPerItem * terjual * 3);
  });
}

const partnerForm = document.getElementById("partnerForm");
if (partnerForm) {
  partnerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const nama = document.getElementById("namaMitra").value.trim();
    const peran = peranMitraSelect.value;
    const formFeedback = document.getElementById("formFeedback");
    const reference = `TB-DEMO-${Date.now().toString(36).toUpperCase()}`;
    formFeedback.textContent = `Simulasi pengajuan selesai untuk ${nama} (${peran}).`;
    document.getElementById("receiptMessage").textContent =
      `Referensi demo: ${reference}. Data tidak dikirim dan belum diterima tim TemanBrand.`;
    document.getElementById("applicationReceipt").hidden = false;
    partnerForm.reset();
    peranMitraSelect.dispatchEvent(new Event("change"));
  });
}
