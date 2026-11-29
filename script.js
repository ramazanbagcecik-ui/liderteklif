
document.addEventListener("DOMContentLoaded", function () {
  const menuButtons = document.querySelectorAll(".menu-item[data-page]");
  const pages = document.querySelectorAll(".page");

  const quoteForm = document.getElementById("quote-form");
  const quoteList = document.getElementById("quote-list");
  const newQuoteButton = document.getElementById("new-quote");
  const closeQuoteButton = document.getElementById("close-quote");
  const cancelQuoteButton = document.getElementById("cancel-quote");
  const addRowButton = document.getElementById("add-quote-row");
  const itemsContainer = document.getElementById("quote-items");
  const saveQuoteButton = document.getElementById("save-quote");

  const money = new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY"
  });

  let quotes = [];

  try {
    quotes = JSON.parse(localStorage.getItem("liderteklif_quotes")) || [];
  } catch (error) {
    quotes = [];
  }

  function showPage(pageId) {
    const target = document.getElementById(pageId);
    if (!target || !target.classList.contains("page")) return;

    pages.forEach(function (page) {
      page.classList.toggle("active", page.id === pageId);
    });

    menuButtons.forEach(function (button) {
      button.classList.toggle("active", button.dataset.page === pageId);
    });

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
    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("");

    const suffix = String(Date.now()).slice(-5);
    return "LT-" + date + "-" + suffix;
  }

  function openQuoteForm() {
    quoteList.hidden = true;
    quoteForm.hidden = false;

    document.getElementById("quote-number").value = createQuoteNumber();
    document.getElementById("quote-date").value =
      new Date().toISOString().slice(0, 10);

    document.getElementById("quote-customer").value = "";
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

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeQuoteForm() {
    quoteForm.hidden = true;
    quoteList.hidden = false;
    renderQuotes();
  }

  function addQuoteRow() {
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
    calculateTotals();
  }

  function getNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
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

      row.querySelector(".item-total-value").value = money.format(lineTotal);

      return {
        row,
        lineTotal,
        vatRate
      };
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
      const selectedUnit = row.querySelector(".item-unit-select").value;
      const customUnit = row.querySelector(".custom-unit").value.trim();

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

  function saveQuote() {
    const customer = document.getElementById("quote-customer").value.trim();

    if (!customer) {
      alert("Lütfen müşteri veya firma adını girin.");
      document.getElementById("quote-customer").focus();
      return;
    }

    const items = getQuoteItems();

    if (items.length === 0 || items.some(function (item) {
      return !item.name || item.quantity <= 0 ||
        item.price < 0 || !item.unit;
    })) {
      alert("Lütfen ürün/hizmet, miktar ve birim bilgilerini kontrol edin.");
      return;
    }

    const totals = calculateTotals();

    const discountType =
      document.getElementById("quote-discount-type").value;

    const discountValue = getNumber(
      document.getElementById("quote-discount").value
    );

    const quote = {
      id: document.getElementById("quote-number").value,
      date: document.getElementById("quote-date").value,
      customer,
      contact: document.getElementById("quote-contact").value.trim(),
      phone: document.getElementById("quote-phone").value.trim(),
      email: document.getElementById("quote-email").value.trim(),
      project: document.getElementById("quote-project").value.trim(),
      validity: document.getElementById("quote-validity").value.trim(),
      items,
      discountType,
      discountValue,
      payment: document.getElementById("quote-payment").value.trim(),
      status: document.getElementById("quote-status").value,
      notes: document.getElementById("quote-notes").value.trim(),
      totals,
      createdAt: new Date().toISOString()
    };

    quotes.unshift(quote);

    try {
      localStorage.setItem("liderteklif_quotes", JSON.stringify(quotes));
    } catch (error) {
      quotes.shift();
      alert("Kayıt yapılamadı. Tarayıcınızda yeterli depolama alanı olmayabilir.");
      return;
    }

    closeQuoteForm();
    alert("Teklif başarıyla kaydedildi.");
  }

  function renderQuotes() {
    if (!quotes.length) {
      quoteList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">▤</div>
          <h3>Henüz teklif bulunmuyor</h3>
          <p>Yeni teklif oluşturduğunuzda burada listelenecek.</p>
        </div>
      `;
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
      card.style.cssText =
        "padding:16px 0;border-top:1px solid #E5EAF1;display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap;";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = quote.customer;

      const detail = document.createElement("p");
      detail.className = "muted";
      detail.style.marginTop = "6px";
      detail.textContent =
        quote.id + " · " + (quote.date || "") +
        " · " + quote.items.length + " kalem";

      info.append(title, detail);

      const amount = document.createElement("div");
      amount.style.cssText = "text-align:right;";

      const total = document.createElement("strong");
      total.textContent = money.format(quote.totals.grandTotal);

      const status = document.createElement("p");
      status.className = "muted";
      status.style.marginTop = "6px";
      status.textContent = quote.status;

      amount.append(total, status);
      card.append(info, amount);
      records.appendChild(card);
    });
  }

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
    addRowButton.addEventListener("click", addQuoteRow);
  }

  if (saveQuoteButton) {
    saveQuoteButton.addEventListener("click", saveQuote);
  }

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

  itemsContainer.addEventListener("input", function () {
    calculateTotals();
  });

  document.getElementById("quote-discount").addEventListener(
    "input",
    calculateTotals
  );

  document.getElementById("quote-discount-type").addEventListener(
    "change",
    calculateTotals
  );

  renderQuotes();
});
