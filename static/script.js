"use strict";
const form = document.querySelector("#point-form"),
    errors = document.querySelector("#errors"),
    tbody = document.querySelector("#results-body"),
    plot = document.querySelector("#plot");
let x = null,
    results = [],
    busy = false;
const rInputs = [...document.querySelectorAll("[name=r]")];

const radiusColors = ["#2563eb", "#9333ea", "#0891b2", "#d97706", "#db2777"];
const svgNamespace = "http://www.w3.org/2000/svg";
const plotCenter = 210;
const plotScale = 32;

function svgElement(tag, attributes = {}, text = "") {
    const element = document.createElementNS(svgNamespace, tag);

    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, value);
    }

    element.textContent = text;
    return element;
}

function selectedRadii() {
    return rInputs.filter((input) => input.checked).map((input) => Number(input.value));
}

function drawGrid() {
    const grid = svgElement("g", { class: "plot-grid" });

    for (let value = -5.5; value <= 5.5; value += 0.5) {
        if (value === 0) {
            continue;
        }

        const position = plotCenter + value * plotScale;
        const className = Number.isInteger(value) ? "grid-major" : "grid-minor";
        grid.append(
            svgElement("line", { x1: position, y1: 34, x2: position, y2: 386, class: className }),
            svgElement("line", { x1: 34, y1: position, x2: 386, y2: position, class: className }),
        );
    }

    plot.append(grid);
}

function drawArea(r) {
    const color = radiusColors[r - 1];
    const size = r * plotScale;
    const half = size / 2;
    const c = plotCenter;
    const path = [
        `M ${c - size} ${c} H ${c} V ${c + half} H ${c - size} Z`,
        `M ${c - half} ${c} L ${c} ${c - half} V ${c} Z`,
        `M ${c} ${c} H ${c + half} A ${half} ${half} 0 0 1 ${c} ${c + half} Z`,
    ].join(" ");
    const area = svgElement("path", {
        d: path,
        fill: color,
        "fill-opacity": 0.12,
        stroke: color,
        "stroke-width": 1.5,
        "stroke-linejoin": "round",
        "data-radius": r,
    });
    area.append(svgElement("title", {}, `Область при R = ${r}`));
    plot.append(area);
}

function drawAxes(radii) {
    plot.append(
        svgElement("path", {
            d: "M 24 210 H 398 L 391 206 M 398 210 L 391 214 M 210 396 V 22 L 206 29 M 210 22 L 214 29",
            class: "plot-axes",
        }),
        svgElement("text", { x: 402, y: 203, class: "axis-name" }, "x"),
        svgElement("text", { x: 220, y: 22, class: "axis-name" }, "y"),
        svgElement("text", { x: 202, y: 224, class: "axis-label" }, "0"),
    );

    const marks = new Set([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);

    for (const r of radii) {
        marks.add(r / 2);
        marks.add(-r / 2);
    }

    for (const value of [...marks].sort((a, b) => a - b)) {
        const px = plotCenter + value * plotScale;
        const py = plotCenter - value * plotScale;
        const label = String(value).replace(".", ",");
        plot.append(
            svgElement("path", {
                d: `M ${px} 207 V 213 M 207 ${py} H 213`,
                class: "plot-axes",
            }),
            svgElement("text", { x: px, y: 225, class: "axis-label x-label" }, label),
            svgElement("text", { x: 217, y: py + 3, class: "axis-label" }, label),
        );
    }
}

function drawPoints(radii) {
    const visible = results.filter((item) => radii.includes(Number(item.r)));

    const groups = new Map();

    for (const item of visible) {
        const key = `${Number(item.x)}:${Number(item.y)}`;

        if (!groups.has(key)) {
            groups.set(key, new Map());
        }

        groups.get(key).set(Number(item.r), item);
    }

    for (const group of groups.values()) {
        const items = [...group.values()].sort((a, b) => Number(a.r) - Number(b.r));
        const first = items[0];
        const cx = plotCenter + Number(first.x) * plotScale;
        const cy = plotCenter - Number(first.y) * plotScale;

        for (let index = items.length - 1; index >= 0; index--) {
            const item = items[index];
            const radius = 4.5 + index * 4.5;
            const marker = svgElement("g");
            marker.append(
                svgElement("title", {},
                    `(${item.x}; ${item.y}), R = ${item.r}: ${item.hit ? "попадание" : "промах"}`),
                svgElement("circle", {
                    cx,
                    cy,
                    r: radius,
                    fill: index === 0 ? "white" : "none",
                    stroke: "white",
                    "stroke-width": 5,
                }),
                svgElement("circle", {
                    cx,
                    cy,
                    r: radius,
                    fill: index === 0 ? radiusColors[Number(item.r) - 1] : "none",
                    stroke: radiusColors[Number(item.r) - 1],
                    "stroke-width": 2.5,
                    "stroke-dasharray": item.hit ? "none" : "3 2",
                    "data-point-radius": item.r,
                }),
            );
            plot.append(marker);
        }
    }

    const yText = document.querySelector("#y-value").value.trim().replace(",", ".");
    const y = Number(yText);

    if (x !== null && /^-?\d+(\.\d+)?$/.test(yText) && y > -3 && y < 3) {
        const px = plotCenter + Number(x) * plotScale;
        const py = plotCenter - y * plotScale;
        const preview = svgElement("path", {
            d: `M ${px - 4} ${py - 4} L ${px + 4} ${py + 4} M ${px - 4} ${py + 4} L ${px + 4} ${py - 4}`,
            stroke: "#111827",
            "stroke-width": 2,
            "data-preview": "true",
        });
        preview.append(svgElement("title", {}, "Введённая точка. Нажмите «Проверить»."));
        plot.append(preview);
    }

}

function draw() {
    const radii = selectedRadii();
    plot.replaceChildren();
    drawGrid();

    for (const r of [...radii].reverse()) {
        drawArea(r);
    }

    drawAxes(radii);
    drawPoints(radii);
    const legend = document.querySelector("#plot-legend");
    legend.replaceChildren();

    for (const r of radii) {
        const label = document.createElement("span");
        label.className = "radius-legend";
        label.style.setProperty("--radius-color", radiusColors[r - 1]);
        label.textContent = `R = ${r}`;
        legend.append(label);
    }

    document.querySelector("#plot-caption").textContent = radii.length
        ? ""
        : "Выберите один или несколько R. Шаг сетки — 0,5; масштаб одинаков для всех радиусов.";
}

function render() {
    tbody.replaceChildren();
    for (const item of [...results].reverse()) {
        const tr = document.createElement("tr");
        for (const value of [
            item.x,
            item.y,
            item.r,
            item.hit ? "Попадание" : "Промах",
            new Date(item.timestamp).toLocaleString("ru-RU"),
            item.elapsedMs.toFixed(3),
        ]) {
            const td = document.createElement("td");
            td.textContent = value;
            tr.append(td);
        }
        tr.children[3].dataset.hit = item.hit;
        tbody.append(tr);
    }
    if (!results.length) {
        const tr = tbody.insertRow();
        const td = tr.insertCell();
        td.colSpan = 6;
        td.textContent = "Проверок пока нет";
    }
    draw();
}

async function request(params) {
    if (busy) {
        return;
    }
    busy = true;
    document.querySelectorAll("button").forEach((b) => (b.disabled = true));
    errors.textContent = "";
    try {
        const data = await $.ajax({
            url: form.action,
            type: "POST",
            data: params.toString(),
            contentType: "application/x-www-form-urlencoded; charset=UTF-8",
            dataType: "json",
        });
        results = data.results;
        render();
    } catch (e) {
        errors.textContent =
            e.responseJSON?.error || e.message || "Не удалось связаться с сервером";
    } finally {
        busy = false;
        document.querySelectorAll("button").forEach((b) => (b.disabled = false));
    }
}
document.querySelectorAll("[data-x]").forEach((b) =>
    b.addEventListener("click", () => {
        x = b.dataset.x;
        document
            .querySelectorAll("[data-x]")
            .forEach((el) => el.setAttribute("aria-pressed", String(el === b)));
        draw();
    }),
);
rInputs.forEach((i) =>
    i.addEventListener("change", () => {
        draw();
    }),
);
document.querySelector("#y-value").addEventListener("input", draw);

form.addEventListener("submit", (e) => {
    e.preventDefault();
    const y = document.querySelector("#y-value").value.trim().replace(",", ".");
    const radii = rInputs.filter((i) => i.checked);
    if (
        x === null ||
        !/^\-?\d+(\.\d+)?$/.test(y) ||
        y.length > 64 ||
        !(Number(y) > -3 && Number(y) < 3) ||
        !radii.length
    ) {
        errors.textContent = "Выберите X, введите −3 < Y < 3 и выберите хотя бы один R.";
        return;
    }
    const p = new URLSearchParams({ action: "check", x, y });
    radii.forEach((r) => p.append("r", r.value));
    request(p);
});
document
    .querySelector("#clear-results")
    .addEventListener("click", () => request(new URLSearchParams({ action: "clear" })));
render();
request(new URLSearchParams({ action: "history" }));
