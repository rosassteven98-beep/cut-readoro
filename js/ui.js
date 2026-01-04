// Readoro UI Logic

const UI = {
    renderCutsList: (cuts, onDelete, onUpdate) => {
        const container = document.getElementById('cuts-list');
        container.innerHTML = '';

        cuts.forEach((item, idx) => {
            const row = document.createElement('div');
            row.className = 'table-row';
            row.innerHTML = `
                <div class="col-dim"><input type="number" class="input-naked" value="${item.w}" data-key="w"></div>
                <div class="col-dim"><input type="number" class="input-naked" value="${item.h}" data-key="h"></div>
                <div class="col-qty"><input type="number" class="input-naked center" value="${item.qty}" data-key="qty"></div>
                <div class="col-act">
                    <button class="btn-icon-del" data-idx="${idx}"><i data-lucide="x"></i></button>
                </div>
            `;

            // Edit Handlers
            row.querySelectorAll('input').forEach(input => {
                input.onchange = (e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onUpdate(idx, input.dataset.key, val);
                };
            });

            // Delete Action
            row.querySelector('.btn-icon-del').onclick = () => onDelete(idx);
            container.appendChild(row);
        });

        lucide.createIcons();
    },

    renderStockList: (stocks, onDelete, onUpdate) => {
        const container = document.getElementById('stock-list');
        container.innerHTML = '';

        stocks.forEach((item, idx) => {
            const row = document.createElement('div');
            row.className = 'table-row';
            // Highlight active/first stock 
            if (idx === 0) row.style.background = 'rgba(0,229,255,0.05)';

            row.innerHTML = `
                <div class="col-dim"><input type="number" class="input-naked" value="${item.w}" data-key="w"></div>
                <div class="col-dim"><input type="number" class="input-naked" value="${item.h}" data-key="h"></div>
                <div class="col-qty"><input type="number" class="input-naked center" value="${item.qty}" data-key="qty"></div>
                <div class="col-price"><input type="number" class="input-naked center" value="${item.price}" data-key="price"></div>
                <div class="col-act">
                     <button class="btn-icon-del" data-idx="${idx}"><i data-lucide="x"></i></button>
                </div>
            `;

            // Edit Handlers
            row.querySelectorAll('input').forEach(input => {
                input.onchange = (e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onUpdate(idx, input.dataset.key, val);
                };
            });

            row.querySelector('.btn-icon-del').onclick = () => onDelete(idx);
            container.appendChild(row);
        });
        lucide.createIcons();
    },

    renderVisualizer: (packerData) => {
        const container = document.getElementById('visualizer-container');
        container.innerHTML = '';

        if ((!packerData.sheets || packerData.sheets.length === 0) && packerData.unpacked.length === 0) {
            container.innerHTML = '<div class="empty-state">No hay cortes para procesar</div>';
            return;
        }

        const svgNS = "http://www.w3.org/2000/svg";

        // 1. Render UNPACKED ITEMS
        if (packerData.unpacked.length > 0) {
            const alertBox = document.createElement('div');
            alertBox.style.border = '2px solid var(--danger)';
            alertBox.style.borderRadius = '8px';
            alertBox.style.padding = '15px';
            alertBox.style.marginBottom = '30px';
            alertBox.style.background = 'rgba(255, 71, 87, 0.1)';

            const title = document.createElement('div');
            title.innerHTML = `<strong style="color:var(--danger)">⚠️ PIEZAS FALTANTES (Sin Material)</strong>`;
            alertBox.appendChild(title);

            const list = document.createElement('div');
            list.style.display = 'flex';
            list.style.flexWrap = 'wrap';
            list.style.gap = '10px';
            list.style.marginTop = '10px';

            packerData.unpacked.forEach(item => {
                const badge = document.createElement('div');
                badge.style.background = 'var(--danger)';
                badge.style.color = 'white';
                badge.style.padding = '5px 10px';
                badge.style.borderRadius = '4px';
                badge.style.fontSize = '0.9rem';
                badge.style.fontWeight = 'bold';
                badge.innerText = `${item.originalW} x ${item.originalH}`;
                list.appendChild(badge);
            });

            alertBox.appendChild(list);
            container.appendChild(alertBox);
        }


        // 2. Render SHEETS
        let totalUsedArea = 0;
        let totalSheetArea = 0;
        let totalCost = 0;

        packerData.sheets.forEach(sheet => {
            if (sheet.placements.length === 0) return;

            totalSheetArea += (sheet.width * sheet.height);
            totalCost += (sheet.price || 0);

            // Create SVG Container
            const padding = 40;
            const viewBoxW = sheet.width + (padding * 2);
            const viewBoxH = sheet.height + (padding * 2);

            const svg = document.createElementNS(svgNS, "svg");
            svg.setAttribute("viewBox", `-${padding} -${padding} ${viewBoxW} ${viewBoxH}`);
            svg.style.width = "100%";
            svg.style.background = "transparent";
            svg.style.overflow = "visible";
            svg.style.marginBottom = "30px";

            // Defs
            const defs = document.createElementNS(svgNS, "defs");
            defs.innerHTML = `
                <linearGradient id="grad-cut" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#f3e8e9;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#e0c3c6;stop-opacity:1" />
                </linearGradient>
                <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#000" flood-opacity="0.3"/>
                </filter>
            `;
            svg.appendChild(defs);

            // Board
            const board = document.createElementNS(svgNS, "rect");
            board.setAttribute("x", 0);
            board.setAttribute("y", 0);
            board.setAttribute("width", sheet.width);
            board.setAttribute("height", sheet.height);
            board.setAttribute("fill", "#fcfcfc");
            board.setAttribute("stroke", "#333");
            board.setAttribute("stroke-width", "1");
            board.setAttribute("filter", "url(#shadow)");
            svg.appendChild(board);

            // External Dimensions
            drawDimLine(svg, 0, sheet.height + 15, sheet.width, sheet.height + 15, sheet.width.toFixed(0), "bottom");
            drawDimLine(svg, sheet.width + 15, 0, sheet.width + 15, sheet.height, sheet.height.toFixed(0), "right");

            // Text: Sheet Size
            drawTextInfo(svg, 0, -10, `Hoja: ${sheet.width}x${sheet.height}`, "#666", 12, "start");

            // Placements
            sheet.placements.forEach(p => {
                const grp = document.createElementNS(svgNS, "g");

                const rect = document.createElementNS(svgNS, "rect");
                rect.setAttribute("x", p.x);
                rect.setAttribute("y", p.y);
                rect.setAttribute("width", p.w);
                rect.setAttribute("height", p.h);
                rect.setAttribute("fill", "url(#grad-cut)");
                rect.setAttribute("stroke", "#4b4bef");
                rect.setAttribute("stroke-width", "2");
                grp.appendChild(rect);

                const redLineR = document.createElementNS(svgNS, "line");
                redLineR.setAttribute("x1", p.x + p.w - 2);
                redLineR.setAttribute("y1", p.y);
                redLineR.setAttribute("x2", p.x + p.w - 2);
                redLineR.setAttribute("y2", p.y + p.h);
                redLineR.setAttribute("stroke", "#ea4335");
                redLineR.setAttribute("stroke-width", "3");
                grp.appendChild(redLineR);

                drawTextInfo(grp, p.x + p.w / 2, p.y + 12, p.w, "#333", 10, "middle");
                drawTextInfo(grp, p.x + 8, p.y + p.h / 2, p.h, "#333", 10, "middle", -90);

                svg.appendChild(grp);

                totalUsedArea += (p.w * p.h);
            });

            container.appendChild(svg);
        });

        // Stats Update
        const utilPerc = totalSheetArea > 0 ? (totalUsedArea / totalSheetArea) * 100 : 0;
        const wasteVal = totalCost * (1 - (utilPerc / 100));

        document.getElementById('val-sheets').innerText = packerData.sheets.length;
        document.getElementById('val-util').innerText = `${utilPerc.toFixed(1)}%`;
        document.getElementById('val-cost').innerText = `$${totalCost.toFixed(2)}`;
        document.getElementById('val-waste').innerText = `$${wasteVal.toFixed(2)}`;
    }
};

// Helpers are identical to previous step
function drawDimLine(svg, x1, y1, x2, y2, value, orient) {
    const svgNS = "http://www.w3.org/2000/svg";
    const color = "#d9534f";

    const g = document.createElementNS(svgNS, "g");
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", x1); line.setAttribute("y1", y1);
    line.setAttribute("x2", x2); line.setAttribute("y2", y2);
    line.setAttribute("stroke", color);
    line.setAttribute("stroke-width", "1");
    g.appendChild(line);

    const tickLen = 4;
    const t1 = document.createElementNS(svgNS, "line");
    const t2 = document.createElementNS(svgNS, "line");
    t1.setAttribute("stroke", color); t2.setAttribute("stroke", color);

    if (orient === "bottom") {
        t1.setAttribute("x1", x1); t1.setAttribute("y1", y1 - tickLen);
        t1.setAttribute("x2", x1); t1.setAttribute("y1", y1 + tickLen);
        t2.setAttribute("x1", x2); t2.setAttribute("y1", y2 - tickLen);
        t2.setAttribute("x2", x2); t2.setAttribute("y2", y2 + tickLen);
        const txt = document.createElementNS(svgNS, "text");
        txt.setAttribute("x", (x1 + x2) / 2); txt.setAttribute("y", y1 + 12);
        txt.setAttribute("text-anchor", "middle"); txt.setAttribute("fill", color);
        txt.setAttribute("font-size", "10"); txt.textContent = value;
        g.appendChild(txt);
    } else {
        t1.setAttribute("x1", x1 - tickLen); t1.setAttribute("y1", y1);
        t1.setAttribute("x2", x1 + tickLen); t1.setAttribute("y1", y1);
        t2.setAttribute("x1", x2 - tickLen); t2.setAttribute("y1", y2);
        t2.setAttribute("x2", x2 + tickLen); t2.setAttribute("y2", y2);
        const txt = document.createElementNS(svgNS, "text");
        txt.setAttribute("x", x1 + 12); txt.setAttribute("y", (y1 + y2) / 2);
        txt.setAttribute("text-anchor", "middle"); txt.setAttribute("dominant-baseline", "middle");
        txt.setAttribute("transform", `rotate(90, ${x1 + 12}, ${(y1 + y2) / 2})`);
        txt.setAttribute("fill", color); txt.setAttribute("font-size", "10"); txt.textContent = value;
        g.appendChild(txt);
    }

    g.appendChild(t1); g.appendChild(t2);
    svg.appendChild(g);
}

function drawTextInfo(parent, x, y, text, color, size, align = "middle", rot = 0) {
    const svgNS = "http://www.w3.org/2000/svg";
    const t = document.createElementNS(svgNS, "text");
    t.setAttribute("x", x); t.setAttribute("y", y);
    t.setAttribute("text-anchor", align); t.setAttribute("fill", color);
    t.setAttribute("font-size", size); t.textContent = text;
    if (rot !== 0) t.setAttribute("transform", `rotate(${rot}, ${x}, ${y})`);
    parent.appendChild(t);
}
