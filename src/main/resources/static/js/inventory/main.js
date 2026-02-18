window.InventoryApp = window.InventoryApp || {};

window.switchView = function(viewName) {
    if(InventoryApp.Main) {
        InventoryApp.Main.switchView(viewName);
    }
};

window.InventoryApp.Main = {
    currentView: 'list',
    cachedData: [],

    async init() {
        await this.loadInventory();
        this.switchView('list');

        // FIX: Remove old listeners and safely attach search functionality
        const searchInput = document.getElementById('inventorySearch');
        if(searchInput) {
            const newSearch = searchInput.cloneNode(true);
            searchInput.parentNode.replaceChild(newSearch, searchInput);
            newSearch.addEventListener('input', (e) => {
                this.render(e.target.value.toLowerCase().trim());
            });
        }
    },

    async loadInventory() {
        const container = document.getElementById('inventory-tree');
        if(container) container.innerHTML = '<div style="text-align:center; padding:40px; color:var(--apple-text-muted);"><i class="fa-solid fa-circle-notch fa-spin fa-2x"></i></div>';

        try {
            const res = await fetch('/api/inventory/all');

            if (res.status === 204) { this.cachedData = []; }
            else if (res.ok) { this.cachedData = await res.json(); }

            if (!this.cachedData || this.cachedData.length === 0) {
                if(container) container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--apple-text-muted);">Inventory Empty.</div>';
                return;
            }

            this.render();

            if(InventoryApp.Data && InventoryApp.Data.calculateTotals) {
                InventoryApp.Data.calculateTotals(this.cachedData);
            }

        } catch (err) {
            if(container) container.innerHTML = '<div style="color:var(--apple-red); text-align:center;">Failed to load inventory.</div>';
        }
    },

    switchView(viewName) {
        this.currentView = viewName;

        document.querySelectorAll('.segment-btn').forEach(btn => btn.classList.remove('active'));
        const activeBtn = document.getElementById(viewName === 'list' ? 'btn-list' : 'btn-batch');
        if(activeBtn) activeBtn.classList.add('active');

        const viewList = document.getElementById('view-list');
        const viewBatch = document.getElementById('view-batch');

        if(viewList && viewBatch) {
            viewList.style.display = viewName === 'list' ? 'block' : 'none';
            viewBatch.style.display = viewName === 'batch' ? 'block' : 'none';
        }

        const searchInput = document.getElementById('inventorySearch');
        if(searchInput) searchInput.value = '';

        this.render();
    },

    render(filter = "") {
        if (this.currentView === 'list') {
            if(InventoryApp.ListView) InventoryApp.ListView.render(this.cachedData, filter);
        } else {
            if(InventoryApp.BatchView) InventoryApp.BatchView.render(this.cachedData, filter);
        }
    }
};