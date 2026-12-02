document.addEventListener("DOMContentLoaded", async function () {
  
  // GİRİŞ VE İLK KURULUM
  async function initializeAuthentication() {
    const loginScreen = document.getElementById("login-screen");
    const setupScreen = document.getElementById("setup-screen");

    const showLogin = () => {
      if (loginScreen) loginScreen.hidden = false;
      if (setupScreen) setupScreen.hidden = true;
    };

    const showSetup = () => {
      if (loginScreen) loginScreen.hidden = true;
      if (setupScreen) setupScreen.hidden = false;
    };

    const showApp = () => {
      if (loginScreen) loginScreen.hidden = true;
      if (setupScreen) setupScreen.hidden = true;
    };

    try {
      const statusResponse = await fetch("/api/setup-status");
      if (!statusResponse.ok) throw new Error("Sunucuya ulaşılamadı.");

      const status = await statusResponse.json();

      if (status.setupRequired) {
        showSetup();
      } else {
        const meResponse = await fetch("/api/me", {
          credentials: "include"
        });

        if (meResponse.ok) {
          const me = await meResponse.json();

          if (me.success) {
            showApp();
            return true;
          }
        }

        showLogin();
      }
    } catch (error) {
      alert("Sunucu bağlantısı kurulamadı: " + error.message);
      showLogin();
      return false;
    }

    const loginForm = document.getElementById("login-form");
    const setupForm = document.getElementById("setup-form");

    if (loginForm) {
      loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document.getElementById("login-username").value.trim();
        const password = document.getElementById("login-password").value;
        const errorBox = document.getElementById("login-error");

        try {
          const response = await fetch("/api/login", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
          });

          const result = await response.json();

          if (!response.ok || !result.success) {
            if (errorBox) errorBox.textContent = result.error || "Giriş başarısız.";
            return;
          }

          location.reload();
        } catch (error) {
          if (errorBox) errorBox.textContent = "Sunucu bağlantısı kurulamadı.";
        }
      });
    }

    if (setupForm) {
      setupForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const errorBox = document.getElementById("setup-error");

        const data = {
          companyName: document.getElementById("setup-company").value.trim(),
          fullName: document.getElementById("setup-fullname").value.trim(),
          username: document.getElementById("setup-username").value.trim(),
          password: document.getElementById("setup-password").value,
          setupKey: document.getElementById("setup-key").value
        };

        try {
          const response = await fetch("/api/setup", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
          });

          const result = await response.json();

          if (!response.ok || !result.success) {
            if (errorBox) errorBox.textContent = result.error || "Kurulum başarısız.";
            return;
          }

          location.reload();
        } catch (error) {
          if (errorBox) errorBox.textContent = "Sunucu bağlantısı kurulamadı.";
        }
      });
    }

    return false;
  }

  const isAuthenticated = await initializeAuthentication();
  if (!isAuthenticated) return;

  const menuButtons = document.querySelectorAll(".menu-item[data-page]");
  const pages = document.querySelectorAll(".page");

  const quoteForm = document.getElementById("quote-form");
  const quoteList = document.getElementById("quote-list");
  const quoteDetail = document.getElementById("quote-detail");
  const detailContent = document.getElementById("quote-detail-content");

  const newQuoteButton = document.getElementById("new-quote");
  const closeQuoteButton = document.getElementById("close-quote");
  const cancelQuoteButton = document.getElementById("cancel-quote");
  const addRowButton = document.getElementById("add-quote-row");
  const itemsContainer = document.getElementById("quote-items");
  const saveQuoteButton = document.getElementById("save-quote");

  const customerForm = document.getElementById("customer-form");
  const customerFormCard = document.getElementById("customer-form-card");
  const customerList = document.getElementById("customer-list");
  const customerSearch = document.getElementById("customer-search");
  const customerOptions = document.getElementById("customer-options");
  const addCustomerButton = document.getElementById("add-customer-button");
  const cancelCustomerButton = document.getElementById("cancel-customer");
  const cancelCustomerFormButton = document.getElementById("cancel-customer-form");
  let customers = [];
  let editingCustomerId = null;

  const backToQuotesButton = document.getElementById("back-to-quotes");
  const editDetailButton = document.getElementById("quote-edit");
  const printButton = document.getElementById("quote-print");
  const whatsappButton = document.getElementById("quote-whatsapp");

  const companyForm = document.getElementById("company-settings-form");
  const companyLogoInput = document.getElementById("company-logo-input");
  const companyLogoImage = document.getElementById("company-logo-image");
  const companyLogoPlaceholder = document.getElementById("company-logo-placeholder");
  const removeCompanyLogoButton = document.getElementById("remove-company-logo");

  const money = new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY"
  });

  const statuses = [
    "Beklemede",
    "Görüşülüyor",
    "Onaylandı",
    "Reddedildi",
    "Tamamlandı"
  ];

  let quotes = [];
  let editingQuoteId = null;
  let currentDetailQuoteId = null;

  let company = {
    name: "Lider Grup",
    phone: "",
    email: "",
    website: "",
    address: "",
    taxOffice: "",
    taxNumber: "",
    logo: ""
  };

  // KAYITLARI YÜKLE
  try {
    const stored = JSON.parse(
      localStorage.getItem("liderteklif_quotes")
    );

    quotes = Array.isArray(stored) ? stored : [];
  } catch (error) {
    quotes = [];
  }

  // MÜŞTERİ KAYITLARINI YÜKLE
  try {
    const storedCustomers = JSON.parse(
      localStorage.getItem("liderteklif_customers")
    );
    customers = Array.isArray(storedCustomers) ? storedCustomers : [];
  } catch (error) {
    customers = [];
  }

  // FİRMA BİLGİLERİNİ YÜKLE
  try {
    const storedCompany = JSON.parse(
      localStorage.getItem("liderteklif_company")
    );

    if (storedCompany && typeof storedCompany === "object") {
      company = { ...company, ...storedCompany };
    }
  } catch (error) {
    console.warn("Firma bilgileri yüklenemedi.");
  }

  function cloneQuotes() {
    return JSON.parse(JSON.stringify(quotes));
  }

  function saveStorage() {
    try {
      localStorage.setItem(
        "liderteklif_quotes",
        JSON.stringify(quotes)
      );
      return true;
    } catch (error) {
      alert("Kayıt yapılamadı. Tarayıcı depolama alanını kontrol edin.");
      return false;
    }
  }

  function saveCompanyStorage() {
    try {
      localStorage.setItem(
        "liderteklif_company",
        JSON.stringify(company)
      );
      return true;
    } catch (error) {
      alert("Firma bilgileri kaydedilemedi. Logo boyutunu küçültüp tekrar deneyin.");
      return false;
    }
  }

  function localDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return year + "-" + month + "-" + day;
  }

  function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value + "T00:00:00");

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("tr-TR");
  }

  function formatDateTime(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("tr-TR");
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      };

      return entities[char];
    });
  }

  function showPage(pageId) {
    const target = document.getElementById(pageId);

    if (!target || !target.classList.contains("page")) return;

    pages.forEach(function (page) {
      page.classList.toggle("active", page.id === pageId);
    });

    menuButtons.forEach(function (button) {
      button.classList.toggle(
        "active",
        button.dataset.page === pageId
      );
    });

    if (pageId === "settings") {
      loadCompanyForm();
    }
    if (pageId === "customers") {
      renderCustomers();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  menuButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      showPage(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach(function (button) {
    button.addEventListener("click", function () {
      showPage(button.dataset.go);
    });
  });

  function createQuoteNumber() {
    const date = localDate().replace(/-/g, "");
    return "LT-" + date + "-" + String(Date.now()).slice(-5);
  }

  // FİRMA AYARLARI
  function loadCompanyForm() {
    const fields = {
      "company-name": company.name,
      "company-phone": company.phone,
      "company-email": company.email,
      "company-website": company.website,
      "company-address": company.address,
      "company-tax-office": company.taxOffice,
      "company-tax-number": company.taxNumber
    };

    Object.keys(fields).forEach(function (id) {
      const input = document.getElementById(id);
      if (input) input.value = fields[id] || "";
    });

    updateCompanyLogoPreview();
  }

  // LOGO ÖNİZLEME VE ÜST MENÜ
  function updateCompanyLogoPreview() {
    if (companyLogoImage && companyLogoPlaceholder) {
      if (company.logo) {
        companyLogoImage.src = company.logo;
        companyLogoImage.hidden = false;
        companyLogoPlaceholder.hidden = true;
      } else {
        companyLogoImage.removeAttribute("src");
        companyLogoImage.hidden = true;
        companyLogoPlaceholder.hidden = false;
      }
    }

    updateCompanyHeader();
  }

  // ÜST MENÜDE LOGO VEYA FİRMA ADI
  function updateCompanyHeader() {
    const headerLogo = document.getElementById("app-brand-logo-image");
    const fallback = document.getElementById("app-brand-fallback");

    if (!headerLogo || !fallback) return;

    if (company.logo) {
      headerLogo.src = company.logo;
      headerLogo.hidden = false;
      fallback.hidden = true;
    } else {
      headerLogo.removeAttribute("src");
      headerLogo.hidden = true;
      fallback.textContent = company.name || "Firma Adı";
      fallback.hidden = false;
    }
  }

  function saveCompanySettings(event) {
    event.preventDefault();

    const name = document.getElementById("company-name").value.trim();

    if (!name) {
      alert("Lütfen firma adını girin.");
      document.getElementById("company-name").focus();
      return;
    }

    const oldCompany = { ...company };

    company = {
      ...company,
      name,
      phone: document.getElementById("company-phone").value.trim(),
      email: document.getElementById("company-email").value.trim(),
      website: document.getElementById("company-website").value.trim(),
      address: document.getElementById("company-address").value.trim(),
      taxOffice: document.getElementById("company-tax-office").value.trim(),
      taxNumber: document.getElementById("company-tax-number").value.trim()
    };

    if (!saveCompanyStorage()) {
      company = oldCompany;
      return;
    }

    updateCompanyLogoPreview();

    alert("Firma bilgileriniz başarıyla kaydedildi.");
  }

  // LOGO BOYUTLANDIRMA
  function resizeCompanyLogo(file) {
    return new Promise(function (resolve, reject) {
      if (!file.type.match(/^image\/(png|jpeg|webp)$/)) {
        reject(new Error("Lütfen PNG, JPG veya WEBP formatında bir görsel seçin."));
        return;
      }

      if (file.size > 3 * 1024 * 1024) {
        reject(new Error("Logo dosyası 3 MB'dan küçük olmalıdır."));
        return;
      }

      const reader = new FileReader();

      reader.onload = function () {
        const image = new Image();

        image.onload = function () {
          const maxDimension = 500;
          const scale = Math.min(
            1,
            maxDimension / Math.max(image.width, image.height)
          );

          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));

          const context = canvas.getContext("2d");

          if (!context) {
            reject(new Error("Logo işlenemedi."));
            return;
          }

          context.drawImage(image, 0, 0, canvas.width, canvas.height);

          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };

        image.onerror = function () {
          reject(new Error("Görsel okunamadı."));
        };

        image.src = reader.result;
      };

      reader.onerror = function () {
        reject(new Error("Dosya okunamadı."));
      };

      reader.readAsDataURL(file);
    });
  }

  if (companyForm) {
    companyForm.addEventListener("submit", saveCompanySettings);
  }

  if (companyLogoInput) {
    companyLogoInput.addEventListener("change", async function () {
      const file = companyLogoInput.files && companyLogoInput.files[0];

      if (!file) return;

      try {
        const resizedLogo = await resizeCompanyLogo(file);
        const oldLogo = company.logo;

        company.logo = resizedLogo;

        if (!saveCompanyStorage()) {
          company.logo = oldLogo;
          return;
        }

        updateCompanyLogoPreview();

        alert("Firma logosu başarıyla kaydedildi.");
      } catch (error) {
        alert(error.message || "Logo yüklenirken bir hata oluştu.");
      } finally {
        companyLogoInput.value = "";
      }
    });
  }

  if (removeCompanyLogoButton) {
    removeCompanyLogoButton.addEventListener("click", function () {
      if (!company.logo) {
        alert("Kaldırılacak bir logo bulunmuyor.");
        return;
      }

      if (!confirm("Firma logosunu kaldırmak istiyor musunuz?")) return;

      const oldLogo = company.logo;
      company.logo = "";

      if (!saveCompanyStorage()) {
        company.logo = oldLogo;
        return;
      }

      updateCompanyLogoPreview();

      alert("Firma logosu kaldırıldı.");
    });
  }

  // MÜŞTERİ YÖNETİMİ
  function saveCustomersStorage() {
    try {
      localStorage.setItem("liderteklif_customers", JSON.stringify(customers));
      return true;
    } catch (error) {
      alert("Müşteri kaydedilemedi. Tarayıcı depolama alanını kontrol edin.");
      return false;
    }
  }

  function renderCustomerOptions() {
    if (!customerOptions) return;
    customerOptions.innerHTML = customers.map(function (customer) {
      return `<option value="${escapeHTML(customer.name)}"></option>`;
    }).join("");
  }

  function renderCustomers() {
    if (!customerList) return;
    renderCustomerOptions();
    const term = (customerSearch?.value || "").trim().toLocaleLowerCase("tr-TR");
    const filtered = customers.filter(function (customer) {
      return [customer.name, customer.contact, customer.phone, customer.email]
        .some(function (value) {
          return String(value || "").toLocaleLowerCase("tr-TR").includes(term);
        });
    });

    if (!filtered.length) {
      customerList.innerHTML = `<div class="empty-state"><h3>${customers.length ? "Aramanızla eşleşen müşteri bulunamadı" : "Henüz müşteri kaydı yok"}</h3><p>${customers.length ? "Farklı bir arama deneyin." : "Yeni Müşteri Ekle butonunu kullanarak ilk kaydınızı oluşturun."}</p></div>`;
      updateDashboard();
      return;
    }

    customerList.innerHTML = `<div class="card-heading"><div><h2>Müşteri Kayıtları</h2><p class="muted">${filtered.length} müşteri</p></div></div><div class="quote-records customer-records"></div>`;
    const records = customerList.querySelector(".customer-records");

    filtered.forEach(function (customer) {
      const card = document.createElement("div");
      card.className = "quote-record-card";
      const info = document.createElement("div");
      info.className = "quote-record-info";
      const title = document.createElement("strong");
      title.textContent = customer.name;
      const detail = document.createElement("p");
      detail.className = "muted";
      detail.textContent = [customer.contact, customer.phone, customer.email].filter(Boolean).join(" · ") || "Ek iletişim bilgisi yok";
      info.append(title, detail);

      const actions = document.createElement("div");
      actions.className = "quote-record-actions";
      const editButton = createActionButton("Düzenle", "customer-edit");
      const deleteButton = createActionButton("Sil", "customer-delete");
      editButton.dataset.id = customer.id;
      deleteButton.dataset.id = customer.id;
      actions.append(editButton, deleteButton);
      card.append(info, actions);
      records.appendChild(card);
    });
    updateDashboard();
  }

  function resetCustomerForm() {
    if (customerForm) customerForm.reset();
    editingCustomerId = null;
    const title = document.getElementById("customer-form-title");
    const saveButton = document.getElementById("save-customer");
    if (title) title.textContent = "Yeni Müşteri";
    if (saveButton) saveButton.textContent = "Müşteriyi Kaydet";
  }

  function openCustomerForm(customer) {
    resetCustomerForm();
    if (customer) {
      editingCustomerId = customer.id;
      document.getElementById("customer-name").value = customer.name || "";
      document.getElementById("customer-contact").value = customer.contact || "";
      document.getElementById("customer-phone").value = customer.phone || "";
      document.getElementById("customer-email").value = customer.email || "";
      document.getElementById("customer-tax-office").value = customer.taxOffice || "";
      document.getElementById("customer-tax-number").value = customer.taxNumber || "";
      document.getElementById("customer-address").value = customer.address || "";
      document.getElementById("customer-notes").value = customer.notes || "";
      document.getElementById("customer-form-title").textContent = "Müşteriyi Düzenle";
      document.getElementById("save-customer").textContent = "Değişiklikleri Kaydet";
    }
    customerFormCard.hidden = false;
    document.getElementById("customer-name").focus();
  }

  function closeCustomerForm() {
    customerFormCard.hidden = true;
    resetCustomerForm();
  }

  function saveCustomer(event) {
    event.preventDefault();
    const name = document.getElementById("customer-name").value.trim();
    if (!name) {
      alert("Lütfen firma veya müşteri adını girin.");
      document.getElementById("customer-name").focus();
      return;
    }
    const duplicate = customers.find(function (item) {
      return item.id !== editingCustomerId && item.name.trim().toLocaleLowerCase("tr-TR") === name.toLocaleLowerCase("tr-TR");
    });
    if (duplicate && !confirm("Bu isimde bir müşteri zaten kayıtlı. Yine de kaydetmek istiyor musunuz?")) return;

    const existing = customers.find(function (item) { return item.id === editingCustomerId; });
    const customer = {
      id: existing ? existing.id : "CUS-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      name,
      contact: document.getElementById("customer-contact").value.trim(),
      phone: document.getElementById("customer-phone").value.trim(),
      email: document.getElementById("customer-email").value.trim(),
      taxOffice: document.getElementById("customer-tax-office").value.trim(),
      taxNumber: document.getElementById("customer-tax-number").value.trim(),
      address: document.getElementById("customer-address").value.trim(),
      notes: document.getElementById("customer-notes").value.trim(),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const oldCustomers = JSON.parse(JSON.stringify(customers));
    if (existing) {
      customers = customers.map(function (item) { return item.id === existing.id ? customer : item; });
    } else {
      customers.unshift(customer);
    }
    if (!saveCustomersStorage()) { customers = oldCustomers; return; }

    // Müşteri bilgileri güncellendiğinde geçmiş tekliflerindeki iletişim bilgilerini de güncelle.
    quotes.forEach(function (quote) {
      if (quote.customerId === customer.id) {
        quote.customer = customer.name;
        quote.contact = customer.contact;
        quote.phone = customer.phone;
        quote.email = customer.email;
        quote.updatedAt = new Date().toISOString();
      }
    });
    saveStorage();
    closeCustomerForm();
    renderCustomers();
    alert(existing ? "Müşteri bilgileri güncellendi." : "Müşteri başarıyla kaydedildi.");
  }

  function deleteCustomer(id) {
    const customer = customers.find(function (item) { return item.id === id; });
    if (!customer) return;
    const linkedQuotes = quotes.filter(function (quote) { return quote.customerId === id; }).length;
    const message = linkedQuotes
      ? customer.name + " müşterisi " + linkedQuotes + " teklifle bağlantılı. Müşteri kaydını silerseniz teklifler korunur ancak müşteri bağlantısı kaldırılır. Devam edilsin mi?"
      : customer.name + " müşteri kaydını silmek istiyor musunuz?";
    if (!confirm(message)) return;
    const oldCustomers = JSON.parse(JSON.stringify(customers));
    const oldQuotes = cloneQuotes();
    customers = customers.filter(function (item) { return item.id !== id; });
    quotes.forEach(function (quote) { if (quote.customerId === id) quote.customerId = null; });
    if (!saveCustomersStorage() || !saveStorage()) { customers = oldCustomers; quotes = oldQuotes; return; }
    renderCustomers();
    alert("Müşteri kaydı silindi. İlgili teklifler korunmuştur.");
  }

  function fillQuoteFromCustomer() {
    const name = document.getElementById("quote-customer").value.trim().toLocaleLowerCase("tr-TR");
    const customer = customers.find(function (item) { return item.name.trim().toLocaleLowerCase("tr-TR") === name; });
    if (!customer) return;
    document.getElementById("quote-contact").value = customer.contact || "";
    document.getElementById("quote-phone").value = customer.phone || "";
    document.getElementById("quote-email").value = customer.email || "";
    document.getElementById("quote-customer").dataset.customerId = customer.id;
  }

  // TEKLİF FORMU
  function resetQuoteForm() {
    document.getElementById("quote-number").value = createQuoteNumber();
    document.getElementById("quote-date").value = localDate();
    document.getElementById("quote-customer").value = "";
    document.getElementById("quote-customer").dataset.customerId = "";
    document.getElementById("quote-contact").value = "";
    document.getElementById("quote-phone").value = "";
    document.getElementById("quote-email").value = "";
    document.getElementById("quote-project").value = "";
    document.getElementById("quote-validity").value = "15 gün";
    document.getElementById("quote-discount").value = "0";
    document.getElementById("quote-discount-type").value = "amount";
    document.getElementById("quote-payment").value = "";
    document.getElementById("quote-status").value = "Beklemede";
    document.getElementById("quote-notes").value = "";

    itemsContainer.innerHTML = "";
    addQuoteRow();
    calculateTotals();
  }

  function openQuoteForm() {
    editingQuoteId = null;
    currentDetailQuoteId = null;

    resetQuoteForm();

    quoteList.hidden = true;
    quoteDetail.hidden = true;
    quoteForm.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeQuoteForm() {
    editingQuoteId = null;

    quoteForm.hidden = true;
    quoteDetail.hidden = true;
    quoteList.hidden = false;

    renderQuotes();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addQuoteRow(item) {
    const row = document.createElement("div");
    row.className = "quote-item-row";

    row.innerHTML = `
      <div class="form-field item-description">
        <label>Ürün / Hizmet açıklaması</label>
        <input type="text" class="item-name" placeholder="Ürün veya hizmet adı">
      </div>

      <div class="form-field item-quantity">
        <label>Miktar</label>
        <input type="number" class="item-quantity-input" min="0" step="0.01" value="1">
      </div>

      <div class="form-field item-unit">
        <label>Birim</label>
        <select class="item-unit-select">
          <option>Adet</option>
          <option>Gün</option>
          <option>Saat</option>
          <option>Hafta</option>
          <option>Ay</option>
          <option>Koli</option>
          <option>Paket</option>
          <option>Kutu</option>
          <option>Set</option>
          <option>Metre</option>
          <option>Metrekare</option>
          <option>Kilogram</option>
          <option>Litre</option>
          <option>Kişi</option>
          <option>Hizmet</option>
          <option>Özel Birim</option>
        </select>
        <input type="text" class="custom-unit" placeholder="Birim adını yazın" hidden>
      </div>

      <div class="form-field item-price">
        <label>Birim fiyat (TL)</label>
        <input type="number" class="item-price-input" min="0" step="0.01" placeholder="0,00">
      </div>

      <div class="form-field item-vat">
        <label>KDV</label>
        <select class="item-vat-select">
          <option value="0">%0</option>
          <option value="1">%1</option>
          <option value="10">%10</option>
          <option value="20" selected>%20</option>
        </select>
      </div>

      <div class="form-field item-total">
        <label>Satır toplamı</label>
        <input type="text" class="item-total-value" value="0,00 TL" readonly>
      </div>

      <button type="button" class="remove-item" title="Satırı kaldır">×</button>
    `;

    itemsContainer.appendChild(row);

    if (item) {
      const unitSelect = row.querySelector(".item-unit-select");
      const customInput = row.querySelector(".custom-unit");

      const standardUnits = Array.from(unitSelect.options).map(
        function (option) {
          return option.value;
        }
      );

      if (standardUnits.includes(item.unit)) {
        unitSelect.value = item.unit;
      } else {
        unitSelect.value = "Özel Birim";
        customInput.value = item.unit || "";
        customInput.hidden = false;
      }

      row.querySelector(".item-name").value = item.name || "";
      row.querySelector(".item-quantity-input").value =
        item.quantity ?? 1;
      row.querySelector(".item-price-input").value =
        item.price ?? 0;
      row.querySelector(".item-vat-select").value =
        String(item.vat ?? 20);
    }

    calculateTotals();
  }

  function getNumber(value) {
    const number = Number(value);

    return Number.isFinite(number) && number > 0
      ? number
      : 0;
  }

  function calculateTotals() {
    let subtotal = 0;
    let vatTotal = 0;

    const rows = Array.from(
      itemsContainer.querySelectorAll(".quote-item-row")
    );

    const lineItems = rows.map(function (row) {
      const quantity = getNumber(
        row.querySelector(".item-quantity-input").value
      );

      const price = getNumber(
        row.querySelector(".item-price-input").value
      );

      const vatRate = getNumber(
        row.querySelector(".item-vat-select").value
      );

      const lineTotal = quantity * price;
      subtotal += lineTotal;

      row.querySelector(".item-total-value").value =
        money.format(lineTotal);

      return { lineTotal, vatRate };
    });

    const discountValue = getNumber(
      document.getElementById("quote-discount").value
    );

    const discountType =
      document.getElementById("quote-discount-type").value;

    let discount = discountType === "percent"
      ? subtotal * Math.min(discountValue, 100) / 100
      : discountValue;

    discount = Math.min(discount, subtotal);

    lineItems.forEach(function (item) {
      const share = subtotal > 0
        ? item.lineTotal / subtotal
        : 0;

      const discountedLine = item.lineTotal - discount * share;

      vatTotal += discountedLine * item.vatRate / 100;
    });

    const grandTotal = subtotal - discount + vatTotal;

    document.getElementById("quote-subtotal").textContent =
      money.format(subtotal);

    document.getElementById("quote-discount-total").textContent =
      money.format(discount);

    document.getElementById("quote-vat-total").textContent =
      money.format(vatTotal);

    document.getElementById("quote-grand-total").textContent =
      money.format(grandTotal);

    return { subtotal, discount, vatTotal, grandTotal };
  }

  function getQuoteItems() {
    return Array.from(
      itemsContainer.querySelectorAll(".quote-item-row")
    ).map(function (row) {
      const selectedUnit =
        row.querySelector(".item-unit-select").value;

      const customUnit =
        row.querySelector(".custom-unit").value.trim();

      return {
        name: row.querySelector(".item-name").value.trim(),
        quantity: getNumber(
          row.querySelector(".item-quantity-input").value
        ),
        unit: selectedUnit === "Özel Birim"
          ? customUnit
          : selectedUnit,
        price: getNumber(
          row.querySelector(".item-price-input").value
        ),
        vat: getNumber(
          row.querySelector(".item-vat-select").value
        )
      };
    });
  }

  // TEKLİF KAYDETME
  function saveQuote() {
    const customer =
      document.getElementById("quote-customer").value.trim();

    if (!customer) {
      alert("Lütfen müşteri veya firma adını girin.");
      document.getElementById("quote-customer").focus();
      return;
    }

    const items = getQuoteItems();

    if (
      items.length === 0 ||
      items.some(function (item) {
        return !item.name ||
          item.quantity <= 0 ||
          !item.unit;
      })
    ) {
      alert("Lütfen ürün/hizmet, miktar ve birim bilgilerini kontrol edin.");
      return;
    }

    const totals = calculateTotals();

    const discountType =
      document.getElementById("quote-discount-type").value;

    const discountValue = getNumber(
      document.getElementById("quote-discount").value
    );

    const newStatus =
      document.getElementById("quote-status").value;

    const existingIndex = quotes.findIndex(function (quote) {
      return quote.id === editingQuoteId;
    });

    const existingQuote = existingIndex >= 0
      ? quotes[existingIndex]
      : null;

    const history = existingQuote &&
      Array.isArray(existingQuote.history)
      ? [...existingQuote.history]
      : [];

    if (existingQuote && existingQuote.status !== newStatus) {
      history.push({
        status: newStatus,
        note: "Teklif düzenlenirken durum değiştirildi.",
        date: new Date().toISOString(),
        by: "Yönetici"
      });
    }

    const quote = {
      id: existingQuote
        ? existingQuote.id
        : document.getElementById("quote-number").value,

      date: document.getElementById("quote-date").value,
      customer,
      customerId: document.getElementById("quote-customer").dataset.customerId || null,
      contact: document.getElementById("quote-contact").value.trim(),
      phone: document.getElementById("quote-phone").value.trim(),
      email: document.getElementById("quote-email").value.trim(),
      project: document.getElementById("quote-project").value.trim(),
      validity: document.getElementById("quote-validity").value.trim(),
      items,
      discountType,
      discountValue,
      payment: document.getElementById("quote-payment").value.trim(),
      status: newStatus,
      notes: document.getElementById("quote-notes").value.trim(),
      totals,
      createdAt: existingQuote
        ? existingQuote.createdAt
        : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history
    };

    const oldQuotes = cloneQuotes();

    if (existingIndex >= 0) {
      quotes[existingIndex] = quote;
    } else {
      quotes.unshift(quote);
    }

    if (!saveStorage()) {
      quotes = oldQuotes;
      return;
    }

    closeQuoteForm();

    alert(
      existingQuote
        ? "Teklif başarıyla güncellendi."
        : "Teklif başarıyla kaydedildi."
    );
  }

  // TEKLİF DÜZENLEME
  function editQuote(id) {
    const quote = quotes.find(function (item) {
      return item.id === id;
    });

    if (!quote) return;

    editingQuoteId = id;
    currentDetailQuoteId = null;

    document.getElementById("quote-number").value = quote.id;
    document.getElementById("quote-date").value =
      quote.date || localDate();
    document.getElementById("quote-customer").value =
      quote.customer || "";
    document.getElementById("quote-customer").dataset.customerId = quote.customerId || "";
    document.getElementById("quote-contact").value =
      quote.contact || "";
    document.getElementById("quote-phone").value =
      quote.phone || "";
    document.getElementById("quote-email").value =
      quote.email || "";
    document.getElementById("quote-project").value =
      quote.project || "";
    document.getElementById("quote-validity").value =
      quote.validity || "15 gün";
    document.getElementById("quote-discount").value =
      quote.discountValue ?? 0;
    document.getElementById("quote-discount-type").value =
      quote.discountType || "amount";
    document.getElementById("quote-payment").value =
      quote.payment || "";
    document.getElementById("quote-status").value =
      quote.status || "Beklemede";
    document.getElementById("quote-notes").value =
      quote.notes || "";

    itemsContainer.innerHTML = "";

    if (Array.isArray(quote.items) && quote.items.length) {
      quote.items.forEach(function (item) {
        addQuoteRow(item);
      });
    } else {
      addQuoteRow();
    }

    calculateTotals();

    quoteList.hidden = true;
    quoteDetail.hidden = true;
    quoteForm.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // TEKLİF DETAY EKRANI
  function viewQuote(id) {
    const quote = quotes.find(function (item) {
      return item.id === id;
    });

    if (!quote) return;

    currentDetailQuoteId = id;

    const items = Array.isArray(quote.items)
      ? quote.items
      : [];

    const totals = quote.totals || calculateQuoteTotals(quote);

    const itemRows = items.map(function (item, index) {
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.price) || 0;
      const lineTotal = quantity * price;

      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHTML(item.name || "-")}</td>
          <td>${escapeHTML(quantity)} ${escapeHTML(item.unit || "")}</td>
          <td>${money.format(price)}</td>
          <td>%${escapeHTML(item.vat ?? 0)}</td>
          <td>${money.format(lineTotal)}</td>
        </tr>
      `;
    }).join("");

    const history = Array.isArray(quote.history)
      ? quote.history
      : [];

    const historyHTML = history.length
      ? history.slice().reverse().map(function (entry) {
          return `
            <div class="quote-history-entry">
              <strong>${escapeHTML(entry.status || "Durum güncellendi")}</strong>
              <p>${escapeHTML(formatDateTime(entry.date))} · ${escapeHTML(entry.by || "Yönetici")}</p>
              ${entry.note
                ? `<p>${escapeHTML(entry.note)}</p>`
                : ""}
            </div>
          `;
        }).join("")
      : `<p class="muted">Henüz durum değişikliği kaydı bulunmuyor.</p>`;

    // FİRMA LOGOSU
    const companyLogoHTML = company.logo
      ? `<div class="quote-company-logo">
           <img class="quote-company-logo-image"
                src="${company.logo}"
                alt="${escapeHTML(company.name || "Firma logosu")}">
         </div>`
      : "";

    // FİRMA BİLGİLERİ
    const companyDetails = [
      company.phone ? "Telefon: " + escapeHTML(company.phone) : "",
      company.email ? "E-posta: " + escapeHTML(company.email) : "",
      company.website ? "Web: " + escapeHTML(company.website) : "",
      company.address ? "Adres: " + escapeHTML(company.address) : "",
      company.taxOffice ? "Vergi Dairesi: " + escapeHTML(company.taxOffice) : "",
      company.taxNumber ? "Vergi No: " + escapeHTML(company.taxNumber) : ""
    ].filter(Boolean);

    detailContent.innerHTML = `
      <div class="quote-paper">

        <div class="quote-paper-header">
          <div class="quote-company-brand">
            ${companyLogoHTML}
            <div>
              ${!company.logo
                ? `<h2>${escapeHTML(company.name || "Firma Adı")}</h2>`
                : ""}
              ${companyDetails.length
                ? `<div class="quote-company-details">${companyDetails.map(function (line) {
                    return `<p>${line}</p>`;
                  }).join("")}</div>`
                : ""}
            </div>
          </div>

          <div class="quote-paper-title">
            <h1>FİYAT TEKLİFİ</h1>
            <p>Teklif No: ${escapeHTML(quote.id)}</p>
            <p>Tarih: ${escapeHTML(formatDate(quote.date))}</p>
          </div>
        </div>

        <div class="quote-detail-meta">
          <div class="quote-detail-section">
            <h3>MÜŞTERİ BİLGİLERİ</h3>
            <div class="quote-detail-line">
              <span>Firma / Müşteri</span>
              <strong>${escapeHTML(quote.customer || "-")}</strong>
            </div>
            <div class="quote-detail-line">
              <span>Yetkili kişi</span>
              <strong>${escapeHTML(quote.contact || "-")}</strong>
            </div>
            <div class="quote-detail-line">
              <span>Telefon</span>
              <strong>${escapeHTML(quote.phone || "-")}</strong>
            </div>
            <div class="quote-detail-line">
              <span>E-posta</span>
              <strong>${escapeHTML(quote.email || "-")}</strong>
            </div>
          </div>

          <div class="quote-detail-section">
            <h3>TEKLİF BİLGİLERİ</h3>
            <div class="quote-detail-line">
              <span>Proje adı</span>
              <strong>${escapeHTML(quote.project || "-")}</strong>
            </div>
            <div class="quote-detail-line">
              <span>Geçerlilik</span>
              <strong>${escapeHTML(quote.validity || "-")}</strong>
            </div>
            <div class="quote-detail-line">
              <span>Ödeme koşulu</span>
              <strong>${escapeHTML(quote.payment || "-")}</strong>
            </div>
            <div class="quote-detail-line">
              <span>Durum</span>
              <strong><span class="quote-status-badge">${escapeHTML(quote.status || "Beklemede")}</span></strong>
            </div>
          </div>
        </div>

        <div class="quote-detail-section">
          <h3>ÜRÜN VE HİZMET KALEMLERİ</h3>
        </div>

        <div class="quote-detail-table-wrap">
          <table class="quote-detail-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Ürün / Hizmet</th>
                <th>Miktar</th>
                <th>Birim Fiyat</th>
                <th>KDV</th>
                <th>Toplam</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows || `<tr><td colspan="6">Ürün veya hizmet kaydı bulunmuyor.</td></tr>`}
            </tbody>
          </table>
        </div>

        <div class="quote-detail-totals">
          <div>
            <span>Ara toplam</span>
            <strong>${money.format(totals.subtotal || 0)}</strong>
          </div>
          <div>
            <span>İndirim</span>
            <strong>${money.format(totals.discount || 0)}</strong>
          </div>
          <div>
            <span>KDV toplamı</span>
            <strong>${money.format(totals.vatTotal || 0)}</strong>
          </div>
          <div class="final-total">
            <span>GENEL TOPLAM</span>
            <strong>${money.format(totals.grandTotal || 0)}</strong>
          </div>
        </div>

        ${quote.notes
          ? `
            <div class="quote-detail-notes">
              <h3>TEKLİF NOTLARI</h3>
              <p>${escapeHTML(quote.notes)}</p>
            </div>
          `
          : ""}

        <div class="quote-history">
          <h3>TEKLİF DURUM GEÇMİŞİ</h3>
          ${historyHTML}
        </div>

        <div class="quote-detail-footer">
          Bu teklif ${escapeHTML(company.name || "firma")} tarafından hazırlanmıştır.
        </div>
      </div>
    `;

    quoteList.hidden = true;
    quoteForm.hidden = true;
    quoteDetail.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function calculateQuoteTotals(quote) {
    let subtotal = 0;
    let vatTotal = 0;

    const items = Array.isArray(quote.items)
      ? quote.items
      : [];

    items.forEach(function (item) {
      const line = (Number(item.quantity) || 0) *
        (Number(item.price) || 0);

      subtotal += line;
    });

    const discountValue = Number(quote.discountValue) || 0;

    let discount = quote.discountType === "percent"
      ? subtotal * Math.min(discountValue, 100) / 100
      : discountValue;

    discount = Math.min(discount, subtotal);

    items.forEach(function (item) {
      const line = (Number(item.quantity) || 0) *
        (Number(item.price) || 0);

      const share = subtotal > 0 ? line / subtotal : 0;
      const discountedLine = line - discount * share;
      const vat = Number(item.vat) || 0;

      vatTotal += discountedLine * vat / 100;
    });

    return {
      subtotal,
      discount,
      vatTotal,
      grandTotal: subtotal - discount + vatTotal
    };
  }

  // TEKLİF SİLME
  function deleteQuote(id) {
    const quote = quotes.find(function (item) {
      return item.id === id;
    });

    if (!quote) return;

    const approved = confirm(
      quote.customer + " firmasına ait " + quote.id +
      " numaralı teklifi silmek istediğinize emin misiniz?"
    );

    if (!approved) return;

    const oldQuotes = cloneQuotes();

    quotes = quotes.filter(function (item) {
      return item.id !== id;
    });

    if (!saveStorage()) {
      quotes = oldQuotes;
      return;
    }

    renderQuotes();
    alert("Teklif silindi.");
  }

  // TEKLİF DURUMU DEĞİŞTİRME
  function changeQuoteStatus(select) {
    const id = select.dataset.id;

    const quote = quotes.find(function (item) {
      return item.id === id;
    });

    if (!quote) return;

    const oldStatus = quote.status || "Beklemede";
    const newStatus = select.value;

    if (oldStatus === newStatus) return;

    const note = prompt(
      "Durum değişikliği için açıklama yazabilirsiniz. (İsteğe bağlı)"
    );

    if (note === null) {
      select.value = oldStatus;
      return;
    }

    const oldQuotes = cloneQuotes();

    quote.status = newStatus;

    if (!Array.isArray(quote.history)) {
      quote.history = [];
    }

    quote.history.push({
      status: newStatus,
      note: note.trim(),
      date: new Date().toISOString(),
      by: "Yönetici"
    });

    quote.updatedAt = new Date().toISOString();

    if (!saveStorage()) {
      quotes = oldQuotes;
      renderQuotes();
      return;
    }

    renderQuotes();
  }

  // TEKLİF LİSTESİ
  function renderQuotes() {
    if (!quotes.length) {
      quoteList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">▤</div>
          <h3>Henüz teklif bulunmuyor</h3>
          <p>Yeni teklif oluşturduğunuzda burada listelenecek.</p>
        </div>
      `;

      updateDashboard();
      return;
    }

    quoteList.innerHTML = `
      <div class="card-heading">
        <div>
          <h2>Teklif Kayıtları</h2>
          <p class="muted">${quotes.length} kayıtlı teklif</p>
        </div>
      </div>
      <div class="quote-records"></div>
    `;

    const records = quoteList.querySelector(".quote-records");

    quotes.forEach(function (quote) {
      const card = document.createElement("div");
      card.className = "quote-record-card";

      const info = document.createElement("div");
      info.className = "quote-record-info";

      const title = document.createElement("strong");
      title.textContent = quote.customer || "İsimsiz müşteri";

      const detail = document.createElement("p");
      detail.className = "muted";
      detail.textContent =
        quote.id + " · " + (quote.date || "") +
        " · " + (quote.items || []).length + " kalem";

      info.append(title, detail);

      const actions = document.createElement("div");
      actions.className = "quote-record-actions";

      const total = document.createElement("strong");
      total.textContent = money.format(
        quote.totals?.grandTotal ??
        calculateQuoteTotals(quote).grandTotal
      );

      const statusSelect = document.createElement("select");
      statusSelect.dataset.action = "status";
      statusSelect.dataset.id = quote.id;
      statusSelect.setAttribute("aria-label", "Teklif durumunu değiştir");

      statuses.forEach(function (status) {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status;
        statusSelect.appendChild(option);
      });

      statusSelect.value = statuses.includes(quote.status)
        ? quote.status
        : "Beklemede";

      const viewButton = createActionButton("Görüntüle", "view");
      const editButton = createActionButton("Düzenle", "edit");
      const deleteButton = createActionButton("Sil", "delete");

      [viewButton, editButton, deleteButton].forEach(
        function (button) {
          button.dataset.id = quote.id;
        }
      );

      actions.append(
        total,
        statusSelect,
        viewButton,
        editButton,
        deleteButton
      );

      card.append(info, actions);
      records.appendChild(card);
    });

    updateDashboard();
  }

  function createActionButton(label, action) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.dataset.action = action;
    button.className = "quote-action-button";

    return button;
  }

  function customersCount() {
    if (customers.length) return customers.length;
    return new Set(quotes.map(function (quote) {
      return (quote.customer || "").trim().toLocaleLowerCase("tr-TR");
    }).filter(Boolean)).size;
  }

  // GENEL BAKIŞ İSTATİSTİKLERİ
  function updateDashboard() {
    const statCards = document.querySelectorAll(
      "#dashboard .stats-grid .stat-card strong"
    );

    if (statCards.length >= 4) {
      const approved = quotes.filter(function (quote) {
        return quote.status === "Onaylandı";
      }).length;

      const pending = quotes.filter(function (quote) {
        return !quote.status ||
          quote.status === "Beklemede" ||
          quote.status === "Görüşülüyor";
      }).length;

      const customers = customersCount();

      statCards[0].textContent = quotes.length;
      statCards[1].textContent = approved;
      statCards[2].textContent = pending;
      statCards[3].textContent = customers;
    }
  }

  // WHATSAPP PAYLAŞIMI
  function shareQuoteWhatsApp() {
    const quote = quotes.find(function (item) {
      return item.id === currentDetailQuoteId;
    });

    if (!quote) return;

    const totals = quote.totals || calculateQuoteTotals(quote);
    const companyName = company.name || "Firma";

    const lines = [
      "Merhaba " + (quote.contact || quote.customer || ""),
      "",
      companyName + " tarafından hazırlanan fiyat teklifimiz aşağıdadır.",
      "Teklif No: " + quote.id,
      "Tarih: " + formatDate(quote.date),
      "Proje: " + (quote.project || "-"),
      "Genel Toplam: " + money.format(totals.grandTotal || 0),
      "Teklif Geçerliliği: " + (quote.validity || "-"),
      "",
      "Teklif detaylarını incelemek için bizimle iletişime geçebilirsiniz.",
      "İyi çalışmalar dileriz.",
      companyName,
      company.phone || "",
      company.website || ""
    ];

    const message = encodeURIComponent(lines.filter(Boolean).join("\n"));

    let phone = String(quote.phone || "").replace(/\D/g, "");

    if (phone.startsWith("00")) {
      phone = phone.slice(2);
    } else if (phone.startsWith("0")) {
      phone = "9" + phone;
    } else if (phone.length === 10) {
      phone = "90" + phone;
    }

    const url = phone
      ? "https://wa.me/" + phone + "?text=" + message
      : "https://wa.me/?text=" + message;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  // OLAYLAR
  if (newQuoteButton) {
    newQuoteButton.addEventListener("click", openQuoteForm);
  }

  if (closeQuoteButton) {
    closeQuoteButton.addEventListener("click", closeQuoteForm);
  }

  if (cancelQuoteButton) {
    cancelQuoteButton.addEventListener("click", closeQuoteForm);
  }

  if (addRowButton) {
    addRowButton.addEventListener("click", function () {
      addQuoteRow();
    });
  }

  if (saveQuoteButton) {
    saveQuoteButton.addEventListener("click", saveQuote);
  }

  if (backToQuotesButton) {
    backToQuotesButton.addEventListener("click", function () {
      currentDetailQuoteId = null;
      quoteDetail.hidden = true;
      quoteList.hidden = false;
      renderQuotes();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (editDetailButton) {
    editDetailButton.addEventListener("click", function () {
      if (currentDetailQuoteId) {
        editQuote(currentDetailQuoteId);
      }
    });
  }

  if (printButton) {
    printButton.addEventListener("click", function () {
      window.print();
    });
  }

  if (whatsappButton) {
    whatsappButton.addEventListener("click", shareQuoteWhatsApp);
  }

  quoteList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "view") viewQuote(id);
    if (action === "edit") editQuote(id);
    if (action === "delete") deleteQuote(id);
  });

  quoteList.addEventListener("change", function (event) {
    if (event.target.matches('select[data-action="status"]')) {
      changeQuoteStatus(event.target);
    }
  });

  itemsContainer.addEventListener("click", function (event) {
    if (event.target.classList.contains("remove-item")) {
      const rows = itemsContainer.querySelectorAll(".quote-item-row");

      if (rows.length === 1) {
        alert("Teklifte en az bir satır bulunmalıdır.");
        return;
      }

      event.target.closest(".quote-item-row").remove();
      calculateTotals();
    }
  });

  itemsContainer.addEventListener("change", function (event) {
    if (event.target.classList.contains("item-unit-select")) {
      const row = event.target.closest(".quote-item-row");
      const customInput = row.querySelector(".custom-unit");

      customInput.hidden = event.target.value !== "Özel Birim";

      if (!customInput.hidden) {
        customInput.focus();
      }
    }

    if (
      event.target.classList.contains("item-vat-select") ||
      event.target.classList.contains("item-unit-select")
    ) {
      calculateTotals();
    }
  });

  itemsContainer.addEventListener("input", calculateTotals);

  document.getElementById("quote-discount").addEventListener(
    "input",
    calculateTotals
  );

  document.getElementById("quote-discount-type").addEventListener(
    "change",
    calculateTotals
  );

  // MÜŞTERİ OLAYLARI
  if (addCustomerButton) addCustomerButton.addEventListener("click", function () { openCustomerForm(); });
  if (cancelCustomerButton) cancelCustomerButton.addEventListener("click", closeCustomerForm);
  if (cancelCustomerFormButton) cancelCustomerFormButton.addEventListener("click", closeCustomerForm);
  if (customerForm) customerForm.addEventListener("submit", saveCustomer);
  if (customerSearch) customerSearch.addEventListener("input", renderCustomers);
  if (customerList) customerList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const customer = customers.find(function (item) { return item.id === button.dataset.id; });
    if (button.dataset.action === "customer-edit" && customer) openCustomerForm(customer);
    if (button.dataset.action === "customer-delete") deleteCustomer(button.dataset.id);
  });

  const quoteCustomerInput = document.getElementById("quote-customer");
  if (quoteCustomerInput) {
    quoteCustomerInput.addEventListener("change", fillQuoteFromCustomer);
    quoteCustomerInput.addEventListener("input", function () {
      const currentName = quoteCustomerInput.value.trim().toLocaleLowerCase("tr-TR");
      const match = customers.find(function (item) { return item.name.trim().toLocaleLowerCase("tr-TR") === currentName; });
      quoteCustomerInput.dataset.customerId = match ? match.id : "";
    });
  }

  // İLK AÇILIŞ
  updateCompanyLogoPreview();
  renderQuotes();
  renderCustomers();
});
