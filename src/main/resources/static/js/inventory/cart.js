window.InventoryApp = window.InventoryApp || {};

window.InventoryApp.Cart = {
    customers: [], isCartOpen: false, currentItem: null, cartIdMap: {},

    async init() {
        const dateInput = document.getElementById('billDate');
        if(dateInput) {
            const today = new Date();
            const offset = today.getTimezoneOffset() * 60000;
            dateInput.value = (new Date(today - offset)).toISOString().split('T')[0];
        }
        try {
            const res = await fetch('/api/ledger/customers');
            if (res.ok) { this.customers = await res.json(); this.populateCustomerList(); }
        } catch (e) {}

        ['custName', 'custMobile'].forEach(id => { const el = document.getElementById(id); if(el) el.removeAttribute('readonly'); });
        this.fetchCart();
    },

    async fetchCart() {
        try {
            const res = await fetch('/api/cart');
            if (res.ok) {
                const cart = await res.json();
                this.renderCartFromData(cart && cart.items ? cart.items : []);
            }
        } catch(e) {}
    },

    renderCartFromData(items) {
        const container = document.getElementById('cart-items');
        if(!container) return;
        container.innerHTML = '';
        const countBadge = document.getElementById('cart-count');
        if (countBadge) countBadge.innerText = items.length;
        this.cartIdMap = {};

        if(items.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding:50px; color:var(--apple-text-muted);"><i class="fa-solid fa-basket-shopping" style="font-size:3rem; margin-bottom:16px; opacity:0.5;"></i><br>Cart is empty</div>';
            this.renderTotal(0); return;
        }

        let totalBill = 0;
        items.forEach(item => {
            if (!item.plantItem) return;
            const pId = item.plantItem.id;
            this.cartIdMap[pId] = { cartItemId: item.id, qty: item.quantity, sp: item.sellingPrice };

            const lineTotal = item.quantity * item.sellingPrice;
            totalBill += lineTotal;
            let bName = item.plantItem.batch ? (item.plantItem.batch.batchName || "Unknown") : "Unknown";
            let size = item.plantItem.size || "Standard";

            container.innerHTML += `
                <div class="cart-item-row">
                    <div>
                        <div style="font-weight:600; font-size:1rem; color:var(--apple-text);">${item.plantItem.plantName} <span style="font-weight:normal; font-size:0.85rem; color:var(--apple-blue);">(${size})</span></div>
                        <div style="color:var(--apple-text-muted); font-size:0.85rem; margin:4px 0;">Batch: ${bName}</div>
                        <div style="color:var(--apple-blue); font-weight:500; font-size:0.9rem;">${item.quantity} units × ₹${item.sellingPrice}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-weight:600; font-size:1.1rem; margin-bottom:10px; color:var(--apple-text);">₹${lineTotal.toFixed(2)}</div>
                        <div style="display:flex; gap:6px; justify-content:flex-end;">
                            <button onclick="InventoryApp.Cart.openModal(${pId}, '${item.plantItem.plantName}', '${bName}', ${item.plantItem.quantity}, ${item.plantItem.effectiveCostPrice})" class="btn-icon-sm" style="color:var(--apple-blue);"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="InventoryApp.Cart.removeItem(${item.id})" class="btn-icon-sm" style="color:var(--apple-red);"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                </div>`;
        });
        this.renderTotal(totalBill);
    },

    openModal(plantId, name, batchName, availableQty, costPrice) {
        document.getElementById('item-modal').style.display = 'flex';
        this.currentItem = { id: plantId, name, batch: batchName, availableQty, costPrice };

        if (this.cartIdMap[plantId]) {
            const existing = this.cartIdMap[plantId];
            document.getElementById('modal-title').innerText = `Edit Item`;
            document.getElementById('input-qty').value = existing.qty;
            document.getElementById('input-sp').value = existing.sp;
        } else {
            document.getElementById('modal-title').innerText = `Configure Item`;
            document.getElementById('input-qty').value = 1;
            document.getElementById('input-sp').value = "";
        }
        document.getElementById('modal-stock').innerText = availableQty;
        document.getElementById('modal-cp').innerText = `₹${costPrice.toFixed(2)}`;
        this.calcModal();
    },

    closeModal() { document.getElementById('item-modal').style.display = 'none'; },

    calcModal() {
        const qty = parseInt(document.getElementById('input-qty').value) || 0;
        const spUnit = parseFloat(document.getElementById('input-sp').value) || 0;
        const totalCP = qty * this.currentItem.costPrice;
        const totalSP = qty * spUnit;
        const profit = totalSP - totalCP;

        document.getElementById('disp-total-cp').innerText = `₹${totalCP.toFixed(2)}`;
        document.getElementById('disp-total-sp').innerText = `₹${totalSP.toFixed(2)}`;
        const profitBox = document.getElementById('profit-box');
        profitBox.innerText = `Profit: ₹${profit.toFixed(2)}`;
        profitBox.style.color = profit >= 0 ? "var(--apple-green)" : "var(--apple-red)";
    },

    async saveItem() {
        const payload = { plantId: this.currentItem.id, quantity: parseInt(document.getElementById('input-qty').value) || 0, sellingPrice: parseFloat(document.getElementById('input-sp').value) };
        const btn = document.querySelector('#item-modal .btn-submit');
        const oldText = btn.innerText; btn.innerText = 'Processing...'; btn.disabled = true;

        try {
            const res = await fetch('/api/cart/add', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
            if(res.ok) { window.showToast("Cart Updated", 'success'); this.closeModal(); this.fetchCart(); }
            else { await window.handleBackendError(res); }
        } catch(e) { window.showError("Connection Failed"); }
        finally { btn.innerText = oldText; btn.disabled = false; }
    },

    async removeItem(cartItemId) {
        // FIX: Removed annoying confirm alert popup for smooth deletion
        try {
            const res = await fetch(`/api/cart/remove/${cartItemId}`, { method: 'DELETE' });
            if(res.ok) { this.fetchCart(); window.showToast("Item Removed", 'success'); }
        } catch(e) { window.showToast("Error", 'error'); }
    },

    async checkout() {
        const keys = Object.keys(this.cartIdMap);
        if(keys.length === 0) return window.showToast("Cart is empty", 'error');

        const payload = {
            customerName: document.getElementById('custName').value, customerMobile: document.getElementById('custMobile').value,
            miscLabel: document.getElementById('miscLabel').value || null, miscCost: parseFloat(document.getElementById('miscCost').value) || 0.0,
            paidAmount: parseFloat(document.getElementById('amountPaid').value) || 0.0,
            items: keys.map(plantId => ({ plantItemId: parseInt(plantId), quantity: this.cartIdMap[plantId].qty, sellingPrice: this.cartIdMap[plantId].sp }))
        };

        const btn = document.querySelector('.cart-billing-panel .btn-submit');
        const oldText = btn.innerText; if(btn) { btn.innerText = 'Processing...'; btn.disabled = true; }

        try {
            const res = await fetch('/api/billing/create', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
            if(res.ok) { window.showToast("Bill Generated", 'success'); setTimeout(() => window.location.reload(), 1500); }
            else { await window.handleBackendError(res); }
        } catch(e) { window.showError("System Offline. Check Connection."); }
        finally { if(btn) { btn.innerText = oldText; btn.disabled = false; } }
    },

    populateCustomerList() {
        const dataList = document.getElementById('customer-list');
        if (!dataList) return;
        dataList.innerHTML = '';
        this.customers.forEach(c => { const opt = document.createElement('option'); opt.value = `${c.name} | ${c.mobile}`; dataList.appendChild(opt); });
    },

    onCustomerSelect(inputElement) {
        const val = inputElement.value;
        if (!val) return;
        let name = "", mobile = "", matchFound = false;

        if (val.includes('|')) {
            const parts = val.split('|'); name = parts[0].trim(); mobile = parts[1].trim(); matchFound = true;
        } else {
            const match = this.customers.find(c => c.name.toLowerCase() === val.toLowerCase() || c.mobile === val);
            if (match) { name = match.name; mobile = match.mobile; if(val === match.mobile) inputElement.value = `${name} | ${mobile}`; matchFound = true; }
        }
        if (matchFound) { document.getElementById('custName').value = name; document.getElementById('custMobile').value = mobile; }
    },

    toggleCart() {
        const popup = document.getElementById('cart-popup');
        this.isCartOpen = !this.isCartOpen;
        popup.style.display = this.isCartOpen ? 'flex' : 'none';
        if(this.isCartOpen) this.fetchCart();
    },

    renderTotal(itemsTotal) {
        if(itemsTotal === undefined) { itemsTotal = 0; Object.values(this.cartIdMap).forEach(i => { itemsTotal += (i.qty * i.sp); }); }
        const misc = parseFloat(document.getElementById('miscCost').value) || 0;
        const total = document.getElementById('cart-bill-total');
        if(total) total.innerText = (itemsTotal + misc).toFixed(2);
    }
};