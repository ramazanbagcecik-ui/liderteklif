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

  const statuses = [
    "Beklemede",
    "Görüşülüyor",
    "Onaylandı",
    "Reddedildi",
    "Tamamlandı"
  ];

  let quotes = [];
  let editingQuoteId = null;

  try {
    const stored = JSON.parse(
      localStorage.getItem("liderteklif_quotes")
    );
    quotes = Array.isArray(stored) ? stored : [];
  } catch (error) {
    quotes = [];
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

  function localDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return year + "-" + month + "-" + day;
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

  function resetQuoteForm() {
    document.getElementById("quote-number").value = createQuoteNumber();
    document.getElementById("quote-date").value = localDate();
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
  }

  function openQuoteForm() {
    editingQuoteId = null;
    resetQuoteForm();

    quoteList.hidden = true;
    quoteForm.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeQuoteForm() {
    editingQuoteId = null;
    quoteForm.hidden = true;
    quoteList.hidden = false;
    renderQuotes();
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

    const oldQuotes = [...quotes];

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

  function editQuote(id) {
    const quote = quotes.find(function (item) {
      return item.id === id;
    });

    if (!quote) return;

    editingQuoteId = id;

    document.getElementById("quote-number").value = quote.id;
    document.getElementById("quote-date").value =
      quote.date || localDate();
    document.getElementById("quote-customer").value =
      quote.customer || "";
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
    quoteForm.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function viewQuote(id) {
    const quote = quotes.find(function (item) {
      return item.id === id;
    });

    if (!quote) return;

    const lines = (quote.items || []).map(function (item, index) {
      return (
        (index + 1) + ". " + item.name +
        " | " + item.quantity + " " + item.unit +
        " | " + money.format(item.price) +
        " | KDV %" + item.vat
      );
    });

    const history = Array.isArray(quote.history)
      ? quote.history.map(function (entry) {
          const date = new Date(entry.date).toLocaleString("tr-TR");
          return date + " - " + entry.status +
            (entry.note ? " - " + entry.note : "");
        })
      : [];

    const details = [
      "TEKLİF DETAYI",
      "------------------------------",
      "Teklif No: " + quote.id,
      "Tarih: " + (quote.date || ""),
      "Müşteri: " + quote.customer,
      "Yetkili: " + (quote.contact || "-"),
      "Telefon: " + (quote.phone || "-"),
      "E-posta: " + (quote.email || "-"),
      "Proje: " + (quote.project || "-"),
      "Geçerlilik: " + (quote.validity || "-"),
      "",
      "ÜRÜN VE HİZMETLER",
      "------------------------------",
      ...lines,
      "",
      "Ara toplam: " + money.format(quote.totals?.subtotal || 0),
      "İndirim: " + money.format(quote.totals?.discount || 0),
      "KDV: " + money.format(quote.totals?.vatTotal || 0),
      "GENEL TOPLAM: " +
        money.format(quote.totals?.grandTotal || 0),
      "",
      "Durum: " + (quote.status || "Beklemede"),
      "Ödeme koşulları: " + (quote.payment || "-"),
      "Notlar: " + (quote.notes || "-"),
      "",
      "DURUM GEÇMİŞİ",
      "------------------------------",
      ...(history.length ? history : ["Henüz durum değişikliği yok."])
    ];

    alert(details.join("\n"));
  }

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

    const oldQuotes = [...quotes];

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

    const oldQuotes = [...quotes];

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
        "padding:18px 0;border-top:1px solid #E5EAF1;" +
        "display:flex;justify-content:space-between;" +
        "align-items:center;gap:15px;flex-wrap:wrap;";

      const info = document.createElement("div");

      const title = document.createElement("strong");
      title.textContent = quote.customer || "İsimsiz müşteri";

      const detail = document.createElement("p");
      detail.className = "muted";
      detail.style.marginTop = "6px";
      detail.textContent =
        quote.id + " · " + (quote.date || "") +
        " · " + (quote.items || []).length + " kalem";

      info.append(title, detail);

      const actions = document.createElement("div");

      actions.style.cssText =
        "display:flex;align-items:center;gap:8px;flex-wrap:wrap;";

      const total = document.createElement("strong");
      total.textContent = money.format(
        quote.totals?.grandTotal || 0
      );

      const statusSelect = document.createElement("select");
      statusSelect.dataset.action = "status";
      statusSelect.dataset.id = quote.id;
      statusSelect.style.cssText =
        "padding:8px;border:1px solid #E5EAF1;" +
        "border-radius:7px;background:#fff;";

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
  }

  function createActionButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.action = action;

    button.style.cssText =
      "padding:8px 11px;border:1px solid #E5EAF1;" +
      "border-radius:7px;background:#fff;color:#14243D;" +
      "cursor:pointer;font-size:13px;";

    return button;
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
    addRowButton.addEventListener("click", function () {
      addQuoteRow();
    });
  }

  if (saveQuoteButton) {
    saveQuoteButton.addEventListener("click", saveQuote);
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

  renderQuotes();
});
