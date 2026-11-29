document.addEventListener("DOMContentLoaded", function () {
  const menuButtons = document.querySelectorAll(".sidebar button[data-page]");
  const pages = document.querySelectorAll(".page");

  function showPage(pageId) {
    const targetPage = document.getElementById(pageId);

    if (!targetPage || !targetPage.classList.contains("page")) {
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

  const pageLinks = document.querySelectorAll("[data-open-page]");

  pageLinks.forEach(function (element) {
    element.addEventListener("click", function () {
      showPage(element.dataset.openPage);
    });
  });
});

