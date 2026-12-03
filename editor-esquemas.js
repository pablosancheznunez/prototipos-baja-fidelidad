/* Editor de esquemas de página (wireframes) para el libro.
   - Añade bloques desde la paleta, muévelos arrastrando o con las flechas,
     cambia su tamaño con el tirador o con Mayús + flechas.
   - Revisa problemas frecuentes y exporta el esquema en SVG o PNG.
   - Se guarda solo en este navegador (localStorage). Sin dependencias externas. */
(function () {
  "use strict";
  var raiz = document.getElementById("editor-esquemas");
  if (!raiz) return;

  var NS = "http://www.w3.org/2000/svg";
  var REJILLA = 8;
  var LIENZOS = {
    movil: { w: 360, h: 720, cols: 4, margen: 16, medianil: 16, nombre: "Móvil (360 × 720)" },
    escritorio: { w: 1024, h: 720, cols: 12, margen: 32, medianil: 24, nombre: "Escritorio (1024 × 720)" }
  };
  var TIPOS = {
    cabecera: { nombre: "Cabecera", w: 360, h: 56, texto: "Logotipo   ·   Menú" },
    buscador: { nombre: "Buscador", w: 320, h: 48, texto: "Buscar…" },
    titulo: { nombre: "Título", w: 280, h: 40, texto: "Título de la página" },
    texto: { nombre: "Párrafo", w: 320, h: 88, texto: "" },
    imagen: { nombre: "Imagen", w: 320, h: 160, texto: "" },
    tarjeta: { nombre: "Tarjeta", w: 320, h: 120, texto: "Tarjeta" },
    lista: { nombre: "Lista", w: 320, h: 168, texto: "" },
    campo: { nombre: "Campo de formulario", w: 320, h: 64, texto: "Etiqueta del campo" },
    boton: { nombre: "Botón principal", w: 200, h: 48, texto: "Acción principal" },
    secundario: { nombre: "Botón secundario", w: 160, h: 48, texto: "Cancelar" },
    pestanas: { nombre: "Barra de pestañas", w: 360, h: 64, texto: "Inicio · Buscar · Reservas · Perfil" },
    aviso: { nombre: "Aviso / mensaje", w: 320, h: 56, texto: "Mensaje de estado" }
  };
  var PLANTILLA = { lienzo: "movil", bloques: [
    { tipo: "cabecera", x: 0, y: 0, w: 360, h: 56, texto: "ReservaSala   ·   Menú" },
    { tipo: "titulo", x: 16, y: 72, w: 280, h: 40, texto: "Reservar una sala" },
    { tipo: "buscador", x: 16, y: 128, w: 328, h: 48, texto: "Buscar sala o fecha…" },
    { tipo: "lista", x: 16, y: 192, w: 328, h: 264, texto: "" },
    { tipo: "boton", x: 16, y: 576, w: 328, h: 48, texto: "Reservar" },
    { tipo: "pestanas", x: 0, y: 656, w: 360, h: 64, texto: "Inicio · Buscar · Reservas · Perfil" }
  ] };

  var CLAVE = "editor-esquemas-v1";
  var estado;
  try { estado = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { estado = null; }
  if (!estado || !estado.bloques) estado = JSON.parse(JSON.stringify(PLANTILLA));
  var sel = -1;

  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) {} }
  function el(tag, attrs, padre) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(n);
    return n;
  }
  function h(tag, attrs, html) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function ajusta(v) { return Math.round(v / REJILLA) * REJILLA; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- interfaz ----------
  raiz.innerHTML = "";
  raiz.classList.add("ee");
  var barra = h("div", { class: "ee-barra" });
  var selLienzo = h("select", { "aria-label": "Tamaño del lienzo" });
  Object.keys(LIENZOS).forEach(function (k) { var o = h("option", { value: k }, LIENZOS[k].nombre); selLienzo.appendChild(o); });
  selLienzo.value = estado.lienzo;
  var chkRej = h("input", { type: "checkbox", id: "ee-columnas", checked: "" });
  var lblRej = h("label", { for: "ee-columnas" }, " Columnas");
  var bSvg = h("button", { type: "button", class: "btn btn-sm btn-outline-primary" }, "Descargar SVG");
  var bPng = h("button", { type: "button", class: "btn btn-sm btn-outline-primary" }, "Descargar PNG");
  var bEj = h("button", { type: "button", class: "btn btn-sm btn-outline-secondary" }, "Cargar ejemplo");
  var bVaciar = h("button", { type: "button", class: "btn btn-sm btn-outline-secondary" }, "Vaciar");
  [selLienzo, h("span", { class: "ee-sep" }), chkRej, lblRej, h("span", { class: "ee-sep" }), bEj, bVaciar, bSvg, bPng].forEach(function (n) { barra.appendChild(n); });

  var paleta = h("div", { class: "ee-paleta", role: "group", "aria-label": "Añadir bloques" });
  paleta.appendChild(h("div", { class: "ee-titulo" }, "Añadir"));
  Object.keys(TIPOS).forEach(function (k) {
    var b = h("button", { type: "button", class: "ee-pieza", "data-tipo": k }, esc(TIPOS[k].nombre));
    paleta.appendChild(b);
  });

  var zona = h("div", { class: "ee-zona" });
  var svg = el("svg", { class: "ee-lienzo", role: "application", "aria-label": "Lienzo del esquema. Selecciona un bloque y usa las flechas para moverlo; Mayúsculas y flechas para cambiar su tamaño; Suprimir para borrarlo." });
  zona.appendChild(svg);

  var panel = h("div", { class: "ee-panel" });
  var propTit = h("div", { class: "ee-titulo" }, "Bloque seleccionado");
  var propTxt = h("input", { type: "text", "aria-label": "Texto del bloque seleccionado", placeholder: "Selecciona un bloque", disabled: "" });
  var propPos = h("div", { class: "ee-pos", "aria-live": "polite" }, "");
  var bBorrar = h("button", { type: "button", class: "btn btn-sm btn-outline-danger", disabled: "" }, "Borrar bloque");
  var bDup = h("button", { type: "button", class: "btn btn-sm btn-outline-secondary", disabled: "" }, "Duplicar");
  var revTit = h("div", { class: "ee-titulo" }, "Revisión");
  var revLista = h("ul", { class: "ee-revision", "aria-live": "polite" });
  [propTit, propTxt, propPos, h("div", { class: "ee-acciones" }), revTit, revLista].forEach(function (n) { panel.appendChild(n); });
  panel.querySelector(".ee-acciones").appendChild(bDup);
  panel.querySelector(".ee-acciones").appendChild(bBorrar);

  var cuerpo = h("div", { class: "ee-cuerpo" });
  cuerpo.appendChild(paleta); cuerpo.appendChild(zona); cuerpo.appendChild(panel);
  raiz.appendChild(barra); raiz.appendChild(cuerpo);
  raiz.appendChild(h("p", { class: "ee-ayuda" }, "Arrastra los bloques para colocarlos y usa el tirador de la esquina para cambiar su tamaño. Con teclado: <kbd>Tab</kbd> para elegir un bloque, flechas para moverlo, <kbd>Mayús</kbd> + flechas para el tamaño y <kbd>Supr</kbd> para borrarlo. El esquema se guarda en este navegador."));

  // ---------- dibujo ----------
  function lineas(g, x, y, w, n, alto) {
    for (var i = 0; i < n; i++) {
      var ancho = i === n - 1 ? w * 0.6 : w;
      el("rect", { x: x, y: y + i * alto, width: Math.max(0, ancho), height: 6, rx: 3, fill: "#c9c7c1" }, g);
    }
  }
  function texto(g, x, y, t, tam, peso, color) {
    var n = el("text", { x: x, y: y, "font-size": tam || 13, "font-family": "Helvetica, Arial, sans-serif", fill: color || "#45433f" }, g);
    if (peso) n.setAttribute("font-weight", peso);
    n.textContent = t;
    return n;
  }
  function dibujaBloque(g, b) {
    var x = b.x, y = b.y, w = b.w, hh = b.h, t = b.texto || "";
    var gris = "#eceae5", borde = "#8a8780", azul = "#2a5db0";
    switch (b.tipo) {
      case "cabecera":
        el("rect", { x: x, y: y, width: w, height: hh, fill: "#dcdad4", stroke: borde }, g);
        texto(g, x + 16, y + hh / 2 + 5, t, 14, 600); break;
      case "buscador":
        el("rect", { x: x, y: y, width: w, height: hh, rx: hh / 2, fill: "#fff", stroke: borde }, g);
        el("circle", { cx: x + 22, cy: y + hh / 2, r: 7, fill: "none", stroke: borde, "stroke-width": 2 }, g);
        texto(g, x + 38, y + hh / 2 + 5, t, 13, null, "#77746d"); break;
      case "titulo":
        texto(g, x, y + hh * 0.7, t, Math.min(26, hh * 0.6), 700, "#2b2a27"); break;
      case "texto":
        lineas(g, x, y + 4, w, Math.max(1, Math.floor((hh - 4) / 14)), 14); break;
      case "imagen":
        el("rect", { x: x, y: y, width: w, height: hh, fill: gris, stroke: borde }, g);
        el("line", { x1: x, y1: y, x2: x + w, y2: y + hh, stroke: borde }, g);
        el("line", { x1: x + w, y1: y, x2: x, y2: y + hh, stroke: borde }, g); break;
      case "tarjeta":
        el("rect", { x: x, y: y, width: w, height: hh, rx: 8, fill: "#fff", stroke: borde }, g);
        el("rect", { x: x + 12, y: y + 12, width: Math.min(72, w / 3), height: hh - 24, fill: gris, stroke: borde }, g);
        texto(g, x + Math.min(72, w / 3) + 24, y + 30, t, 14, 600);
        lineas(g, x + Math.min(72, w / 3) + 24, y + 44, w - Math.min(72, w / 3) - 40, Math.max(1, Math.floor((hh - 56) / 14)), 14); break;
      case "lista":
        var filas = Math.max(1, Math.floor(hh / 56));
        for (var i = 0; i < filas; i++) {
          var yy = y + i * (hh / filas);
          el("rect", { x: x, y: yy, width: w, height: hh / filas, fill: "#fff", stroke: "#d6d3cc" }, g);
          el("rect", { x: x + 10, y: yy + 10, width: 36, height: hh / filas - 20, fill: gris, stroke: borde }, g);
          lineas(g, x + 56, yy + 16, w - 72, 2, 14);
        }
        break;
      case "campo":
        texto(g, x, y + 14, t, 12, 600);
        el("rect", { x: x, y: y + 22, width: w, height: hh - 22, rx: 4, fill: "#fff", stroke: borde }, g); break;
      case "boton":
        el("rect", { x: x, y: y, width: w, height: hh, rx: 6, fill: azul }, g);
        texto(g, x + w / 2, y + hh / 2 + 5, t, 14, 600, "#fff").setAttribute("text-anchor", "middle"); break;
      case "secundario":
        el("rect", { x: x, y: y, width: w, height: hh, rx: 6, fill: "#fff", stroke: azul, "stroke-width": 2 }, g);
        texto(g, x + w / 2, y + hh / 2 + 5, t, 14, 600, azul).setAttribute("text-anchor", "middle"); break;
      case "pestanas":
        el("rect", { x: x, y: y, width: w, height: hh, fill: "#f4f3ef", stroke: borde }, g);
        var partes = t.split("·").map(function (s) { return s.trim(); }).filter(Boolean);
        partes.forEach(function (p, i) {
          var cx = x + (i + 0.5) * w / partes.length;
          el("circle", { cx: cx, cy: y + hh / 2 - 8, r: 7, fill: i === 0 ? azul : "#b3b0a8" }, g);
          texto(g, cx, y + hh / 2 + 16, p, 11).setAttribute("text-anchor", "middle");
        });
        break;
      case "aviso":
        el("rect", { x: x, y: y, width: w, height: hh, rx: 6, fill: "#fff6e0", stroke: "#c98a00" }, g);
        texto(g, x + 14, y + hh / 2 + 5, "⚠ " + t, 13); break;
    }
  }

  function dibuja(conControles) {
    var L = LIENZOS[estado.lienzo];
    svg.setAttribute("viewBox", "0 0 " + L.w + " " + L.h);
    svg.setAttribute("width", L.w);
    svg.setAttribute("height", L.h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    el("rect", { x: 0, y: 0, width: L.w, height: L.h, fill: "#fff", stroke: "#8a8780" }, svg);
    if (conControles && chkRej.checked) {
      var anchoCol = (L.w - 2 * L.margen - (L.cols - 1) * L.medianil) / L.cols;
      for (var c = 0; c < L.cols; c++) {
        el("rect", { x: L.margen + c * (anchoCol + L.medianil), y: 0, width: anchoCol, height: L.h, fill: "rgba(220,60,60,.07)", "class": "ee-col" }, svg);
      }
    }
    estado.bloques.forEach(function (b, i) {
      var g = el("g", { "class": "ee-bloque" + (i === sel ? " ee-sel" : ""), "data-i": i }, svg);
      if (conControles) {
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-label", TIPOS[b.tipo].nombre + (b.texto ? ": " + b.texto : "") + ", x " + b.x + ", y " + b.y + ", " + b.w + " por " + b.h);
      }
      dibujaBloque(g, b);
      if (conControles) {
        el("rect", { x: b.x, y: b.y, width: b.w, height: b.h, fill: "transparent", "class": "ee-caja" }, g);
        if (i === sel) {
          el("rect", { x: b.x - 2, y: b.y - 2, width: b.w + 4, height: b.h + 4, fill: "none", stroke: "#d6336c", "stroke-width": 2, "stroke-dasharray": "5 3" }, g);
          el("rect", { x: b.x + b.w - 7, y: b.y + b.h - 7, width: 14, height: 14, fill: "#d6336c", "class": "ee-tirador" }, g);
        }
      }
    });
  }

  function revisa() {
    var L = LIENZOS[estado.lienzo], avisos = [];
    var bs = estado.bloques;
    if (!bs.length) avisos.push(["info", "El lienzo está vacío: añade bloques desde la paleta."]);
    var principales = bs.filter(function (b) { return b.tipo === "boton"; }).length;
    if (bs.length && principales === 0) avisos.push(["mal", "No hay ningún botón principal: ¿cuál es la acción de esta pantalla?"]);
    if (principales > 1) avisos.push(["mal", "Hay " + principales + " botones principales: compiten por la atención. Deja uno y convierte el resto en secundarios."]);
    bs.forEach(function (b) {
      if (b.x < 0 || b.y < 0 || b.x + b.w > L.w || b.y + b.h > L.h) avisos.push(["mal", TIPOS[b.tipo].nombre + " se sale del lienzo."]);
      if (estado.lienzo === "movil" && (b.tipo === "boton" || b.tipo === "secundario") && (b.h < 44 || b.w < 44))
        avisos.push(["mal", TIPOS[b.tipo].nombre + " mide menos de 44 px: es difícil de pulsar con el dedo (WCAG 2.5.8 pide al menos 24 px; las guías móviles, 44-48)."]);
      if (b.tipo === "campo" && !(b.texto || "").trim()) avisos.push(["mal", "Hay un campo sin etiqueta visible."]);
    });
    for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) {
      var a = bs[i], b = bs[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)
        avisos.push(["mal", TIPOS[a.tipo].nombre + " y " + TIPOS[b.tipo].nombre.toLowerCase() + " se solapan."]);
    }
    if (estado.lienzo === "movil") {
      var abajo = bs.filter(function (b) { return b.tipo === "boton" && b.y + b.h > L.h * 0.55; }).length;
      if (principales && abajo) avisos.push(["bien", "El botón principal está en la mitad inferior, al alcance del pulgar."]);
    }
    if (bs.length && !avisos.some(function (a) { return a[0] === "mal"; })) avisos.push(["bien", "Sin problemas evidentes. Ahora prueba el esquema con alguien: ¿entiende para qué sirve la pantalla en cinco segundos?"]);
    revLista.innerHTML = avisos.map(function (a) { return '<li class="ee-' + a[0] + '">' + esc(a[1]) + "</li>"; }).join("");
  }

  function panelSel() {
    var b = estado.bloques[sel];
    propTxt.disabled = bBorrar.disabled = bDup.disabled = !b;
    propTxt.value = b ? b.texto || "" : "";
    propTxt.placeholder = b ? "(sin texto)" : "Selecciona un bloque";
    propTit.textContent = b ? "Bloque seleccionado: " + TIPOS[b.tipo].nombre : "Bloque seleccionado";
    propPos.textContent = b ? "x " + b.x + " · y " + b.y + " · " + b.w + " × " + b.h + " px" : "";
  }
  function todo(enfocar) {
    dibuja(true); revisa(); panelSel(); guardar();
    if (enfocar && sel >= 0) { var g = svg.querySelector('[data-i="' + sel + '"]'); if (g) g.focus(); }
  }

  // ---------- interacción ----------
  paleta.addEventListener("click", function (e) {
    var b = e.target.closest(".ee-pieza"); if (!b) return;
    var t = TIPOS[b.dataset.tipo], L = LIENZOS[estado.lienzo];
    var ultimo = estado.bloques.reduce(function (m, x) { return Math.max(m, x.y + x.h); }, 0);
    var w = Math.min(t.w, L.w - (t.w >= L.w ? 0 : 2 * L.margen));
    var x = t.w >= 360 && estado.lienzo === "movil" ? 0 : L.margen;
    if (estado.lienzo === "escritorio" && (b.dataset.tipo === "cabecera" || b.dataset.tipo === "pestanas")) { x = 0; w = L.w; }
    estado.bloques.push({ tipo: b.dataset.tipo, x: x, y: ajusta(Math.min(ultimo + 16, L.h - t.h)), w: w, h: t.h, texto: t.texto });
    sel = estado.bloques.length - 1;
    todo(true);
  });
  selLienzo.addEventListener("change", function () { estado.lienzo = selLienzo.value; todo(); });
  chkRej.addEventListener("change", function () { dibuja(true); });
  bEj.addEventListener("click", function () { estado = JSON.parse(JSON.stringify(PLANTILLA)); selLienzo.value = estado.lienzo; sel = -1; todo(); });
  bVaciar.addEventListener("click", function () { estado.bloques = []; sel = -1; todo(); });
  bBorrar.addEventListener("click", function () { if (sel < 0) return; estado.bloques.splice(sel, 1); sel = -1; todo(); });
  bDup.addEventListener("click", function () {
    if (sel < 0) return;
    var c = JSON.parse(JSON.stringify(estado.bloques[sel])); c.x += 16; c.y += 16;
    estado.bloques.push(c); sel = estado.bloques.length - 1; todo(true);
  });
  propTxt.addEventListener("input", function () { if (sel < 0) return; estado.bloques[sel].texto = propTxt.value; dibuja(true); revisa(); guardar(); });

  function punto(e) {
    var r = svg.getBoundingClientRect(), L = LIENZOS[estado.lienzo];
    return { x: (e.clientX - r.left) * L.w / r.width, y: (e.clientY - r.top) * L.h / r.height };
  }
  var arrastre = null;
  svg.addEventListener("pointerdown", function (e) {
    var g = e.target.closest(".ee-bloque");
    if (!g) { sel = -1; todo(); return; }
    sel = +g.dataset.i;
    var b = estado.bloques[sel], p = punto(e);
    arrastre = { modo: e.target.classList.contains("ee-tirador") ? "tam" : "mover", p0: p, b0: { x: b.x, y: b.y, w: b.w, h: b.h } };
    svg.setPointerCapture(e.pointerId);
    todo(true);
    e.preventDefault();
  });
  svg.addEventListener("pointermove", function (e) {
    if (!arrastre || sel < 0) return;
    var p = punto(e), b = estado.bloques[sel], dx = p.x - arrastre.p0.x, dy = p.y - arrastre.p0.y;
    if (arrastre.modo === "mover") { b.x = ajusta(arrastre.b0.x + dx); b.y = ajusta(arrastre.b0.y + dy); }
    else { b.w = Math.max(REJILLA * 3, ajusta(arrastre.b0.w + dx)); b.h = Math.max(REJILLA * 2, ajusta(arrastre.b0.h + dy)); }
    dibuja(true); panelSel();
  });
  function fin() { if (arrastre) { arrastre = null; todo(true); } }
  svg.addEventListener("pointerup", fin);
  svg.addEventListener("pointercancel", fin);
  svg.addEventListener("focusin", function (e) {
    var g = e.target.closest(".ee-bloque"); if (!g || +g.dataset.i === sel) return;
    sel = +g.dataset.i; todo(true);
  });
  svg.addEventListener("keydown", function (e) {
    if (sel < 0) return;
    var b = estado.bloques[sel], paso = REJILLA, usado = true;
    var d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
    if (d && e.shiftKey) { b.w = Math.max(REJILLA * 3, b.w + d[0]); b.h = Math.max(REJILLA * 2, b.h + d[1]); }
    else if (d) { b.x += d[0]; b.y += d[1]; }
    else if (e.key === "Delete" || e.key === "Backspace") { estado.bloques.splice(sel, 1); sel = -1; }
    else usado = false;
    if (usado) { e.preventDefault(); todo(true); }
  });

  // ---------- exportar ----------
  function svgLimpio() {
    var s = sel; sel = -1; dibuja(false);
    var copia = svg.cloneNode(true);
    copia.setAttribute("xmlns", NS);
    copia.removeAttribute("class"); copia.removeAttribute("role"); copia.removeAttribute("aria-label");
    var txt = new XMLSerializer().serializeToString(copia);
    sel = s; dibuja(true);
    return txt;
  }
  function descarga(url, nombre) {
    var a = document.createElement("a"); a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
  }
  bSvg.addEventListener("click", function () {
    var url = URL.createObjectURL(new Blob([svgLimpio()], { type: "image/svg+xml" }));
    descarga(url, "esquema.svg"); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });
  bPng.addEventListener("click", function () {
    var L = LIENZOS[estado.lienzo], img = new Image();
    var url = URL.createObjectURL(new Blob([svgLimpio()], { type: "image/svg+xml" }));
    img.onload = function () {
      var c = document.createElement("canvas"); c.width = L.w * 2; c.height = L.h * 2;
      var ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      descarga(c.toDataURL("image/png"), "esquema.png");
    };
    img.src = url;
  });

  todo();
  window.EditorEsquemas = { estado: function () { return estado; } };
})();
