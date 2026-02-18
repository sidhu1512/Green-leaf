window.ReportsApp = {
    charts: {}, currentData: null, sortState: { key: '', asc: false },

    init() {
        if(window.Chart) {
            Chart.defaults.color = '#86868B';
            Chart.defaults.borderColor = 'rgba(0, 0, 0, 0.05)';
            Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
        }
        this.loadData();
    },

    toggleMode(showRange) {
        const def = document.getElementById('filter-default');
        const rng = document.getElementById('filter-range');
        if (showRange) { def.style.display = 'none'; rng.style.display = 'flex'; }
        else { rng.style.display = 'none'; def.style.display = 'flex'; }
    },

    applyFilter() {
        const s = document.getElementById('startDate').value;
        const e = document.getElementById('endDate').value;
        if(s && e) this.loadData(s, e);
        else window.showToast("Define temporal bounds", "error");
    },

    resetFilter() {
        document.getElementById('startDate').value = '';
        document.getElementById('endDate').value = '';
        this.toggleMode(false);
        this.loadData();
    },

    async loadData(s='', e='') {
        try {
            let url = '/api/reports/dashboard';
            const p = new URLSearchParams();
            if(s) p.append('startDate', s);
            if(e) p.append('endDate', e);
            if(p.toString()) url += `?${p.toString()}`;

            const res = await fetch(url);
            if(!res.ok) throw new Error("Server error " + res.status);
            const data = await res.json();

            data.topProfitablePlants = data.topProfitablePlants || [];
            data.topCustomers = data.topCustomers || [];
            data.salesTrend = data.salesTrend || {};
            data.profitTrend = data.profitTrend || {};
            data.stockDistribution = data.stockDistribution || {};

            this.currentData = data;

            this.renderKPIs(data);
            this.renderCharts(data);

            this.currentData.topProfitablePlants.sort((a,b) => (b.profit || 0) - (a.profit || 0));
            this.currentData.topCustomers.sort((a,b) => (b.totalSpent || 0) - (a.totalSpent || 0));

            this.renderPlantTable();
            this.renderCustomerTable();
        } catch(err) {
            console.error("Analytics Error:", err);
            window.showError("Action Failed: Analytics Data Unreachable.");
        }
    },

    renderPlantTable() {
        const tbody = document.getElementById('top-plants-body');
        if(!tbody) return;
        tbody.innerHTML = '';

        if(this.currentData.topProfitablePlants.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:30px; color:var(--apple-text-muted);">No asset data available</td></tr>';
            return;
        }

        this.currentData.topProfitablePlants.forEach((p, idx) => {
            const rankClass = idx < 3 ? `rank-${idx+1}` : '';
            tbody.innerHTML += `
                <tr class="expand-row" onclick="ReportsApp.toggleDetail(${idx})">
                    <td data-label="Asset Name" style="font-weight:600; color:var(--apple-text);">
                        <span class="rank-num ${rankClass}">${idx + 1}</span> ${p.name || 'Unknown'}
                        <i id="chev-${idx}" class="fa-solid fa-chevron-down" style="font-size:0.8rem; color:var(--apple-muted); margin-left:8px; transition:0.3s;"></i>
                    </td>
                    <td data-label="Volume">${p.quantitySold || 0}</td>
                    <td data-label="Revenue" style="color:var(--apple-green); font-weight:500;">${this.fmt(p.revenue)}</td>
                    <td data-label="Profit" style="color:var(--apple-blue); font-weight:bold;">${this.fmt(p.profit)}</td>
                </tr>
                <tr id="detail-${idx}" class="nested-row detail-row" style="display:none; background:#F9F9FB;">
                    <td colspan="4" style="padding:0; border:none;">
                        <div style="padding:15px; border-bottom:1px solid var(--apple-border);">
                            <div class="table-wrapper" style="margin:0; box-shadow:none;">
                                <table class="nested-table mobile-cards" style="width:100%; margin:0; min-width:auto;">
                                    <thead><tr><th style="padding:8px; background:transparent;">Size</th><th style="padding:8px; background:transparent;">Qty</th><th style="padding:8px; background:transparent;">Revenue</th><th style="padding:8px; background:transparent;">Profit</th></tr></thead>
                                    <tbody>
                                        ${p.variants && p.variants.length > 0 ? p.variants.map(v => `
                                            <tr>
                                                <td data-label="Size" style="padding:8px;"><span style="background:#E5E5EA; padding:4px 8px; border-radius:6px; font-size:0.85rem;">${v.size || 'Standard'}</span></td>
                                                <td data-label="Qty" style="padding:8px;">${v.quantity || 0}</td>
                                                <td data-label="Revenue" style="padding:8px;">${this.fmt(v.revenue)}</td>
                                                <td data-label="Profit" style="padding:8px; font-weight:bold; color:var(--apple-blue);">${this.fmt(v.profit)}</td>
                                            </tr>
                                        `).join('') : '<tr><td colspan="4" style="text-align:center; padding:15px; color:var(--apple-text-muted);">No variant data</td></tr>'}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </td>
                </tr>
            `;
        });
    },

    toggleDetail(idx) {
        const row = document.getElementById(`detail-${idx}`);
        const chev = document.getElementById(`chev-${idx}`);
        if(!row || !chev) return;
        if (row.style.display === 'table-row' || row.style.display === 'flex' || row.style.display === 'block') {
            row.style.display = 'none';
            chev.style.transform = 'rotate(0deg)';
        } else {
            row.style.display = window.innerWidth <= 768 ? 'block' : 'table-row';
            chev.style.transform = 'rotate(180deg)';
        }
    },

    renderCustomerTable() {
        const tbody = document.getElementById('top-cust-body');
        if(!tbody) return;
        tbody.innerHTML = '';

        if(this.currentData.topCustomers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:30px; color:var(--apple-text-muted);">No customer data available</td></tr>';
            return;
        }

        this.currentData.topCustomers.forEach((c, idx) => {
            const rankClass = idx < 3 ? `rank-${idx+1}` : '';
            tbody.innerHTML += `
                <tr>
                    <td data-label="Client Name" style="font-weight:600; color:var(--apple-text);">
                        <span class="rank-num ${rankClass}">${idx + 1}</span> ${c.name || 'Unknown'}
                    </td>
                    <td data-label="Invoices">${c.billCount || 0}</td>
                    <td data-label="Expenditure">${this.fmt(c.totalSpent)}</td>
                    <td data-label="Profit" style="color:var(--apple-blue); font-weight:bold;">${this.fmt(c.totalProfit)}</td>
                </tr>`;
        });
    },

    sortPlants(key) { this.handleSort(this.currentData.topProfitablePlants, key); this.renderPlantTable(); },
    sortCustomers(key) { this.handleSort(this.currentData.topCustomers, key); this.renderCustomerTable(); },

    handleSort(list, key) {
        if(!list) return;
        if (this.sortState.key === key) this.sortState.asc = !this.sortState.asc;
        else { this.sortState.key = key; this.sortState.asc = false; }
        const ord = this.sortState.asc ? 1 : -1;
        list.sort((a,b) => {
            let valA = a[key] || 0;
            let valB = b[key] || 0;
            if (typeof valA === 'string') return valA.localeCompare(valB) * ord;
            return (valA - valB) * ord;
        });
    },

    switchTab(tab) {
        document.querySelectorAll('[id^="tab-"]').forEach(b => {
            b.style.color = 'var(--apple-text-muted)';
            b.style.borderBottom = '2px solid transparent';
        });
        document.getElementById('view-plants').style.display = 'none';
        document.getElementById('view-customers').style.display = 'none';

        const activeTabBtn = document.getElementById(`tab-${tab}`);
        if(activeTabBtn) {
            activeTabBtn.style.color = 'var(--apple-blue)';
            activeTabBtn.style.borderBottom = '2px solid var(--apple-blue)';
        }

        const activeView = document.getElementById(`view-${tab}`);
        if(activeView) activeView.style.display = 'block';
    },

    renderKPIs(data) {
        const revEl = document.getElementById('kpi-revenue');
        const profEl = document.getElementById('kpi-profit');
        const stockEl = document.getElementById('kpi-stock');

        if(revEl) revEl.innerText = this.fmt(data.totalRevenue);
        if(profEl) profEl.innerText = this.fmt(data.totalProfit);
        if(stockEl) stockEl.innerText = this.fmt(data.totalStockValue);
    },

    renderCharts(data) {
        const mainCanvas = document.getElementById('mainChart');
        const pieCanvas = document.getElementById('pieChart');
        if(!mainCanvas || !pieCanvas) return;

        const ctxMain = mainCanvas.getContext('2d');
        if (this.charts.main) this.charts.main.destroy();

        const gradientRevenue = ctxMain.createLinearGradient(0, 0, 0, 300);
        gradientRevenue.addColorStop(0, 'rgba(0, 122, 255, 0.2)');
        gradientRevenue.addColorStop(1, 'rgba(0, 122, 255, 0.0)');

        this.charts.main = new Chart(ctxMain, {
            type: 'line',
            data: {
                labels: Object.keys(data.salesTrend),
                datasets: [
                    { label: 'Revenue', data: Object.values(data.salesTrend), borderColor: '#007AFF', backgroundColor: gradientRevenue, fill:true, tension:0.4, borderWidth: 2, pointBackgroundColor: '#007AFF', pointBorderColor: '#fff', pointRadius: 4 },
                    { label: 'Profit', data: Object.values(data.profitTrend), borderColor: '#34C759', borderDash:[5,5], tension:0.4, borderWidth: 2, pointRadius: 0 }
                ]
            },
            options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'top', labels:{color:'var(--apple-text)'}}}, scales:{y:{beginAtZero:true, grid:{color:'rgba(0,0,0,0.05)'}}, x:{grid:{display:false}, ticks: {color: 'var(--apple-text-muted)'}}} }
        });

        const ctxPie = pieCanvas.getContext('2d');
        if (this.charts.pie) this.charts.pie.destroy();

        const sorted = Object.entries(data.stockDistribution).sort(([,a],[,b])=>b-a).slice(0,5);
        if (sorted.length === 0) sorted.push(["No Data", 1]);

        this.charts.pie = new Chart(ctxPie, {
            type: 'doughnut',
            data: {
                labels: sorted.map(k=>k[0]),
                datasets: [{ data: sorted.map(k=>k[1]), backgroundColor: ['#007AFF','#34C759','#FF9500','#FF3B30','#AF52DE'], borderWidth:0, hoverOffset: 10 }]
            },
            options: { responsive:true, maintainAspectRatio:false, cutout: '75%', plugins:{legend:{position:'right', labels: { color: 'var(--apple-text)' }}} }
        });
    },

    fmt(v) { return "₹" + (v||0).toLocaleString('en-IN', {minimumFractionDigits:0, maximumFractionDigits:2}); }
};