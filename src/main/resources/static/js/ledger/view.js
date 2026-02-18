window.LedgerApp = window.LedgerApp || {};

window.LedgerApp.View = {
    showSection(section) {
        document.getElementById('section-pending').style.display = 'none';
        document.getElementById('section-revenue').style.display = 'none';
        document.getElementById(`section-${section}`).style.display = 'block';
    },

    renderDebtors(list) {
        const tbody = document.getElementById('pending-table-body');
        if(!tbody) return;
        tbody.innerHTML = '';
        if(list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:30px; color:var(--apple-text-muted);">No accounts in arrears. 🎉</td></tr>';
            return;
        }

        list.forEach(c => {
            tbody.innerHTML += `
                <tr>
                    <td data-label="Customer" style="font-weight:600;">${c.name}</td>
                    <td data-label="Mobile" style="color:var(--apple-text-muted);">${c.mobile}</td>
                    <td data-label="Pending Bills"><span style="background:#F2F2F7; padding:4px 10px; border-radius:20px; font-size:0.85rem;">${c.billCount} Invoices</span></td>
                    <td data-label="Total Due" style="color:var(--apple-red); font-weight:600;">₹${c.totalDue.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                    <td data-label="Action"><button class="btn-action" style="padding:6px 12px; font-size:0.85rem;" onclick="LedgerApp.Main.openCustomerModal(${c.customerId})"><i class="fa-solid fa-eye"></i> View</button></td>
                </tr>`;
        });
    },

    renderSales(list) {
        const tbody = document.getElementById('revenue-table-body');
        if(!tbody) return;
        tbody.innerHTML = '';

        if(list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--apple-text-muted);">No transaction history.</td></tr>';
            return;
        }

        list.forEach(bill => {
            const status = bill.dueAmount <= 0
                ? '<span style="color:var(--apple-green); background:rgba(52,199,89,0.1); padding:4px 10px; border-radius:20px; font-size:0.8rem; font-weight:600;">Paid</span>'
                : `<span style="color:var(--apple-red); background:rgba(255,59,48,0.1); padding:4px 10px; border-radius:20px; font-size:0.8rem; font-weight:600;">Due: ₹${bill.dueAmount}</span>`;
            const custName = bill.customer ? bill.customer.name : 'Unknown';

            tbody.innerHTML += `
                <tr onclick="LedgerApp.Main.openOrderModal(${bill.id})" style="cursor:pointer;">
                    <td data-label="Date" style="color:var(--apple-text-muted);">${new Date(bill.billDate).toLocaleDateString()}</td>
                    <td data-label="Invoice ID" style="font-weight:500;">#INV-${bill.id.toString().padStart(4, '0')}</td>
                    <td data-label="Customer" style="font-weight:500;">${custName}</td>
                    <td data-label="Total" style="font-weight:600;">₹${bill.totalAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                    <td data-label="Status">${status}</td>
                    <td data-label="Action"><i class="fa-solid fa-chevron-right" style="color:var(--apple-text-muted);"></i></td>
                </tr>`;
        });
    },

    renderCustomerModal(data) {
        this.setSafeText('modal-cust-name', data.customer.name);
        this.setSafeText('modal-cust-mobile', data.customer.mobile);
        this.setSafeText('modal-total-due', `₹${data.totalDue.toLocaleString('en-IN', {minimumFractionDigits:2})}`);

        const tbody = document.getElementById('history-table-body');
        if(tbody) {
            tbody.innerHTML = '';
            if(data.bills.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px;">No invoices found.</td></tr>';
            }
            data.bills.forEach(b => {
                let statusText = b.dueAmount > 0
                    ? `<span style="color:var(--apple-red); font-weight:500;">Due: ₹${b.dueAmount}</span>`
                    : '<span style="color:var(--apple-green); font-weight:500;">Paid</span>';
                tbody.innerHTML += `
                    <tr>
                        <td data-label="Date" style="color:var(--apple-text-muted);">${new Date(b.billDate).toLocaleDateString()}</td>
                        <td data-label="Invoice #" style="font-weight:500;">#INV-${b.id}</td>
                        <td data-label="Amount" style="font-weight:600;">₹${b.totalAmount}</td>
                        <td data-label="Status">${statusText}</td>
                        <td data-label="View"><button class="btn-action" style="padding:4px 10px; font-size:0.8rem; background:transparent;" onclick="LedgerApp.Main.openOrderModal(${b.id})">View</button></td>
                    </tr>`;
            });
        }
    },

    renderBillModal(bill) {
        this.setSafeText('bill-id', `INV-${bill.id.toString().padStart(4, '0')}`);
        this.setSafeText('bill-date', new Date(bill.billDate).toLocaleString());
        this.setSafeText('bill-cust', bill.customer ? `${bill.customer.name} (${bill.customer.mobile})` : 'Unknown');

        const tbody = document.getElementById('bill-items-body');
        if(tbody) {
            tbody.innerHTML = '';
            bill.items.forEach(item => {
                const sizeData = item.size ? item.size : "Standard";
                tbody.innerHTML += `
                    <tr>
                        <td data-label="Item">
                            <div style="font-weight:500;">${item.plantName} <span style="font-weight:normal; font-size:0.85rem; color:var(--apple-blue);">(${sizeData})</span></div>
                            <div style="font-size:0.8rem; color:var(--apple-text-muted);">${item.batchName}</div>
                        </td>
                        <td data-label="Qty" style="text-align:right; font-weight:500;">${item.quantity}</td>
                        <td data-label="Total" style="text-align:right; font-weight:600;">₹${(item.quantity * item.sellingPrice).toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
                    </tr>`;
            });
        }

        this.setSafeText('bill-misc-label', bill.miscLabel || 'Additional Charges');
        this.setSafeText('bill-misc-cost', bill.miscCost ? bill.miscCost.toLocaleString('en-IN', {minimumFractionDigits:2}) : '0.00');
        this.setSafeText('bill-total', `₹${bill.totalAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}`);
        this.setSafeText('bill-paid', `₹${bill.paidAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}`);
        this.setSafeText('bill-due', `₹${bill.dueAmount.toLocaleString('en-IN', {minimumFractionDigits:2})}`);

        const payBox = document.getElementById('bill-pay-box');
        if(payBox) {
            if(bill.dueAmount > 0) {
                payBox.style.display = 'block';
                const input = document.getElementById('bill-pay-amount');
                if(input) { input.value = ''; input.placeholder = `Max: ₹${bill.dueAmount}`; }
            } else { payBox.style.display = 'none'; }
        }
    },

    setSafeText(id, text) {
        const el = document.getElementById(id);
        if(el) el.innerText = text;
    }
};