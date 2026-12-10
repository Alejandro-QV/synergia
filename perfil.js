document.addEventListener("DOMContentLoaded", () => {

    const read = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* sin acceso */ } };
    const $ = id => document.getElementById(id);

    let user = null;
    try { user = JSON.parse(sessionStorage.getItem("synergia_sesion") || "null"); } catch (e) { /* sin acceso */ }
    if (!user || !user.correo) { window.location.replace("index.html"); return; }

    $("currentYear").textContent = new Date().getFullYear();
    $("logoutBtn").addEventListener("click", () => {
        try { sessionStorage.removeItem("synergia_sesion"); } catch (e) { /* sin acceso */ }
        window.location.href = "index.html";
    });

    // Datos de la persona
    $("pAvatar").textContent = user.nombre.split(" ").filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
    $("pName").textContent = user.nombre;
    $("pMail").textContent = user.correo;
    $("pUni").textContent = [user.universidad, user.ciclo].filter(Boolean).join(" · ");

    const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const addDays = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
    const today = new Date();
    const mail = user.correo;

    // Racha de uso: un día cuenta si abriste tu perfil
    const usoKey = "synergia_uso_" + mail;
    let uso = read(usoKey);
    if (!uso) uso = user.demo ? [1, 2, 3, 4].map(n => ymd(addDays(today, -n))) : [];
    if (!uso.includes(ymd(today))) uso.push(ymd(today));
    write(usoKey, uso);

    let racha = 0;
    while (uso.includes(ymd(addDays(today, -racha)))) racha++;
    $("streakNum").textContent = racha;
    $("streakTxt").textContent = racha === 1 ? "día seguido" : "días seguidos";

    const monday = addDays(today, -((today.getDay() + 6) % 7));
    const dots = $("weekDots");
    ["L", "M", "X", "J", "V", "S", "D"].forEach((letter, i) => {
        const day = addDays(monday, i);
        const dot = document.createElement("i");
        dot.textContent = letter;
        if (uso.includes(ymd(day))) dot.className = "on";
        if (ymd(day) === ymd(today)) dot.classList.add("today");
        dots.appendChild(dot);
    });

    // Horario semanal
    const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    const horKey = "synergia_horario_" + mail;
    let horario = read(horKey);
    if (!horario) {
        horario = [
            { id: 1, tipo: "Clase", titulo: "Clases (ejemplo)", dias: [0, 1, 2, 3, 4], ini: "08:00", fin: "12:30", ejemplo: true },
            { id: 2, tipo: "Trabajo", titulo: "Trabajo (ejemplo)", dias: [0, 1, 2, 3, 4], ini: "14:00", fin: "18:00", ejemplo: true }
        ];
        write(horKey, horario);
    }

    const toMin = t => { const p = t.split(":"); return Number(p[0]) * 60 + Number(p[1]); };
    const hoyIdx = (today.getDay() + 6) % 7;

    const renderSchedule = () => {
        const board = $("schedBoard");
        board.innerHTML = "";
        DIAS.forEach((name, i) => {
            const col = document.createElement("div");
            col.className = "sched-day" + (i === hoyIdx ? " is-today" : "");
            const head = document.createElement("strong");
            head.textContent = name;
            col.appendChild(head);
            const items = horario.filter(b => b.dias.includes(i)).sort((a, b) => toMin(a.ini) - toMin(b.ini));
            if (!items.length) {
                const empty = document.createElement("span");
                empty.className = "sched-empty";
                empty.textContent = "Libre";
                col.appendChild(empty);
            }
            items.forEach(b => {
                const chip = document.createElement("div");
                chip.className = "sched-chip t-" + b.tipo.toLowerCase();
                const text = document.createElement("span");
                text.textContent = b.titulo;
                const time = document.createElement("small");
                time.textContent = b.ini + " – " + b.fin;
                const del = document.createElement("button");
                del.type = "button";
                del.setAttribute("aria-label", "Quitar " + b.titulo);
                del.textContent = "×";
                del.addEventListener("click", () => {
                    horario = horario.filter(x => x.id !== b.id);
                    write(horKey, horario);
                    renderSchedule();
                    renderRetos();
                });
                chip.append(text, time, del);
                col.appendChild(chip);
            });
            board.appendChild(col);
        });
        $("schedNote").textContent = horario.some(b => b.ejemplo) ? "Los bloques marcados como ejemplo se pueden quitar con ×." : "";
    };

    $("schedForm").addEventListener("submit", event => {
        event.preventDefault();
        const f = event.target;
        const msg = $("schedMsg");
        const titulo = f.elements.titulo.value.trim();
        msg.className = "form-status error";
        if (!titulo) { msg.textContent = "Escribe un nombre para el bloque."; f.elements.titulo.focus(); return; }
        if (!f.elements.ini.value || !f.elements.fin.value || toMin(f.elements.fin.value) <= toMin(f.elements.ini.value)) {
            msg.textContent = "La hora final debe ser posterior a la inicial.";
            return;
        }
        const dia = f.elements.dia.value;
        horario.push({ id: Date.now(), tipo: f.elements.tipo.value, titulo, dias: dia === "lv" ? [0, 1, 2, 3, 4] : [Number(dia)], ini: f.elements.ini.value, fin: f.elements.fin.value });
        write(horKey, horario);
        f.elements.titulo.value = "";
        msg.className = "form-status ok";
        msg.textContent = "Bloque agregado.";
        renderSchedule();
        renderRetos();
    });

    // Retos físicos de hoy, enlazados con tu horario
    const RETOS = [
        { id: "r1", hora: "06:45", txt: "Estiramientos 10 min" },
        { id: "r2", hora: "12:40", txt: "Caminata 15 min" },
        { id: "r3", hora: "18:30", txt: "Caminata activa 20 min" },
        { id: "r4", hora: "21:00", txt: "Sentadillas 3 × 10" }
    ];
    const retosKey = "synergia_retos_" + mail + "_" + ymd(today);
    let hechos = read(retosKey);
    if (!hechos) { hechos = user.demo ? { r1: true, r2: true } : {}; write(retosKey, hechos); }

    function renderRetos() {
        const list = $("retosList");
        list.innerHTML = "";
        let done = 0;
        RETOS.forEach(r => {
            const choque = horario.find(b => b.dias.includes(hoyIdx) && toMin(r.hora) >= toMin(b.ini) && toMin(r.hora) < toMin(b.fin));
            const li = document.createElement("li");
            const label = document.createElement("label");
            const box = document.createElement("input");
            box.type = "checkbox";
            box.checked = Boolean(hechos[r.id]);
            if (box.checked) done++;
            box.addEventListener("change", () => { hechos[r.id] = box.checked; write(retosKey, hechos); renderRetos(); });
            const time = document.createElement("small");
            time.textContent = r.hora;
            label.append(box, document.createTextNode(" " + r.txt));
            li.append(time, label);
            if (choque) {
                const tag = document.createElement("em");
                tag.textContent = "Coincide con: " + choque.titulo;
                li.appendChild(tag);
            }
            list.appendChild(li);
        });
        $("retosCount").textContent = done + "/" + RETOS.length;
        $("retosBar").style.width = (done / RETOS.length * 100) + "%";
    }

    renderSchedule();
    renderRetos();

    // Cronograma de comidas (sin emojis): cada celda permite elegir otra opción
    const COMIDAS = [
        { id: "desayuno", nombre: "Desayuno", hora: "7:15 a. m.", opc: ["Pan con huevo y quinua", "Avena con plátano", "Pan con palta y queso", "Tamal y jugo de papaya", "Pan con tortilla de verduras", "Quinua con leche y pan", "Pan con pollo deshilachado", "Yogur con granola y fruta"] },
        { id: "media-manana", nombre: "Media mañana", hora: "10:30 a. m.", opc: ["Mandarina", "Plátano", "Yogur con fruta", "Manzana y maní", "Papaya picada", "Frutos secos", "Pan con queso fresco", "Galletas integrales y fruta"] },
        { id: "almuerzo", nombre: "Almuerzo", hora: "1:00 p. m.", opc: ["Lentejas con arroz y ensalada", "Tallarines verdes con pollo", "Estofado de pollo con arroz", "Sudado de pescado con arroz", "Ceviche con camote y choclo", "Menestrón", "Arroz con pollo y ensalada", "Frejoles con arroz y ensalada", "Sopa de quinua y ensalada", "Tallarín saltado de verduras"] },
        { id: "media-tarde", nombre: "Media tarde", hora: "4:30 p. m.", opc: ["Frutos secos y fruta", "Pan con queso fresco", "Camote al horno", "Yogur natural", "Choclo con queso", "Fruta de temporada", "Huevo sancochado", "Mazamorra de fruta"] },
        { id: "cena", nombre: "Cena", hora: "8:00 p. m.", opc: ["Sopa de verduras", "Tortilla de verduras con ensalada", "Quinua graneada con huevo", "Pollo al horno con ensalada", "Ensalada de pollo y papa", "Crema de zapallo", "Pescado al horno con verduras", "Caldo ligero con verduras"] }
    ];
    const DIAS_L = ["lunes", "martes", "miércoles", "jueves", "viernes"];
    const OTRA = "__otra";
    const comidasKey = "synergia_comidas_" + mail;
    let elegidas = read(comidasKey) || {};
    const chart = $("mealChart");

    const makeCell = (c, r, d) => {
        const key = r + "-" + d;
        const cell = document.createElement("div");
        cell.className = "mc-cell";
        cell.dataset.d = d;
        if (d === hoyIdx) cell.classList.add("is-today");

        const draw = () => {
            cell.innerHTML = "";
            const actual = elegidas[key] || c.opc[d];
            const text = document.createElement("span");
            text.className = "mc-text";
            text.textContent = actual;
            const sel = document.createElement("select");
            sel.className = "mc-select";
            sel.setAttribute("aria-label", c.nombre + " del " + DIAS_L[d] + ": " + actual);
            (c.opc.includes(actual) ? c.opc : c.opc.concat(actual)).forEach(o => {
                const op = document.createElement("option");
                op.value = o;
                op.textContent = o;
                op.selected = o === actual;
                sel.appendChild(op);
            });
            const otra = document.createElement("option");
            otra.value = OTRA;
            otra.textContent = "Escribir otra opción…";
            sel.appendChild(otra);
            sel.addEventListener("change", () => {
                if (sel.value === OTRA) { escribir(); return; }
                elegidas[key] = sel.value;
                write(comidasKey, elegidas);
                draw();
            });
            cell.append(text, sel);
        };

        const escribir = () => {
            cell.innerHTML = "";
            const input = document.createElement("input");
            input.type = "text";
            input.maxLength = 40;
            input.placeholder = "Tu opción";
            input.className = "mc-input";
            input.setAttribute("aria-label", c.nombre + " del " + DIAS_L[d] + ": escribe tu opción");
            let listo = false;
            const fin = guardar => {
                if (listo) return;
                listo = true;
                const v = input.value.trim();
                if (guardar && v) { elegidas[key] = v; write(comidasKey, elegidas); }
                draw();
            };
            input.addEventListener("keydown", e => {
                if (e.key === "Enter") { e.preventDefault(); fin(true); }
                if (e.key === "Escape") fin(false);
            });
            input.addEventListener("blur", () => fin(true));
            cell.appendChild(input);
            input.focus();
        };

        draw();
        return cell;
    };

    const buildChart = () => {
        chart.innerHTML = "";
        const corner = document.createElement("div");
        corner.className = "mc-corner";
        chart.appendChild(corner);
        DIAS.slice(0, 5).forEach((name, d) => {
            const head = document.createElement("div");
            head.className = "mc-head" + (d === hoyIdx ? " is-today" : "");
            head.textContent = name;
            chart.appendChild(head);
        });
        COMIDAS.forEach((c, r) => {
            const row = document.createElement("div");
            row.className = "mc-row mc-" + c.id;
            const name = document.createElement("strong");
            name.textContent = c.nombre;
            const time = document.createElement("small");
            time.textContent = c.hora;
            row.append(name, time);
            chart.appendChild(row);
            for (let d = 0; d < 5; d++) chart.appendChild(makeCell(c, r, d));
        });
    };

    $("mealReset").addEventListener("click", () => {
        elegidas = {};
        write(comidasKey, elegidas);
        buildChart();
    });
    buildChart();

    // Banner de 30 días: avance según tu racha real
    $("metaTxt").textContent = "Llevas " + Math.min(racha, 30) + " de 30 días";
    $("metaBar").style.width = Math.min(racha / 30, 1) * 100 + "%";
});
