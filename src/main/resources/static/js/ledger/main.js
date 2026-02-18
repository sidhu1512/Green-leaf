window.LedgerApp = window.LedgerApp || {};

window.LedgerApp.Main = {
    currentCustomerId: null, currentBillId: null,

    async init() {
        if(!document.getElementById('stat-pending')) return;
        await this.loadStats(); await this.loadDebtors(); await this.loadSales();
    },

    async loadStats() {
        try {
            const res = await fetch('/api/ledger/stats');
            const stats = await res.json();
            document.getElementById('stat-pending').innerText = `₹${stats.pending.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}`;
            document.getElementById('stat-revenue').innerText = `₹${stats.revenue.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}`;
        } catch(e) {}
    },

    async loadDebtors() {
        try {
            const res = await fetch('/api/ledger/debtors');
            const data = await res.json();
            if(LedgerApp.View && LedgerApp.View.renderDebtors) LedgerApp.View.renderDebtors(data);
        } catch(e) {}
    },

    async loadSales() {
        try {
            const res = await fetch('/api/ledger/sales');
            const data = await res.json();
            if(LedgerApp.View && LedgerApp.View.renderSales) LedgerApp.View.renderSales(data);
        } catch(e) {}
    },

    async openCustomerModal(id) {
        this.currentCustomerId = id;
        try {
            const res = await fetch(`/api/ledger/customer/${id}`);
            const data = await res.json();
            LedgerApp.View.renderCustomerModal(data);
            document.getElementById('customer-modal').style.display = 'flex';
        } catch(e) { window.showToast("Data retrieval failed", 'error'); }
    },

    async openOrderModal(billId) {
        this.currentBillId = billId;
        try {
            const res = await fetch(`/api/ledger/bill/${billId}`);
            const bill = await res.json();
            LedgerApp.View.renderBillModal(bill);
            document.getElementById('order-modal').style.display = 'flex';
        } catch(e) { window.showToast("Invoice retrieval failed", 'error'); }
    },

    async payBill() {
        const amount = parseFloat(document.getElementById('bill-pay-amount').value);
        if(!amount || amount <= 0) return window.showToast("Invalid Amount", 'error');

        const btn = document.querySelector('#bill-pay-box .btn-submit');
        const oldText = btn.innerText;
        if(btn) { btn.innerText="Processing..."; btn.disabled=true; }

        try {
            const resDetails = await fetch(`/api/ledger/bill/${this.currentBillId}`);
            const bill = await resDetails.json();

            if (amount > bill.dueAmount) {
                window.showToast(`Cannot exceed due amount (₹${bill.dueAmount})`, 'error');
                if(btn) { btn.innerText = oldText; btn.disabled=false; }
                return;
            }

            // FIX: Sending the EXACT billId to target this specific bill leakproof
            const payload = { billId: this.currentBillId, amount: amount };

            const res = await fetch('/api/ledger/pay', {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(payload)
            });

            if(res.ok) {
                window.showToast("Collection Recorded", 'success');
                this.closeModal('order-modal');
                if(document.getElementById('customer-modal').style.display === 'flex') this.openCustomerModal(this.currentCustomerId);
                this.init();
            } else { await window.handleBackendError(res); }
        } catch(e) { window.showError("Network Error"); }
        if(btn) { btn.innerText = oldText; btn.disabled=false; }
    },

    closeModal(id) {
        document.getElementById(id).style.display = 'none';
        if(id === 'order-modal') this.currentBillId = null;
        if(id === 'customer-modal') this.currentCustomerId = null;
    }
};