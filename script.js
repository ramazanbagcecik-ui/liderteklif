document.addEventListener("DOMContentLoaded", function () {
  const menuButtons = document.querySelectorAll(".menu-item[data-page]");
  const pages = document.querySelectorAll(".page");

  function showPage(pageId) {
    const target = document.getElementById(pageId);

    if (!target || !target.classList.contains("page")) {
      return;
    }

    pages.forEach(function (page) {
      page.classList.toggle("active", page.id === pageId);
    });

    menuButtons.forEach(function (button) {
      button.classList.toggle(
        "active",
        button.dataset.page === pageId
      );
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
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

  const newQuoteButton = document.getElementById("new-quote");

  if (newQuoteButton) {
    newQuoteButton.addEventListener("click", function () {
      alert("Teklif oluşturma ekranını bir sonraki aşamada hazırlayacağız.");
    });
  }
});
