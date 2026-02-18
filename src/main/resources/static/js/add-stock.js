window.initAddStock = function() {
    const dateInput = document.getElementById('purchaseDate');
    if(dateInput) {
        const today = new Date();
        const offset = today.getTimezoneOffset() * 60000;
        dateInput.value = (new Date(today - offset)).toISOString().split('T')[0];
    }
    if(document.querySelectorAll('.plant-card').length === 0) addPlantRow();
};

function addPlantRow() {
    const container = document.getElementById('plant-list-container');
    const rowId = Date.now();
    const count = document.querySelectorAll('.plant-card').length + 1;

    const html = `
    <div class="plant-card" id="row-${rowId}" style="background: #FFFFFF; border-radius: var(--radius-md); padding: 24px; border: 1px solid var(--apple-border); position: relative; margin-bottom: 16px; box-shadow: var(--shadow-sm); animation: fadeIn 0.3s ease-out;">
        <div style="position: absolute; top: 16px; left: 24px; color: var(--apple-text-muted); font-size: 0.8rem; font-weight: 600; text-transform: uppercase;">
            Item #${count}
        </div>
        <button onclick="removeRow(${rowId})" style="position: absolute; top: 12px; right: 12px; background: #F2F2F7; color: var(--apple-red); width: 30px; height: 30px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; border: none; transition: 0.2s;">
            <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="grid-3" style="margin-top: 24px;">
            <div><label>Plant Name</label><input type="text" class="p-name" placeholder="e.g. Red Rose"></div>
            <div><label>Size / Variant</label><input type="text" class="p-size" placeholder="e.g. 8 inch"></div>
            <div><label>Quantity</label><input type="number" class="p-qty" placeholder="0"></div>
        </div>

        <div class="grid-2" style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--apple-border);">
            <div><label>Base Price (Per Plant)</label><input type="number" class="p-price" placeholder="0.00"></div>
            <div><label>Weight (Per Plant - kg)</label><input type="number" class="p-weight" placeholder="0.0"></div>
        </div>
    </div>`;
    container.insertAdjacentHTML('beforeend', html);
}

function removeRow(id) {
    const row = document.getElementById(`row-${id}`);
    if(row) { row.style.opacity = '0'; setTimeout(() => row.remove(), 200); }
}

async function submitBatch() {
    const plantRows = document.querySelectorAll('.plant-card');
    const plantItems = [];

    plantRows.forEach(row => {
        const name = row.querySelector('.p-name').value;
        const qty = parseInt(row.querySelector('.p-qty').value) || 0;
        if(name && qty > 0) {
            plantItems.push({
                plantName: name, size: row.querySelector('.p-size').value || 'Standard', quantity: qty,
                basePricePerPlant: parseFloat(row.querySelector('.p-price').value) || 0.0,
                weightPerPlant: parseFloat(row.querySelector('.p-weight').value) || 0.0
            });
        }
    });

    const payload = {
        batchName: document.getElementById('batchName').value,
        purchaseDate: document.getElementById('purchaseDate').value,
        inHouseProduction: document.getElementById('isInHouse').checked,
        totalAdditionalExpense: parseFloat(document.getElementById('totalExpense').value) || 0.0,
        plantItems: plantItems
    };

    const btn = document.querySelector('.btn-submit');
    const oldText = btn.innerHTML;
    btn.innerHTML = 'Processing...'; btn.disabled = true;

    try {
        const response = await fetch('/api/inventory/batch', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });

        if (response.ok) {
            window.showToast("Batch Saved Successfully", 'success');
            setTimeout(() => window.location.reload(), 1000);
        } else {
            await window.handleBackendError(response);
        }
    } catch (error) { window.showError("Connection Failed"); } 
    finally { btn.innerHTML = oldText; btn.disabled = false; }
}