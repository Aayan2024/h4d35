/* ============================================================
   h4d35 — app.js
   Tab switching + hellfire toggle.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {

    /* ---- TAB SWITCHING ---- */
    const tabs  = document.querySelectorAll(".file-tab");
    const pages = document.querySelectorAll(".page");

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.page;

            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            pages.forEach(p => p.classList.remove("active"));
            const targetPage = document.getElementById("page-" + target);
            if (targetPage) targetPage.classList.add("active");

            document.title = tab.textContent + " — aayan";
        });
    });

    // Handle direct URL hash navigation e.g. #projects
    const hash = window.location.hash.replace("#", "");
    if (hash) {
        const matchTab = document.querySelector(`.file-tab[data-page="${hash}"]`);
        if (matchTab) matchTab.click();
    }


    /* ---- HELLFIRE TOGGLE ---- */
    const toggleBtn = document.getElementById("hellfire-toggle");
    const html      = document.documentElement;

    // Persist preference across page loads
    const saved = localStorage.getItem("theme");
    if (saved === "hellfire") {
        html.classList.add("hellfire");
        toggleBtn.textContent = "🔥 HELLFIRE";
    }

    toggleBtn.addEventListener("click", () => {
        const isHellfire = html.classList.toggle("hellfire");

        if (isHellfire) {
            toggleBtn.textContent = "🔥 HELLFIRE";
            localStorage.setItem("theme", "hellfire");
        } else {
            toggleBtn.textContent = "☀ PAPER";
            localStorage.setItem("theme", "paper");
        }
    });

});
