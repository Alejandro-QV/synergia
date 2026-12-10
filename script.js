document.addEventListener("DOMContentLoaded", () => {

    // Cuentas (demo sin servidor): las usan el formulario y la ventana de acceso

    const read = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };
    // La sesión dura solo mientras la pestaña está abierta; las cuentas sí se conservan
    const readSession = () => { try { return JSON.parse(sessionStorage.getItem("synergia_sesion") || "null"); } catch (e) { return null; } };
    const writeSession = value => { try { sessionStorage.setItem("synergia_sesion", JSON.stringify(value)); } catch (e) { /* sin acceso */ } };
    const toHex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
    const hash = async (password, salt) => {
        if (!window.crypto || !crypto.subtle) throw new Error("crypto");
        return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + password)));
    };
    const existsAccount = correo => (read("synergia_cuentas") || []).some(c => c.correo === correo);
    const createAccount = async ({ clave, ...datos }) => {
        const salt = crypto.getRandomValues(new Uint8Array(8)).join("");
        const cuentas = read("synergia_cuentas") || [];
        cuentas.push({ ...datos, salt, clave: await hash(clave, salt), fecha: new Date().toISOString() });
        if (!write("synergia_cuentas", cuentas)) throw new Error("storage");
        writeSession({ nombre: datos.nombre, correo: datos.correo, universidad: datos.universidad, ciclo: datos.ciclo });
    };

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
            } else if (input.name === "clave" && input.value.length < 8) {
                message = "Usa al menos 8 caracteres.";
            } else if (input.name === "clave2" && input.value !== joinForm.elements.clave.value) {
                message = "Las contraseñas no coinciden.";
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
                ciclo: data.ciclo,
                interes: data.interes,
                fecha: new Date().toISOString()
            };

            if (existsAccount(record.correo)) {
                status.className = "form-status error";
                status.textContent = "Ese correo ya tiene una cuenta. Inicia sesión.";
                return;
            }

            submitButton.disabled = true;
            status.textContent = "Enviando tu registro...";

            try {
                const endpoint = joinForm.dataset.endpoint;

                if (endpoint) {
                    // La contraseña nunca se envía al servicio de registros
                    const response = await fetch(endpoint, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(record)
                    });
                    if (!response.ok) throw new Error("Respuesta no válida");
                }

                await createAccount({ ...record, clave: data.clave });
                joinForm.reset();
                fields.forEach(input => setError(input, ""));
                setTimeout(() => { window.location.href = "perfil.html"; }, 900);
                status.className = "form-status ok";
                status.textContent = "¡Listo, " + record.nombre.split(" ")[0] + "! Abriendo tu perfil...";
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
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        const DEMO = { nombre: "Valeria Fernandez Vargas", correo: "valeriafv@gmail.com", universidad: "Universidad Tecnológica del Perú", demo: true };
        let lastFocus = null;

        const goProfile = () => { window.location.href = "perfil.html"; };

        const showTab = name => {
            tabs.forEach(tab => {
                const on = tab.dataset.tab === name;
                tab.classList.toggle("active", on);
                tab.setAttribute("aria-selected", on);
            });
            forms.forEach(form => { form.hidden = form.dataset.panel !== name; });
        };

        const user = readSession();
        if (user && navAuth) {
            navAuth.firstChild.textContent = "Mi perfil · " + user.nombre.split(" ")[0] + " ";
        }

        const openModal = () => {
            lastFocus = document.activeElement;
            authModal.hidden = false;
            document.body.classList.add("modal-open");
            const visible = forms.find(f => !f.hidden);
            if (visible) visible.querySelector("input").focus();
        };

        const closeModal = () => {
            authModal.hidden = true;
            document.body.classList.remove("modal-open");
            if (lastFocus) lastFocus.focus();
        };

        document.querySelectorAll('a[href="#unete"]').forEach(link => {
            if (link.closest(".footer")) return;
            link.addEventListener("click", event => {
                event.preventDefault();
                if (readSession()) goProfile(); else openModal();
            });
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
            form.querySelectorAll("input:not([type=checkbox]), select").forEach(input => {
                const v = input.value.trim();
                let msg = "";
                if (!v) msg = "Este campo es obligatorio.";
                else if (input.name === "nombre" && v.length < 3) msg = "Escribe tu nombre completo.";
                else if (input.name === "correo" && !emailRe.test(v)) msg = "Ingresa un correo válido.";
                else if (form.id === "signupForm" && input.name === "clave" && input.value.length < 8) msg = "Usa al menos 8 caracteres.";
                else if (input.name === "clave2" && input.value !== form.elements.clave.value) msg = "Las contraseñas no coinciden.";
                ok = fail(input, msg) && ok;
            });
            const acepto = form.elements.acepto;
            if (acepto) {
                form.querySelector(".check-error").textContent = acepto.checked ? "" : "Debes aceptar para registrarte.";
                acepto.setAttribute("aria-invalid", acepto.checked ? "false" : "true");
                ok = acepto.checked && ok;
            }
            if (!ok) { const bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); }
            return ok;
        };

        document.getElementById("signupForm").addEventListener("submit", async event => {
            event.preventDefault();
            const form = event.target;
            say(form, "");
            if (!check(form)) return;
            const correo = form.elements.correo.value.trim().toLowerCase();
            if (existsAccount(correo)) { say(form, "Ese correo ya tiene una cuenta. Inicia sesión.", "error"); return; }
            try {
                await createAccount({ nombre: form.elements.nombre.value.trim(), correo, universidad: form.elements.universidad.value.trim(), ciclo: form.elements.ciclo.value, clave: form.elements.clave.value });
                say(form, "¡Cuenta creada! Abriendo tu perfil...", "ok");
                goProfile();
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
            const cuenta = (read("synergia_cuentas") || []).find(c => c.correo === correo);
            try {
                if (!cuenta || (await hash(form.elements.clave.value, cuenta.salt)) !== cuenta.clave) {
                    say(form, "Correo o contraseña incorrectos.", "error");
                    return;
                }
                writeSession({ nombre: cuenta.nombre, correo, universidad: cuenta.universidad || "", ciclo: cuenta.ciclo || "" });
                goProfile();
            } catch (e) {
                say(form, "No se pudo iniciar sesión. Abre el sitio con https.", "error");
            }
        });

        // Sin sesión iniciada, se pide iniciar sesión al abrir la página
        if (!user) openModal();

        document.getElementById("demoBtn").addEventListener("click", () => {
            writeSession(DEMO);
            goProfile();
        });
    }

});
