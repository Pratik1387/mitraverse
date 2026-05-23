/* ========================= */
/* NAVBAR SHADOW ON SCROLL */
/* ========================= */

const navbar = document.querySelector(".navbar");

window.addEventListener("scroll", () => {

    if (navbar) {

        if (window.scrollY > 30) {

            navbar.style.boxShadow =
                "0 10px 30px rgba(0,0,0,0.08)";

        } else {

            navbar.style.boxShadow =
                "0 2px 20px rgba(0,0,0,0.04)";
        }
    }

});



/* ========================= */
/* ACTIVE SIDEBAR LINKS */
/* ========================= */

const sidebarLinks =
    document.querySelectorAll(".sidebar-links li");


sidebarLinks.forEach((link) => {

    link.addEventListener("click", () => {

        sidebarLinks.forEach((item) => {

            item.classList.remove("active-link");

        });

        link.classList.add("active-link");

    });

});



/* ========================= */
/* BUTTON CLICK EFFECT */
/* ========================= */

const buttons = document.querySelectorAll("button");

buttons.forEach((button) => {

    button.addEventListener("mousedown", () => {

        button.style.transform = "scale(0.97)";

    });

    button.addEventListener("mouseup", () => {

        button.style.transform = "";

    });

    button.addEventListener("mouseleave", () => {

        button.style.transform = "";

    });

});
