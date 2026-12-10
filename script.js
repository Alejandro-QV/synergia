document.addEventListener("DOMContentLoaded", () => {

    // Menú de navegación para dispositivos móviles

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("open");

            menuToggle.classList.toggle("active", isOpen);
            menuToggle.setAttribute("aria-expanded", isOpen);
            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Cerrar menú" : "Abrir menú"
            );
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navLinks.classList.remove("open");
                menuToggle.classList.remove("active");
                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Abrir menú");
            });
        });

        document.addEventListener("click", event => {
            if (
                !navLinks.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                navLinks.classList.remove("open");
                menuToggle.classList.remove("active");
                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Abrir menú");
            }
        });
    }

    // Año automático del pie de página

    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // Animaciones al entrar en pantalla

    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(
            (entries, currentObserver) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        currentObserver.unobserve(entry.target);
                    }

                });

            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -30px 0px"
            }
        );

        revealElements.forEach(element => {
            observer.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }


    // Header, progreso de lectura y botón volver arriba

    const header = document.querySelector(".header");
    const progress = document.getElementById("scrollProgress");
    const backToTop = document.getElementById("backToTop");
    let ticking = false;

    const onScroll = () => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (header) header.classList.toggle("scrolled", y > 10);
        if (progress && max > 0) progress.style.transform = "scaleX(" + Math.min(y / max, 1) + ")";
        if (backToTop) backToTop.classList.toggle("show", y > 700);
        ticking = false;
    };

    window.addEventListener("scroll", () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(onScroll);
        }
    }, { passive: true });
    onScroll();

    if (backToTop) {
        backToTop.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    // Cerrar el menú con la tecla Escape

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && navLinks && navLinks.classList.contains("open")) {
            navLinks.classList.remove("open");
            menuToggle.classList.remove("active");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Abrir menú");
            menuToggle.focus();
        }
    });

    // Enlace de navegación activo según la sección visible

    if ("IntersectionObserver" in window && navLinks) {
        const links = [...navLinks.querySelectorAll('a[href^="#"]')];
        const sections = links
            .map(link => document.querySelector(link.getAttribute("href")))
            .filter(Boolean);

        const spy = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    links.forEach(link => link.classList.toggle(
                        "active",
                        link.getAttribute("href") === "#" + entry.target.id
                    ));
                }
            });
        }, { rootMargin: "-45% 0px -50% 0px" });

        sections.forEach(section => spy.observe(section));
    }


    // Formulario de registro

    const joinForm = document.getElementById("joinForm");

    if (joinForm) {

        const status = document.getElementById("joinStatus");
        const submitButton = joinForm.querySelector(".form-submit");
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        const setError = (input, message) => {
            const box = input.closest(".form-field, .form-check");
            const error = input.type === "checkbox"
                ? joinForm.querySelector(".check-error")
                : box.querySelector(".field-error");
            if (box && box.classList.contains("form-field")) box.classList.toggle("invalid", Boolean(message));
            if (error) error.textContent = message;
            input.setAttribute("aria-invalid", message ? "true" : "false");
        };

        const validate = input => {
            const value = input.value.trim();
            let message = "";

            if (input.type === "checkbox") {
                if (!input.checked) message = "Debes aceptar para registrarte.";
            } else if (!value) {
                message = "Este campo es obligatorio.";
            } else if (input.name === "nombre" && value.length < 3) {
                message = "Escribe tu nombre completo.";
            } else if (input.name === "correo" && !emailPattern.test(value)) {
                message = "Ingresa un correo válido.";
            }

            setError(input, message);
            return !message;
        };

        const fields = [...joinForm.querySelectorAll("input[required], select[required]")];

        fields.forEach(input => {
            input.addEventListener("blur", () => validate(input));
            input.addEventListener("input", () => {
                if (input.getAttribute("aria-invalid") === "true") validate(input);
            });
        });

        joinForm.addEventListener("submit", async event => {
            event.preventDefault();
            status.className = "form-status";
            status.textContent = "";

            const results = fields.map(validate);
            if (results.includes(false)) {
                const firstInvalid = fields.find(input => input.getAttribute("aria-invalid") === "true");
                if (firstInvalid) firstInvalid.focus();
                return;
            }

            const data = Object.fromEntries(new FormData(joinForm).entries());
            if (data.sitio_web) return; // trampa anti-spam

            const record = {
                nombre: data.nombre.trim(),
                correo: data.correo.trim().toLowerCase(),
                universidad: data.universidad.trim(),
                interes: data.interes,
                fecha: new Date().toISOString()
            };

            submitButton.disabled = true;
            status.textContent = "Enviando tu registro...";

            try {
                const endpoint = joinForm.dataset.endpoint;

                if (endpoint) {
                    const response = await fetch(endpoint, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(record)
                    });
                    if (!response.ok) throw new Error("Respuesta no válida");
                } else {
                    // Sin servidor configurado: se guarda solo en este navegador
                    let saved = [];
                    try { saved = JSON.parse(localStorage.getItem("synergia_registros") || "[]"); } catch (e) { saved = []; }
                    if (saved.some(item => item.correo === record.correo)) {
                        status.className = "form-status error";
                        status.textContent = "Este correo ya está registrado.";
                        submitButton.disabled = false;
                        return;
                    }
                    saved.push(record);
                    try { localStorage.setItem("synergia_registros", JSON.stringify(saved)); } catch (e) { /* almacenamiento no disponible */ }
                }

                joinForm.reset();
                fields.forEach(input => setError(input, ""));
                status.className = "form-status ok";
                status.textContent = "¡Listo, " + record.nombre.split(" ")[0] + "! Ya eres parte de Synergia.";
            } catch (error) {
                status.className = "form-status error";
                status.textContent = "No pudimos enviar tu registro. Inténtalo de nuevo en unos minutos.";
            } finally {
                submitButton.disabled = false;
            }
        });
    }


    // Ventana de acceso (demo sin servidor: datos solo en este navegador)

    const authModal = document.getElementById("authModal");

    if (authModal) {

        const navAuth = document.getElementById("navAuth");
        const tabs = [...authModal.querySelectorAll(".auth-tab")];
        const forms = [...authModal.querySelectorAll(".auth-form")];
        const sessionBox = document.getElementById("authSession");
        const card = authModal.querySelector(".auth-card");
        const title = document.getElementById("authTitle");
        const DEMO = { nombre: "Valeria Fernandez Vargas", correo: "valeriafv@gmail.com", universidad: "Universidad Tecnológica del Perú" };
        const DAY = [
            ["6:45", "Estiramientos 10 min", "reto", true],
            ["7:15", "Desayuno", "comida"],
            ["8:00 – 12:30", "Clases", "clase"],
            ["12:40", "Caminata 15 min", "reto", true],
            ["13:00", "Almuerzo", "comida"],
            ["14:00 – 18:00", "Trabajo", "trabajo"],
            ["16:30", "Snack en tu pausa", "comida"],
            ["18:30", "Caminata activa 20 min", "reto", false],
            ["20:00", "Cena", "comida"],
            ["21:00", "Sentadillas 3 × 10", "reto", false]
        ];
        const tabList = authModal.querySelector(".auth-tabs");
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        let lastFocus = null;

        const read = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } };
        const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };

        const toHex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
        const hash = async (password, salt) => {
            if (!window.crypto || !crypto.subtle) throw new Error("crypto");
            return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + password)));
        };

        const showTab = name => {
            tabs.forEach(tab => {
                const on = tab.dataset.tab === name;
                tab.classList.toggle("active", on);
                tab.setAttribute("aria-selected", on);
            });
            forms.forEach(form => { form.hidden = form.dataset.panel !== name; });
        };

        const renderProfile = user => {
            const initials = user.nombre.split(" ").filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
            document.getElementById("pAvatar").textContent = initials;
            document.getElementById("pName").textContent = user.nombre;
            document.getElementById("pMail").textContent = user.correo;
            document.getElementById("pUni").textContent = user.universidad || "";
            const saved = read("synergia_retos") || {};
            const list = document.getElementById("dayTimeline");
            list.innerHTML = "";
            let total = 0, done = 0;
            DAY.forEach((item, index) => {
                const li = document.createElement("li");
                li.className = "tl-" + item[2];
                const time = document.createElement("span");
                time.className = "tl-time";
                time.textContent = item[0];
                li.appendChild(time);
                if (item[2] === "reto") {
                    const id = "reto" + index;
                    const checked = id in saved ? saved[id] : item[3];
                    total++;
                    if (checked) done++;
                    const label = document.createElement("label");
                    const box = document.createElement("input");
                    box.type = "checkbox";
                    box.checked = checked;
                    box.addEventListener("change", () => {
                        const now = read("synergia_retos") || {};
                        now[id] = box.checked;
                        write("synergia_retos", now);
                        renderProfile(user);
                    });
                    label.appendChild(box);
                    label.appendChild(document.createTextNode(" " + item[1]));
                    li.appendChild(label);
                } else {
                    const text = document.createElement("span");
                    text.textContent = item[1];
                    li.appendChild(text);
                }
                list.appendChild(li);
            });
            document.getElementById("retosCount").textContent = "Retos: " + done + "/" + total;
        };

        const refreshSession = () => {
            const user = read("synergia_sesion");
            const first = user ? user.nombre.split(" ")[0] : "";
            if (navAuth) navAuth.firstChild.textContent = user ? "Hola, " + first + " " : "Únete a Synergia ";
            tabList.hidden = Boolean(user);
            sessionBox.hidden = !user;
            forms.forEach(form => { form.hidden = Boolean(user) || form.dataset.panel !== (tabs.find(t => t.classList.contains("active")) || tabs[0]).dataset.tab; });
            card.classList.toggle("wide", Boolean(user));
            title.textContent = user ? "Mi perfil" : title.dataset.default;
            if (user) renderProfile(user);
        };

        const openModal = () => {
            lastFocus = document.activeElement;
            authModal.hidden = false;
            document.body.classList.add("modal-open");
            refreshSession();
            const target = authModal.querySelector("input:not([type=hidden]):not([hidden]), #logoutBtn");
            const firstVisible = forms.find(f => !f.hidden);
            (firstVisible ? firstVisible.querySelector("input") : target).focus();
        };

        const closeModal = () => {
            authModal.hidden = true;
            document.body.classList.remove("modal-open");
            if (lastFocus) lastFocus.focus();
        };

        document.querySelectorAll('a[href="#unete"]').forEach(link => {
            if (link.closest(".footer")) return;
            link.addEventListener("click", event => { event.preventDefault(); openModal(); });
        });

        authModal.querySelectorAll("[data-close]").forEach(el => el.addEventListener("click", closeModal));
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !authModal.hidden) closeModal();
        });
        tabs.forEach(tab => tab.addEventListener("click", () => showTab(tab.dataset.tab)));

        const fail = (input, message) => {
            const box = input.closest(".form-field");
            box.classList.toggle("invalid", Boolean(message));
            box.querySelector(".field-error").textContent = message;
            input.setAttribute("aria-invalid", message ? "true" : "false");
            return !message;
        };
        const say = (form, text, type) => {
            const p = form.querySelector(".form-status");
            p.className = "form-status" + (type ? " " + type : "");
            p.textContent = text;
        };
        const check = form => {
            let ok = true;
            form.querySelectorAll("input").forEach(input => {
                const v = input.value.trim();
                let msg = "";
                if (!v) msg = "Este campo es obligatorio.";
                else if (input.name === "nombre" && v.length < 3) msg = "Escribe tu nombre completo.";
                else if (input.name === "correo" && !emailRe.test(v)) msg = "Ingresa un correo válido.";
                else if (form.id === "signupForm" && input.name === "clave" && input.value.length < 8) msg = "Usa al menos 8 caracteres.";
                else if (input.name === "clave2" && input.value !== form.elements.clave.value) msg = "Las contraseñas no coinciden.";
                ok = fail(input, msg) && ok;
            });
            if (!ok) { const bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); }
            return ok;
        };

        document.getElementById("signupForm").addEventListener("submit", async event => {
            event.preventDefault();
            const form = event.target;
            say(form, "");
            if (!check(form)) return;
            const correo = form.elements.correo.value.trim().toLowerCase();
            const cuentas = read("synergia_cuentas") || [];
            if (cuentas.some(c => c.correo === correo)) { say(form, "Ese correo ya tiene una cuenta. Inicia sesión.", "error"); return; }
            try {
                const salt = crypto.getRandomValues(new Uint8Array(8)).join("");
                const user = { nombre: form.elements.nombre.value.trim(), correo, universidad: form.elements.universidad.value.trim(), salt, clave: await hash(form.elements.clave.value, salt), fecha: new Date().toISOString() };
                cuentas.push(user);
                if (!write("synergia_cuentas", cuentas)) throw new Error("storage");
                write("synergia_sesion", { nombre: user.nombre, correo, universidad: user.universidad || "" });
                form.reset();
                refreshSession();
            } catch (e) {
                say(form, "No se pudo crear la cuenta. Abre el sitio con https y vuelve a intentarlo.", "error");
            }
        });

        document.getElementById("loginForm").addEventListener("submit", async event => {
            event.preventDefault();
            const form = event.target;
            say(form, "");
            if (!check(form)) return;
            const correo = form.elements.correo.value.trim().toLowerCase();
            const user = (read("synergia_cuentas") || []).find(c => c.correo === correo);
            try {
                if (!user || (await hash(form.elements.clave.value, user.salt)) !== user.clave) {
                    say(form, "Correo o contraseña incorrectos.", "error");
                    return;
                }
                write("synergia_sesion", { nombre: user.nombre, correo, universidad: user.universidad || "" });
                form.reset();
                refreshSession();
            } catch (e) {
                say(form, "No se pudo iniciar sesión. Abre el sitio con https.", "error");
            }
        });

        document.getElementById("demoBtn").addEventListener("click", () => {
            write("synergia_sesion", DEMO);
            refreshSession();
        });

        document.getElementById("logoutBtn").addEventListener("click", () => {
            try { localStorage.removeItem("synergia_sesion"); } catch (e) { /* sin acceso */ }
            showTab("login");
            refreshSession();
        });

        refreshSession();
    }

});
