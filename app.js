{
  const $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  // Dibuja un movimiento de la app dentro de un <svg>, interpolando entre sus cuadros.
  const crear = (svg) => {
    let mov, inicio = 0, visible = true, partes = [];
    const nuevo = (tag, clase) => { const e = document.createElementNS(NS, tag); if (clase) for (const k in clase) e.setAttribute(k, clase[k]); svg.append(e); return e; };
    const linea = (color, ancho) => nuevo("polyline", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", style: `stroke:${color}`, "stroke-width": ancho });
    const puntos = (a) => { let s = ""; for (let i = 0; i < a.length; i += 2) s += `${a[i].toFixed(3)},${(-a[i + 1]).toFixed(3)} `; return s; };
    const mezcla = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

    const poner = (nombre, sinBarra) => {
      mov = MOVIMIENTOS[nombre]; svg.replaceChildren(); partes = []; inicio = performance.now();
      const [x0, y0, x1, y1] = mov.caja;
      svg.setAttribute("viewBox", `${x0} ${-y1} ${x1 - x0} ${y1 - y0}`);
      svg.setAttribute("preserveAspectRatio", sinBarra ? "xMidYMin meet" : "xMidYMid meet");
      if (y0 <= 0 && !sinBarra) linea("var(--linea)", .06).setAttribute("points", `${x0},0 ${x1},0`);
      const frente = mov.vista === "FRONT";
      const barras = [];
      for (const [tipo, ...p] of mov.objetos) {
        if (tipo === "punto") barras.push(p);
        else if (!sinBarra) linea(tipo === "linea" ? "var(--acento)" : "var(--linea)", .2).setAttribute("points", puntos(p));
      }
      const lejos = frente ? "var(--tinta)" : "var(--gris)";
      const borde = svg.id === "colgado" ? "var(--fondo)" : "var(--alto)";
      const miembro = (i, color, ancho) => { partes.push([linea(borde, ancho + .18), i], [linea(color, ancho), i]); };
      miembro(0, lejos, .38);
      if (!frente) miembro(1, lejos, .32);
      miembro(2, "var(--tinta)", .42);
      partes.push([linea("var(--tinta)", .62), 3]);
      if (frente) partes.push([linea("var(--tinta)", .5), "hombros"]);
      partes.push([nuevo("circle", { r: .55, style: `fill:${borde}` }), "cabeza"], [nuevo("circle", { r: .46, style: "fill:var(--tinta)" }), "cabeza"]);
      if (frente) miembro(1, "var(--tinta)", .34);
      miembro(4, "var(--tinta)", .34);
      mov.cuadros[0][6].forEach((m, i) => partes.push([linea(m[5] ? "var(--rojo)" : "var(--claro)", m[4]), "m" + i]));
      if (!sinBarra) for (const [x, y] of barras) nuevo("circle", { cx: x, cy: -y, r: .2, style: "fill:var(--acento)" });
      pintar(quieto.matches ? mov.ms * .5 : 0);
    };

    const pintar = (ms) => {
      const n = mov.cuadros.length, f = (ms % mov.ms) / mov.ms * n, i = Math.floor(f) % n, t = f - Math.floor(f);
      const a = mov.cuadros[i], b = mov.cuadros[(i + 1) % n];
      const c = a.slice(0, 6).map((x, k) => mezcla(x, b[k], t));
      for (const [e, que] of partes) {
        if (que === "cabeza") { e.setAttribute("cx", c[5][0]); e.setAttribute("cy", -c[5][1]); }
        else if (que === "hombros") e.setAttribute("points", puntos([c[1][0], c[1][1], c[4][0], c[4][1]]));
        else if (typeof que === "string") { const k = +que.slice(1), m = a[6][k], o = b[6][k]; if (m) e.setAttribute("points", puntos(mezcla(m.slice(0, 4), (o || m).slice(0, 4), t))); }
        else e.setAttribute("points", puntos(c[que]));
      }
    };

    new IntersectionObserver(([x]) => { visible = x.isIntersecting; }).observe(svg);
    const paso = (ahora) => { if (visible && mov && !quieto.matches) pintar(Math.max(0, ahora - inicio)); requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    return { poner, get mov() { return mov; } };
  };

  // Mismos cortes que usa la app para ubicar el camino de tirón.
  const niveles = [
    [14, "archerPull", "dominada arquera", "2 a 6 repeticiones por serie. Subes hacia una mano mientras la otra se estira."],
    [7, "pullUp", "dominada", "3 a 10 repeticiones por serie. Llevas los codos hacia las costillas."],
    [4, "chinUp", "dominada supina", "3 a 8 repeticiones por serie, con las palmas hacia ti."],
    [1, "negativePull", "dominada negativa", "3 a 6 repeticiones por serie. Subes con un salto y bajas lento."],
    [0, "activeHang", "colgada activa", "15 a 40 segundos por serie. Te cuelgas y bajas los hombros."],
  ];
  const colgado = crear($("colgado")), control = $("dominadas");
  let actual = "";
  const alinear = () => {
    // La barra cruza toda la página justo a la altura de las manos.
    const o = colgado.mov.objetos.find((x) => x[0] !== "caja"); if (!o) return;
    const m = $("colgado").getScreenCTM(); if (!m) return;
    const y = m.d * -o[2] + m.f - document.querySelector(".hero").getBoundingClientRect().top;
    document.querySelector(".hero").style.setProperty("--barra", `${y - 5}px`);
  };
  const responder = () => {
    const n = +control.value, [, id, nombre, texto] = niveles.find((x) => n >= x[0]);
    $("numero").textContent = n;
    if (id === actual) return;
    actual = id; colgado.poner(id, true); alinear();
    $("colgado").setAttribute("aria-label", `Figura haciendo: ${nombre}`);
    $("respuesta").innerHTML = `Empiezas con la <b>${nombre}</b>: ${texto}`;
  };
  control.addEventListener("input", responder); responder();
  addEventListener("resize", alinear); document.fonts?.ready.then(alinear);

  const ejercicios = [
    ["push", "Flexión", "Pecho medio y tríceps. Ayudan hombro anterior, serrato y abdomen."],
    ["pullUp", "Dominada", "Dorsales y bíceps. Ayudan espalda media, antebrazo y hombro posterior."],
    ["squat", "Sentadilla", "Cuádriceps y glúteos. Ayudan femorales y abdomen."],
    ["barDip", "Fondos en paralelas", "Pecho inferior y tríceps. Ayuda el hombro anterior."],
    ["lSit", "L-sit", "Abdomen y flexores de cadera. Ayudan tríceps, cuádriceps y dorsales."],
    ["wallHandstand", "Parada de manos en la pared", "Hombro anterior y trapecio superior. Ayudan tríceps, serrato, abdomen y antebrazo."],
    ["frontLever", "Front lever", "Dorsales y abdomen. Ayudan espalda media, hombro posterior, tríceps y glúteos."]
  ];
  const ejemplo = crear($("ejemplo"));
  const elegir = (i) => {
    const [id, nombre, musculos] = ejercicios[i];
    ejemplo.poner(id); $("nombre").textContent = nombre; $("musculos").textContent = musculos;
    $("ejemplo").setAttribute("aria-label", `Figura haciendo: ${nombre}`);
    [...$("lista").children].forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  };
  ejercicios.forEach(([, nombre], i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = nombre; b.onclick = () => elegir(i); $("lista").append(b); });
  elegir(0);

  fetch("https://api.github.com/repos/JansenDev/barra-libre-web/releases/latest").then((r) => r.ok ? r.json() : null).then((r) => {
    const a = r?.assets?.find((x) => x.name === "BarraLibre.apk");
    if (a) $("version").textContent = `Gratis. Versión ${r.tag_name.replace("v", "")}, ${(a.size / 1e6).toFixed(1).replace(".", ",")} MB. Para Android 8 o posterior.`;
  }).catch(() => {});
}
