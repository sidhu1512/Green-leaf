window.InventoryApp = window.InventoryApp || {};

window.InventoryApp.BatchView = {
    render(data, filter = "") {
        const tbody = document.getElementById('batch-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        data.sort((a, b) => new Date(b.purchaseDate) - new Date(a.purchaseDate));

        let hasResults = false;

        data.forEach((batch, idx) => {
            if (filter && !batch.batchName.toLowerCase().includes(filter)) return;
            hasResults = true;

            const items = batch.plantItems || [];
            const batchGroups = {};
            items.forEach(item => {
                if(item.quantity <= 0) return;
                if(!batchGroups[item.plantName]) batchGroups[item.plantName] = { totalQty: 0, items: [] };
                batchGroups[item.plantName].totalQty += item.quantity;
                batchGroups[item.plantName].items.push(item);
            });

            let detailsHtml = '';
            const sortedPlants = Object.keys(batchGroups).sort();

            if (sortedPlants.length === 0) {
                detailsHtml = '<div style="padding:20px; text-align:center; color:var(--apple-text-muted);">No active stock.</div>';
            } else {
                detailsHtml = '<div style="border: 1px solid var(--apple-border); border-radius: var(--radius-md); overflow:hidden;">';
                sortedPlants.forEach(plantName => {
                    const group = batchGroups[plantName];
                    detailsHtml += `
                    <div>
                        <div class="accordion-header" onclick="InventoryApp.BatchView.toggleInnerAccordion(this)" style="background:#F9F9FB; padding:12px 20px;">
                            <span style="font-weight:600;">${plantName}</span>
                            <div style="display:flex; align-items:center; gap:10px; color:var(--apple-text-muted);">
                                <span>${group.totalQty} units</span>
                                <i class="fa-solid fa-chevron-down" style="font-size:0.8rem; transition:0.2s;"></i>
                            </div>
                        </div>
                        <div class="accordion-body" style="display:none;">
                            <table class="mobile-cards" style="width:100%; margin:0; font-size:0.9rem;">
                                <thead><tr><th style="background:#F2F2F7; padding:10px 20px;">Size</th><th style="background:#F2F2F7; padding:10px 20px;">Qty</th><th style="background:#F2F2F7; padding:10px 20px;">Wt (kg)</th><th style="background:#F2F2F7; padding:10px 20px;">CP (₹)</th><th style="background:#F2F2F7; padding:10px 20px;">Actions</th></tr></thead>
                                <tbody>`;

                    group.items.forEach(item => {
                        const price = item.effectiveCostPrice ? `₹${item.effectiveCostPrice.toFixed(2)}` : '-';
                        const weight = item.weightPerPlant ? `${item.weightPerPlant}` : '-';
                        detailsHtml += `
                            <tr>
                                <td data-label="Size" style="padding-left:20px;">${item.size}</td>
                                <td data-label="Qty">${item.quantity}</td>
                                <td data-label="Wt (kg)">${weight}</td>
                                <td data-label="CP (₹)">${price}</td>
                                <td data-label="Actions" style="padding-right:20px;">
                                    <div class="action-buttons-row">
                                        <button class="btn-icon-sm btn-cart" title="Add to Cart" onclick="InventoryApp.Cart.openModal(${item.id}, '${item.plantName}', '${batch.batchName}', ${item.quantity}, ${item.effectiveCostPrice})"><i class="fa-solid fa-cart-plus"></i></button>
                                        <button class="btn-icon-sm btn-upgrade" title="Upgrade" onclick="InventoryApp.Actions.openUpgrade(${item.id}, '${item.plantName}', '${batch.batchName}', ${item.quantity})"><i class="fa-solid fa-arrow-up"></i></button>
                                        <button class="btn-icon-sm btn-damage" title="Report Damage" onclick="InventoryApp.Actions.openDamage(${item.id}, '${item.plantName}', '${batch.batchName}', ${item.quantity})"><i class="fa-solid fa-triangle-exclamation"></i></button>
                                    </div>
                                </td>
                            </tr>`;
                    });
                    detailsHtml += `</tbody></table></div></div>`;
                });
                detailsHtml += '</div>';
            }

            tbody.innerHTML += `
                <tr onclick="InventoryApp.BatchView.toggleRow(${idx})" style="cursor:pointer;">
                    <td data-label="Batch Callsign" style="font-weight:600;">
                        <i id="icon-batch-${idx}" class="fa-solid fa-chevron-right" style="margin-right:10px; font-size:0.8em; color:var(--apple-text-muted); transition: 0.2s;"></i>
                        ${batch.batchName}
                    </td>
                    <td data-label="Ingest Date">${new Date(batch.purchaseDate).toLocaleDateString()}</td>
                    <td data-label="Source">${batch.isInHouseProduction ? '<span style="color:var(--apple-blue); background:rgba(0,122,255,0.1); padding:4px 10px; border-radius:50px; font-size:0.8rem; font-weight:500;">In-House</span>' : '<span style="color:var(--apple-text-muted); background:#E5E5EA; padding:4px 10px; border-radius:50px; font-size:0.8rem; font-weight:500;">Purchase</span>'}</td>
                </tr>
                <tr id="details-batch-${idx}" class="detail-row" style="display:none; background:#F9F9FB;">
                    <td colspan="3" style="padding: 20px;">${detailsHtml}</td>
                </tr>`;
        });

        if (!hasResults) tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:30px; color:var(--apple-text-muted);">No batches found.</td></tr>';
    },

    toggleRow(idx) {
        const targetRow = document.getElementById(`details-batch-${idx}`);
        const targetIcon = document.getElementById(`icon-batch-${idx}`);
        const isOpening = targetRow.style.display === 'none';

        // Auto Close all rows globally
        document.querySelectorAll('#batch-table-body .detail-row').forEach(r => r.style.display = 'none');
        document.querySelectorAll('[id^="icon-batch-"]').forEach(i => i.style.transform = 'rotate(0deg)');

        if (isOpening) {
            targetRow.style.display = window.innerWidth <= 768 ? 'block' : 'table-row';
            targetIcon.style.transform = 'rotate(90deg)';
        }
    },

    toggleInnerAccordion(header) {
        const body = header.nextElementSibling;
        const icon = header.querySelector('.fa-chevron-down');
        const isOpening = body.style.display !== "block";

        // Auto close inside the specific batch row
        const parent = header.closest('.detail-row');
        if (parent) {
            parent.querySelectorAll('.accordion-body').forEach(b => b.style.display = 'none');
            parent.querySelectorAll('.accordion-header .fa-chevron-down').forEach(i => i.style.transform = 'rotate(0deg)');
        }

        if (isOpening) {
            body.style.display = "block";
            icon.style.transform = "rotate(-180deg)";
        }
    }
};