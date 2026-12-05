/* ============================================================
   h4d35 — app.js
   Tab switching. That's it.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {

    const tabs  = document.querySelectorAll(".file-tab");
    const pages = document.querySelectorAll(".page");

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.page;

            // Update tabs
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            // Update pages
            pages.forEach(p => p.classList.remove("active"));
            const targetPage = document.getElementById("page-" + target);
            if (targetPage) targetPage.classList.add("active");

            // Update browser title
            document.title = tab.textContent + " — aayan";
        });
    });

    // Handle direct URL hash navigation e.g. #projects
    const hash = window.location.hash.replace("#", "");
    if (hash) {
        const matchTab = document.querySelector(`.file-tab[data-page="${hash}"]`);
        if (matchTab) matchTab.click();
    }

});
