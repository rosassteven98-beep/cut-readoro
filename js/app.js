// Readoro App Controller

const State = {
    cuts: [],  // {w, h, qty}
    stock: [], // {w, h, qty, price}
    config: { kerf: 3 }
};

let deferredPrompt; // For PWA Install

document.addEventListener('DOMContentLoaded', () => {
    loadState();
    refreshUI();

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js');
    }

    // Buttons
    document.getElementById('btn-add-cut').onclick = addCut;
    document.getElementById('btn-add-stock').onclick = addStock;
    document.getElementById('btn-optimize').onclick = runOptimizer;

    document.getElementById('opt-kerf').onchange = (e) => {
        State.config.kerf = parseFloat(e.target.value) || 0;
        saveState();
    };

    // Install App Logic
    const installBtn = document.getElementById('btn-install');
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installBtn.style.display = 'flex'; // Show button
    });

    installBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                installBtn.style.display = 'none';
            }
            deferredPrompt = null;
        } else {
            // Fallback: If clicked but no prompt (e.g. running locally file://)
            alert("Para instalar: \nEn Chrome: Menú > Instalar Readoro Cut\nEn Safari (iOS): Compartir > Agregar a Inicio");
        }
    });
});

function refreshUI() {
    // Render Cuts with Delete and Update Callbacks
    UI.renderCutsList(
        State.cuts,
        (idx) => { // Delete
            State.cuts.splice(idx, 1);
            saveState();
            refreshUI();
        },
        (idx, key, val) => { // Update
            State.cuts[idx][key] = val;
            saveState();
        }
    );

    // Render Stock with Delete and Update Callbacks
    UI.renderStockList(
        State.stock,
        (idx) => { // Delete
            State.stock.splice(idx, 1);
            saveState();
            refreshUI();
        },
        (idx, key, val) => { // Update
            State.stock[idx][key] = val;
            saveState();
        }
    );

    document.getElementById('opt-kerf').value = State.config.kerf;
}

function addCut() {
    const w = parseFloat(document.getElementById('new-cut-w').value);
    const h = parseFloat(document.getElementById('new-cut-h').value);
    const qty = parseInt(document.getElementById('new-cut-qty').value) || 1;

    if (!w || !h) return;

    State.cuts.push({ w, h, qty });
    document.getElementById('new-cut-w').value = '';
    document.getElementById('new-cut-h').value = '';
    document.getElementById('new-cut-qty').value = '1';
    document.getElementById('new-cut-w').focus();
    saveState();
    refreshUI();
}

function addStock() {
    const w = parseFloat(document.getElementById('new-stock-w').value);
    const h = parseFloat(document.getElementById('new-stock-h').value);
    const qty = parseInt(document.getElementById('new-stock-qty').value) || 1;
    const price = parseFloat(document.getElementById('new-stock-price').value) || 0;

    if (!w || !h) return;

    State.stock.push({ w, h, qty, price });
    document.getElementById('new-stock-w').value = '';
    document.getElementById('new-stock-h').value = '';
    document.getElementById('new-stock-price').value = '';
    saveState();
    refreshUI();
}

function runOptimizer() {
    if (State.stock.length === 0) {
        alert("Agrega inventario primero.");
        return;
    }
    if (State.cuts.length === 0) {
        alert("Agrega cortes primero.");
        return;
    }

    // Init Packer
    const packer = new Packer(State.config.kerf);

    // Add ALL available stock sheets
    State.stock.forEach(s => {
        for (let i = 0; i < s.qty; i++) {
            packer.addSheet(s.w, s.h, s.price);
        }
    });

    // Prepare cuts
    let blocks = [];
    State.cuts.forEach(c => {
        for (let i = 0; i < c.qty; i++) {
            blocks.push({
                w: c.w,
                h: c.h,
                label: `${c.w}x${c.h}`,
                originalW: c.w,
                originalH: c.h
            });
        }
    });

    // Run
    packer.fit(blocks);

    UI.renderVisualizer(packer);

    setTimeout(() => {
        document.getElementById('results-area').scrollIntoView({ behavior: 'smooth' });
    }, 100);
}

function saveState() {
    localStorage.setItem('readoro_state', JSON.stringify(State));
}

function loadState() {
    const saved = localStorage.getItem('readoro_state');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            State.cuts = parsed.cuts || [];
            State.stock = parsed.stock || [];
            State.config = parsed.config || { kerf: 3 };
        } catch (e) { console.error(e); }
    }
}
