// Initialize Namespace
window.InventoryApp = window.InventoryApp || {};

window.InventoryApp.Data = {
    async fetchAll() {
        try {
            console.log("Fetching inventory...");
            const response = await fetch('/api/inventory/all');

            if (response.status === 204) return []; // Empty DB
            if (!response.ok) throw new Error("Server Error");

            return await response.json();
        } catch (error) {
            console.error("Data Error:", error);
            return null;
        }
    },

    calculateTotals(data) {
        let totalPlants = 0;
        if (data) {
            data.forEach(batch => {
                const items = batch.plantItems || [];
                items.forEach(item => totalPlants += item.quantity);
            });
        }
        const countEl = document.getElementById('total-stock-count');
        if (countEl) countEl.innerText = totalPlants;
    }
};