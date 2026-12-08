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


    /* ---- RATING BOXES ---- */
    document.querySelectorAll(".idea-item").forEach(item => {
        const boxes  = item.querySelectorAll(".rbox");
        const chosen = item.querySelector(".rating-chosen");
        let current  = 0;

        boxes.forEach(box => {
            const val = parseInt(box.dataset.val);

            /* hover — fill up to this box */
            box.addEventListener("mouseenter", () => {
                boxes.forEach(b => {
                    const v = parseInt(b.dataset.val);
                    b.classList.toggle("filled", v <= val && val !== current);
                    b.classList.toggle("selected", v === current);
                });
            });

            /* mouse leaves row — restore selected state */
            box.addEventListener("mouseleave", () => {
                boxes.forEach(b => {
                    const v = parseInt(b.dataset.val);
                    b.classList.remove("filled");
                    b.classList.toggle("selected", v <= current);
                });
            });

            /* click — set rating */
            box.addEventListener("click", () => {
                /* clicking the same box again clears the rating */
                if (current === val) {
                    current = 0;
                    chosen.textContent = "";
                } else {
                    current = val;
                    chosen.textContent = val + " / 10";
                }
                boxes.forEach(b => {
                    const v = parseInt(b.dataset.val);
                    b.classList.remove("filled");
                    b.classList.toggle("selected", v <= current);
                });
            });
        });
    });


    /* ---- FORMSPREE: attach ratings to submission ---- */
    const commentForm = document.querySelector(".comment-form");
    if (commentForm) {
        commentForm.addEventListener("submit", (e) => {
            /* Collect all ratings into the hidden field */
            const ideaNames = [
                "Website that breaks",
                "Junji Ito LLM",
                "Corrupted Macintosh OS",
                "LinkedIn haiku extension",
                "Packet watercolour visualiser",
                "Narrating chess engine",
                "19th century finance tracker",
                "Wikipedia mood API",
                "Commit message webcomic",
                "h4d35 horror site"
            ];

            const ratings = [];
            document.querySelectorAll(".idea-item").forEach((item, i) => {
                const selected = item.querySelectorAll(".rbox.selected");
                const score = selected.length;
                if (score > 0) {
                    ratings.push(`${ideaNames[i]}: ${score}/10`);
                }
            });

            document.getElementById("ratings-payload").value =
                ratings.length > 0 ? ratings.join(" | ") : "no ratings given";
        });

        /* Intercept submit — show confirmation inline */
        commentForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const form   = e.target;
            const data   = new FormData(form);
            const sentEl = form.querySelector(".cf-sent");
            const btnEl  = form.querySelector(".cf-submit");

            btnEl.textContent   = "sending...";
            btnEl.disabled      = true;

            try {
                const res = await fetch(form.action, {
                    method:  "POST",
                    body:    data,
                    headers: { "Accept": "application/json" }
                });

                if (res.ok) {
                    form.reset();
                    document.querySelectorAll(".rbox.selected, .rbox.filled").forEach(b => {
                        b.classList.remove("selected", "filled");
                    });
                    document.querySelectorAll(".rating-chosen").forEach(el => {
                        el.textContent = "";
                    });
                    sentEl.classList.remove("hidden");
                    btnEl.style.display = "none";
                } else {
                    btnEl.textContent = "try again →";
                    btnEl.disabled    = false;
                }
            } catch {
                btnEl.textContent = "try again →";
                btnEl.disabled    = false;
            }
        });
    }
