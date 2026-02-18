window.InventoryApp = window.InventoryApp || {};

window.InventoryApp.ListView = {
    render(data, filter = "") {
        const container = document.getElementById('inventory-tree');
        if (!container) return;
        container.innerHTML = '';
        const plantMap = {};
        let hasResults = false;

        data.forEach(batch => {
            batch.plantItems?.forEach(item => {
                if (item.quantity <= 0) return;
                if (filter && !item.plantName.toLowerCase().includes(filter)) return;
                hasResults = true;
                if (!plantMap[item.plantName]) plantMap[item.plantName] = { totalQty: 0, sizes: {} };
                plantMap[item.plantName].totalQty += item.quantity;
                if (!plantMap[item.plantName].sizes[item.size]) plantMap[item.plantName].sizes[item.size] = { totalQty: 0, batches: [] };
                plantMap[item.plantName].sizes[item.size].totalQty += item.quantity;
                plantMap[item.plantName].sizes[item.size].batches.push({
                    id: item.id, batchName: batch.batchName, date: batch.purchaseDate, qty: item.quantity, cp: item.effectiveCostPrice
                });
            });
        });

        if (!hasResults) {
            container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--apple-text-muted);">No items found.</div>';
            return;
        }

        let htmlContent = '<div style="border-radius: var(--radius-md); border: 1px solid var(--apple-border); overflow: hidden; box-shadow: var(--shadow-sm);">';

        Object.keys(plantMap).sort().forEach(plantName => {
            const plantData = plantMap[plantName];
            htmlContent += `
            <div>
                <div class="accordion-header" onclick="InventoryApp.ListView.toggleAccordion(this)">
                    <span style="font-weight: 600; font-size: 1.05rem;">${plantName}</span>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="background:#F2F2F7; padding:4px 10px; border-radius:20px; font-size:0.8rem; font-weight:500; color:var(--apple-text-muted);">${plantData.totalQty} in stock</span>
                        <i class="fa-solid fa-chevron-down" style="color:var(--apple-text-muted); font-size:0.8rem; transition:0.2s;"></i>
                    </div>
                </div>
                <div class="accordion-body">`;

            Object.keys(plantData.sizes).sort().forEach(size => {
                const sizeData = plantData.sizes[size];
                htmlContent += `
                    <div>
                        <div class="sub-header" onclick="InventoryApp.ListView.toggleSubAccordion(this)">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <i class="fa-solid fa-ruler-combined" style="color:var(--apple-text-muted); font-size:0.8rem;"></i>
                                <span style="font-weight:500;">${size}</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:10px;">
                                <span class="qty-pill">${sizeData.totalQty} units</span>
                                <i class="fa-solid fa-chevron-down" style="color:var(--apple-text-muted); font-size:0.8rem; transition:0.2s;"></i>
                            </div>
                        </div>
                        <div class="sub-body">
                            <div style="overflow-x: auto; width: 100%; -webkit-overflow-scrolling: touch;">
                                <table class="mobile-cards" style="width:100%; min-width:450px; margin:0; font-size:0.9rem;">
                                    <thead><tr><th style="padding:10px 36px; background:#F2F2F7;">Batch</th><th style="padding:10px 16px; background:#F2F2F7;">Date</th><th style="padding:10px 16px; background:#F2F2F7;">Cost Price</th><th style="padding:10px 16px; background:#F2F2F7;">Actions</th></tr></thead>
                                    <tbody>`;

                sizeData.batches.forEach(b => {
                    htmlContent += `
                        <tr>
                            <td data-label="Batch" style="padding-left:36px; color:var(--apple-text-muted);">${b.batchName}</td>
                            <td data-label="Date">${new Date(b.date).toLocaleDateString()}</td>
                            <td data-label="Cost Price">₹${b.cp ? b.cp.toFixed(2) : '-'}</td>
                            <td data-label="Actions">
                                <div class="action-buttons-row">
                                    <button class="btn-icon-sm btn-cart" title="Add to Cart" onclick="InventoryApp.Cart.openModal(${b.id}, '${plantName}', '${b.batchName}', ${b.qty}, ${b.cp || 0})"><i class="fa-solid fa-cart-plus"></i></button>
                                    <button class="btn-icon-sm btn-upgrade" title="Upgrade" onclick="InventoryApp.Actions.openUpgrade(${b.id}, '${plantName}', '${b.batchName}', ${b.qty})"><i class="fa-solid fa-arrow-up"></i></button>
                                    <button class="btn-icon-sm btn-damage" title="Report Damage" onclick="InventoryApp.Actions.openDamage(${b.id}, '${plantName}', '${b.batchName}', ${b.qty})"><i class="fa-solid fa-triangle-exclamation"></i></button>
                                </div>
                            </td>
                        </tr>`;
                });
                htmlContent += `</tbody></table></div></div></div>`;
            });
            htmlContent += `</div></div>`;
        });
        htmlContent += '</div>';
        container.innerHTML = htmlContent;
    },

    toggleAccordion(header) {
        const body = header.nextElementSibling;
        const icon = header.querySelector('.fa-chevron-down');
        const isOpening = body.style.display !== "block";

        // Auto Close all top-level accordions instantly
        document.querySelectorAll('#inventory-tree > div > div > .accordion-body').forEach(b => b.style.display = "none");
        document.querySelectorAll('#inventory-tree > div > div > .accordion-header .fa-chevron-down').forEach(i => i.style.transform = "rotate(0deg)");

        if (isOpening) {
            body.style.display = "block";
            icon.style.transform = "rotate(-180deg)";
        }
    },

    toggleSubAccordion(header) {
        const body = header.nextElementSibling;
        const icon = header.querySelector('.fa-chevron-down');
        const isOpening = body.style.display !== "block";

        // Auto close sub-accordions siblings safely inside the active parent body
        const parent = header.closest('.accordion-body');
        if (parent) {
            parent.querySelectorAll('.sub-body').forEach(b => b.style.display = "none");
            parent.querySelectorAll('.sub-header .fa-chevron-down').forEach(i => i.style.transform = "rotate(0deg)");
        }

        if (isOpening) {
            body.style.display = "block";
            icon.style.transform = "rotate(-180deg)";
        }
    }
};