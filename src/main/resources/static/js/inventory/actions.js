window.InventoryApp = window.InventoryApp || {};

window.InventoryApp.Actions = {
    currentId: null,

    openUpgrade(id, name, batch, qty) {
        this.currentId = id;
        document.getElementById('upgrade-modal').style.display = 'flex';
        document.getElementById('upgrade-subtitle').innerText = `${name} (${batch}) - Available: ${qty}`;
        document.getElementById('upg-qty').placeholder = `Max: ${qty}`;
        document.getElementById('upg-qty').value = '';
        document.getElementById('upg-size').value = '';
        document.getElementById('upg-expense').value = '';
    },

    closeUpgrade() {
        document.getElementById('upgrade-modal').style.display = 'none';
        this.currentId = null;
    },

    async submitUpgrade() {
        const qty = parseInt(document.getElementById('upg-qty').value);
        const size = document.getElementById('upg-size').value;
        const expense = parseFloat(document.getElementById('upg-expense').value) || 0.0;

        const payload = { sourceItemId: this.currentId, newSize: size, quantity: qty, addedExpense: expense };

        const btn = document.querySelector('#upgrade-modal .btn-submit');
        const originalText = btn.innerText;
        btn.innerText = 'Processing...'; btn.disabled = true;

        try {
            const res = await fetch('/api/inventory/upgrade', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
            });

            if (res.ok) {
                window.showToast("Upgrade Successful", 'success');
                this.closeUpgrade();
                InventoryApp.Main.init();
            } else { await window.handleBackendError(res); }
        } catch (e) { window.showError("Connection Failed"); }
        finally { btn.innerText = originalText; btn.disabled = false; }
    },

    openDamage(id, name, batch, qty) {
        this.currentId = id;
        document.getElementById('damage-modal').style.display = 'flex';
        document.getElementById('damage-subtitle').innerText = `${name} (${batch}) - Available: ${qty}`;
        document.getElementById('dmg-qty').placeholder = `Max: ${qty}`;
        document.getElementById('dmg-qty').value = '';
    },

    closeDamage() {
        document.getElementById('damage-modal').style.display = 'none';
        this.currentId = null;
    },

    async submitDamage() {
        const qty = parseInt(document.getElementById('dmg-qty').value);
        const reason = document.getElementById('dmg-reason').value;

        const payload = { plantItemId: this.currentId, quantity: qty, reason: reason };

        const btn = document.querySelector('#damage-modal .btn-submit');
        const originalText = btn.innerText;
        btn.innerText = 'Processing...'; btn.disabled = true;

        try {
            const res = await fetch('/api/inventory/damage', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
            });

            if (res.ok) {
                window.showToast("Stock Updated", 'success');
                this.closeDamage();
                InventoryApp.Main.init();
            } else { await window.handleBackendError(res); }
        } catch (e) { window.showError("Connection Failed"); }
        finally { btn.innerText = originalText; btn.disabled = false; }
    }
};