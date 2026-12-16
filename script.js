            renderTable();
        }

        function updateSelectionUI() {
            const validIds = new Set(window.records.map(r => r.id));
            for (let id of selectedIds) {
                if (!validIds.has(id)) selectedIds.delete(id);
            }

            const bar = document.getElementById('bulkActionBar');
            const badge = document.getElementById('selectedCountBadge');
            const selectAllCb = document.getElementById('selectAllCheckbox');

            if (selectedIds.size > 0) {
                bar.classList.remove('hidden');
                bar.classList.add('flex');
                badge.innerText = `已选 ${selectedIds.size} 项`;
            } else {
                bar.classList.add('hidden');
                bar.classList.remove('flex');
            }

            if (selectAllCb) {
                if (currentFilteredIds.length === 0) {
                    selectAllCb.checked = false;
                    selectAllCb.indeterminate = false;
                } else {
                    const selectedInView = currentFilteredIds.filter(id => selectedIds.has(id)).length;
                    selectAllCb.checked = selectedInView === currentFilteredIds.length;
                    selectAllCb.indeterminate = selectedInView > 0 && selectedInView < currentFilteredIds.length;
                }
            }
        }

        function bulkMarkReceived() {
            if (selectedIds.size === 0) return;
            const nowStr = formatDisplayDateTime(new Date());
            let count = 0;
            window.records.forEach(r => {
                if (selectedIds.has(r.id) && !(r.receivedTime && String(r.receivedTime).trim())) {
                    r.receivedTime = nowStr;
                    count++;
                }
            });
            if (count > 0) {
                if (window.saveRecords) window.saveRecords();
                window.showToast(`已批量标记签收 ${count} 件商品`, 'success');
            } else {
                window.showToast('所选订单均已处于签收状态', 'info');
            }
            selectedIds.clear();
            renderTable();
        }

        function bulkDeleteRecords() {
            if (selectedIds.size === 0) return;
            if (!confirm(`确定要批量删除选中的 ${selectedIds.size} 条订单记录吗？此操作不可撤销。`)) return;
            const delCount = selectedIds.size;
            window.records = window.records.filter(r => !selectedIds.has(r.id));
            selectedIds.clear();
            if (window.saveRecords) window.saveRecords();
            renderTable();
            window.showToast(`已删除 ${delCount} 条订单记录`, 'info');
        }

        /* --- 4. 三点浮动菜单逻辑 --- */
        function openRowActionMenu(event, id) {
            event.stopPropagation();
            const menu = document.getElementById('rowActionMenu');
            const btn = event.currentTarget;
            const rect = btn.getBoundingClientRect();

            document.getElementById('menuDetailBtn').onclick = () => {
                closeRowActionMenu();
                openDetailModal(id);
            };
            document.getElementById('menuDeleteBtn').onclick = () => {
                closeRowActionMenu();
                askDeleteRecord(id);
            };

            menu.classList.remove('hidden');
            const menuWidth = menu.offsetWidth || 144;
            const menuHeight = menu.offsetHeight || 82;

            let left = rect.right - menuWidth;
            if (left < 12) left = 12;
            let top = rect.bottom + 6;
            if (top + menuHeight > window.innerHeight - 12) {
                top = rect.top - menuHeight - 6;
            }

            menu.style.left = `${left}px`;
            menu.style.top = `${top}px`;
        }

        function closeRowActionMenu() {
            const menu = document.getElementById('rowActionMenu');
            if (menu) menu.classList.add('hidden');
        }

        /* --- 5. 详情弹窗与内部操作逻辑 --- */
        function openDetailModal(id) {
            const r = window.records.find(x => x.id === id);
            if (!r) return;
            currentDetailRecordId = id;
            document.getElementById('detailOrderNum').innerText = r.orderNum || '无';
            document.getElementById('detailOrderTime').innerText = formatDisplayDateTime(r.orderTime);
            document.getElementById('detailReceivedTime').innerText = formatDisplayDateTime(r.receivedTime);
            document.getElementById('detailProductName').innerText = r.productName || '-';
            document.getElementById('detailDescription').innerText = r.description || '无规格描述';
            document.getElementById('detailPriceMYR').innerText = `RM ${parseFloat(r.priceMYR || 0).toFixed(2)}`;
            document.getElementById('detailPriceRMB').innerText = `¥ ${r.priceRMB || '-'}`;
            document.getElementById('detailCnCourier').innerText = r.cnCourier || '-';
            document.getElementById('detailCnTracking').innerText = r.cnTracking || '未录入';
            document.getElementById('detailMyCourier').innerText = r.myCourier || '-';
            document.getElementById('detailMyTracking').innerText = r.myTracking || '未录入';
            document.getElementById('detailRemarks').innerText = r.remarks || '无';

            const rec = !!(r.receivedTime && String(r.receivedTime).trim());
            const toggleBtn = document.getElementById('detailToggleReceiveBtn');
            if (rec) {
                toggleBtn.className = "px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm inline-flex items-center gap-1.5 border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white";
                toggleBtn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"></path></svg>撤销签收`;
            } else {
                toggleBtn.className = "px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white";
                toggleBtn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>标记签收`;
            }

            document.getElementById('detailModal').classList.remove('hidden');
        }

        function closeDetailModal() {
            document.getElementById('detailModal').classList.add('hidden');
            currentDetailRecordId = null;
        }

        function toggleReceiveFromDetail() {
            if (!currentDetailRecordId) return;
            const id = currentDetailRecordId;
            const r = window.records.find(x => x.id === id);
            closeDetailModal();
            if (!r) return;
            const rec = !!(r.receivedTime && String(r.receivedTime).trim());
            if (rec) {
                unmarkReceived(id);
            } else {
                openMarkReceivedModal(id);
            }
        }

        function editFromDetail() {
            if (!currentDetailRecordId) return;
            const id = currentDetailRecordId;
            closeDetailModal();
            editRecord(id);
        }

        function deleteFromDetail() {
            if (!currentDetailRecordId) return;
            const id = currentDetailRecordId;
            closeDetailModal();
            askDeleteRecord(id);
        }

        /* --- 常规基础函数 --- */
        function switchPage(pageName) {
            const pr = document.getElementById('pageRecords'), pa = document.getElementById('pageAnalytics');
            const t1 = document.getElementById('navTab1'), t2 = document.getElementById('navTab2');
            if (pageName === 'records') {
                pr.classList.remove('hidden'); pa.classList.add('hidden');
                t1.className = "px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all bg-white text-teal-700 shadow-sm inline-flex items-center gap-1.5";
                t2.className = "px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all text-white/90 hover:bg-white/15 inline-flex items-center gap-1.5";
            } else {
                pr.classList.add('hidden'); pa.classList.remove('hidden');
                t1.className = "px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all text-white/90 hover:bg-white/15 inline-flex items-center gap-1.5";
                t2.className = "px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all bg-white text-teal-700 shadow-sm inline-flex items-center gap-1.5";
                renderMonthlyChart();
            }
        }

        function initFlatpickrPickers() {
            const conf = { enableTime: true, time_24hr: true, dateFormat: "d/m/Y H:i", allowInput: false, disableMobile: true };
            fpOrderTime = flatpickr("#orderTime", { ...conf, defaultDate: new Date() });
            fpReceivedTime = flatpickr("#receivedTime", { ...conf, defaultDate: null });
            fpMarkReceivedTime = flatpickr("#markReceivedDateTimeInput", { ...conf, defaultDate: new Date() });
        }

        function parseToDateObj(input) {
            if (!input) return null; if (input instanceof Date) return input;
            const match = String(input).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2}))?/);
            if (match) return new Date(match[3], match[2] - 1, match[1], match[4] || 0, match[5] || 0);
            const fb = new Date(input); return isNaN(fb.getTime()) ? null : fb;
        }

        function calculateDeliveryDays(order, received) {
            const o = parseToDateObj(order); if (!o) return '-';
            const diff = (parseToDateObj(received) || new Date()) - o;
            return Math.max(0, Math.floor(diff / 86400000));
        }

        function formatDisplayDateTime(v) {
            if (!v) return '-'; const d = parseToDateObj(v); if (!d) return String(v);
            const pad = n => String(n).padStart(2, '0');
            return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }

        function getMYTrackingHighlightMap() {
            const counts = {};
            window.records.forEach(r => { const t = (r.myTracking || '').trim(); if (t) counts[t] = (counts[t] || 0) + 1; });
            const dupes = Object.keys(counts).filter(t => counts[t] > 1);
            const map = {};
            dupes.forEach((t, i) => {
                const y = i % 2 === 0;
                map[t] = {
                    count: counts[t],
                    badge: y
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white',
                    style: y
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-blue-50 border-blue-200 text-blue-700'
                };
            });
            return { map, total: dupes.length };
        }

        window.renderTable = function () {
            const tbody = document.getElementById('recordsTableBody'), es = document.getElementById('emptyState');
            const search = document.getElementById('searchInput').value.trim().toLowerCase();
            const filter = document.getElementById('statusFilter').value;
            const { map, total } = getMYTrackingHighlightMap();

            const list = window.records.filter(r => {
                const rec = !!(r.receivedTime && String(r.receivedTime).trim());
                const bun = map[(r.myTracking || '').trim()] !== undefined;
                const mSearch = [r.productName, r.orderNum, r.cnTracking, r.myTracking, r.remarks].some(s => (s || '').toLowerCase().includes(search));
                const mStat = filter === 'ALL' || (filter === 'PENDING' && !rec) || (filter === 'RECEIVED' && rec) || (filter === 'BUNDLED' && bun);
                return mSearch && mStat;
            });

            currentFilteredIds = list.map(r => r.id);
            updateStatistics(total);
            updateSelectionUI();

            tbody.innerHTML = '';
            if (!list.length) { es.classList.remove('hidden'); es.classList.add('flex'); }
            else {
                es.classList.add('hidden'); es.classList.remove('flex');
                list.forEach(r => {
                    const rec = !!(r.receivedTime && String(r.receivedTime).trim());
                    const hl = map[(r.myTracking || '').trim()];
                    const isChecked = selectedIds.has(r.id);
                    const tr = document.createElement('tr');
                    tr.className = `${isChecked ? 'bg-teal-50/70' : ''} hover:bg-slate-50/80 border-b border-slate-100 transition-colors`;

                    tr.innerHTML = `
                        <td class="px-4 xl:px-5 py-4">
                            <div class="text-xs font-bold text-slate-900 flex gap-1"><span>${r.orderNum || '无'}</span></div>
                            <div class="text-slate-400 text-[11px] font-sans mt-1">${formatDisplayDateTime(r.orderTime)}</div>
                            <div class="mt-2 pt-1.5 border-t border-dashed border-slate-200">
                                <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                    <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleRowSelect('${r.id}', this.checked)" class="w-4 h-4 rounded accent-teal-600 cursor-pointer">
                                    <span class="text-slate-500 text-[11px]">选择</span>
                                </label>
                            </div>
                        </td>
                        <td class="px-4 xl:px-5 py-4">
    <div class="font-semibold text-slate-900 max-w-[220px] lg:max-w-sm xl:max-w-lg 2xl:max-w-2xl truncate" title="${(r.productName || '').replace(/"/g, '&quot;')}">${r.productName || ''}</div>
    <div class="text-slate-400 text-xs max-w-[220px] lg:max-w-sm xl:max-w-lg 2xl:max-w-2xl truncate mt-0.5" title="${(r.description || '').replace(/"/g, '&quot;')}">${r.description || ''}</div>
</td>
                        <td class="px-5 py-4 text-right"><div class="font-extrabold text-teal-600">RM ${parseFloat(r.priceMYR || 0).toFixed(2)}</div><div class="text-slate-400 text-xs font-sans mt-0.5">¥ ${r.priceRMB || '-'}</div></td>
                        <td class="px-4 xl:px-5 py-4"><div class="text-xs font-medium text-slate-800">${r.cnCourier || '-'}</div><div class="text-slate-400 text-xs mt-1 font-sans">${r.cnTracking || '-'}</div></td>
                        <td class="px-4 xl:px-5 py-4">
                            <div class="text-xs font-medium text-slate-800">${r.myCourier || '-'}</div>
                            <div class="text-xs mt-1 font-medium ${hl ? hl.style : 'bg-slate-50 border-slate-200 text-slate-700'} px-1.5 py-0.5 rounded inline-block border">${r.myTracking || '未录入'}</div>
                            ${hl ? `<div class="mt-1"><span class="${hl.badge} text-[10px] font-bold px-2 py-0.5 rounded-full badge-pulse shadow-sm inline-flex items-center gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>集包 (${hl.count}件)</span></div>` : ''}
                        </td>
                        <td class="px-4 xl:px-5 py-4">
                            ${rec
                            ? `<div class="flex items-center gap-1.5">
                                       <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>已签收</span>
                                       <button onclick="unmarkReceived('${r.id}')" title="撤销签收" class="p-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-amber-400 text-amber-500 transition-colors"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"></path></svg></button>
                                   </div>
                                   <div class="text-slate-400 text-[11px] mt-1">${formatDisplayDateTime(r.receivedTime)}</div>`
                            : `<div class="flex items-center gap-1.5">
                                       <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>待签收</span>
                                       <button onclick="openMarkReceivedModal('${r.id}')" title="标记签收" class="p-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg></button>
                                   </div>`}
                        </td>
                        <td class="px-5 py-4 text-center text-xs font-medium text-slate-600">${rec ? `用时 ${calculateDeliveryDays(r.orderTime, r.receivedTime)} 天` : `已等 ${calculateDeliveryDays(r.orderTime, null)} 天`}</td>
                        <td class="px-5 py-4 text-center">
                            <button onclick="openRowActionMenu(event, '${r.id}')" title="更多操作" class="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:border-teal-500 hover:text-teal-600 transition-colors inline-flex items-center justify-center">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg>
                            </button>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
            }
        }

        function updateStatistics(dupes) {
            let myr = 0, rmb = 0, p = 0, r = 0;
            window.records.forEach(x => { myr += parseFloat(x.priceMYR || 0); rmb += parseFloat(x.priceRMB || 0); (x.receivedTime && String(x.receivedTime).trim()) ? r++ : p++; });
            document.getElementById('statTotalMYR').innerText = `RM ${myr.toFixed(2)}`;
            document.getElementById('statTotalRMB').innerText = `折合人民币 ¥ ${rmb.toFixed(2)}`;
            document.getElementById('statTotalItems').innerText = window.records.length;
            document.getElementById('statPendingItems').innerText = p;
            document.getElementById('statReceivedItems').innerText = r;
            document.getElementById('statDuplicateGroups').innerText = dupes;
            document.getElementById('analyticsTotalMYR').innerText = `RM ${myr.toFixed(2)}`;
        }

        function renderMonthlyChart() {
            const sums = {};
            window.records.forEach(r => {
                const d = parseToDateObj(r.orderTime);
                if (d) { const k = `${d.getFullYear()}年${String(d.getMonth() + 1).padStart(2, '0')}月`; sums[k] = (sums[k] || 0) + parseFloat(r.priceMYR || 0); }
            });
            const labels = Object.keys(sums).sort();
            const data = labels.map(l => sums[l].toFixed(2));
            const ctx = document.getElementById('monthlyExpenseChart').getContext('2d');
            if (expenseChartInstance) expenseChartInstance.destroy();

            expenseChartInstance = new Chart(ctx, {
                type: 'bar',
                data: { labels: labels.length ? labels : ['暂无'], datasets: [{ label: '月度总支出 (RM)', data: data.length ? data : [0], backgroundColor: '#0D9488', borderRadius: 8 }] },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: { ticks: { color: '#64748B' }, grid: { color: 'rgba(226, 232, 240, 0.8)' } },
                        y: { ticks: { color: '#64748B' }, grid: { color: 'rgba(226, 232, 240, 0.8)' } }
                    },
                    plugins: { legend: { labels: { color: '#1E293B' } } }
                }
            });
        }

        function openFormModal() {
            document.getElementById('formModal').classList.remove('hidden');
            if (!document.getElementById('recordId').value) {
                document.getElementById('modalTitle').innerText = '新增记录';
                document.getElementById('recordForm').reset();
                fpOrderTime.setDate(new Date());
                fpReceivedTime.clear();
            }
        }
        function closeFormModal() { document.getElementById('formModal').classList.add('hidden'); document.getElementById('recordId').value = ''; document.getElementById('recordForm').reset(); }

        function handleFormSubmit(e) {
            e.preventDefault();
            const id = document.getElementById('recordId').value;
            const data = {
                id: id || Date.now().toString(),
                orderNum: document.getElementById('orderNum').value.trim(), orderTime: document.getElementById('orderTime').value.trim(), receivedTime: document.getElementById('receivedTime').value.trim(),
                productName: document.getElementById('productName').value.trim(), description: document.getElementById('description').value.trim(),
                priceRMB: document.getElementById('priceRMB').value, priceMYR: document.getElementById('priceMYR').value,
                cnCourier: document.getElementById('cnCourier').value.trim(), cnTracking: document.getElementById('cnTracking').value.trim(),
                myCourier: document.getElementById('myCourier').value.trim(), myTracking: document.getElementById('myTracking').value.trim(),
                remarks: document.getElementById('remarks').value.trim(), other: document.getElementById('other').value.trim()
            };
            if (id) { const i = window.records.findIndex(r => r.id === id); if (i > -1) window.records[i] = data; } else window.records.unshift(data);
            if (window.saveRecords) window.saveRecords(); renderTable(); closeFormModal();
        }

        function editRecord(id) {
            const r = window.records.find(x => x.id === id); if (!r) return;
            document.getElementById('modalTitle').innerText = '修改记录';
            document.getElementById('recordId').value = r.id; document.getElementById('orderNum').value = r.orderNum || '';
            r.orderTime ? fpOrderTime.setDate(parseToDateObj(r.orderTime)) : fpOrderTime.setDate(new Date());
            r.receivedTime ? fpReceivedTime.setDate(parseToDateObj(r.receivedTime)) : fpReceivedTime.clear();
            ['productName', 'description', 'priceRMB', 'priceMYR', 'cnCourier', 'cnTracking', 'myCourier', 'myTracking', 'remarks', 'other'].forEach(k => document.getElementById(k).value = r[k] || '');
            openFormModal();
        }

        function askDeleteRecord(id) {
            if (confirm("确定要删除此订单记录？")) {
                window.records = window.records.filter(r => r.id !== id);
                selectedIds.delete(id);
                if (window.saveRecords) window.saveRecords();
                renderTable();
            }
        }

        function openMarkReceivedModal(id) {
            const r = window.records.find(x => x.id === id); if (!r) return; recordToMarkReceivedId = id;
            document.getElementById('markPreviewOrderNum').innerText = r.orderNum || '-'; document.getElementById('markPreviewProductName').innerText = r.productName || '-';
            const t = (r.myTracking || '').trim(), n = document.getElementById('markBundledNotice');
            if (t && window.records.filter(x => (x.myTracking || '').trim() === t && x.id !== id).length > 0) n.classList.remove('hidden'); else n.classList.add('hidden');
            fpMarkReceivedTime.setDate(new Date()); document.getElementById('markReceivedModal').classList.remove('hidden');
        }
        function closeMarkReceivedModal() { document.getElementById('markReceivedModal').classList.add('hidden'); recordToMarkReceivedId = null; }

        function confirmMarkReceived() {
            if (!recordToMarkReceivedId) return; const r = window.records.find(x => x.id === recordToMarkReceivedId); const val = document.getElementById('markReceivedDateTimeInput').value;
            if (!val || !val.trim()) return window.showToast('请选择时间！', 'error');
            if (r) {
                const t = val.trim(), myT = (r.myTracking || '').trim(); r.receivedTime = t; let c = 1;
                if (myT) window.records.forEach(x => { if (x.id !== r.id && (x.myTracking || '').trim() === myT) { x.receivedTime = t; c++; } });
                if (window.saveRecords) window.saveRecords(); renderTable(); window.showToast(`成功签收 ${c} 件包裹`, 'success');
            }
            closeMarkReceivedModal();
        }

        function unmarkReceived(id) {
            const r = window.records.find(x => x.id === id);
            if (r) {
                r.receivedTime = ''; let c = 1; const myT = (r.myTracking || '').trim();
                if (myT) window.records.forEach(x => { if (x.id !== r.id && (x.myTracking || '').trim() === myT && x.receivedTime) { x.receivedTime = ''; c++; } });
                if (window.saveRecords) window.saveRecords(); renderTable(); window.showToast(`撤销了 ${c} 件商品的签收`, 'info');
            }
        }

        function resetFilters() {
            document.getElementById('searchInput').value = '';
            document.getElementById('statusFilter').value = 'ALL';
            renderTable();
        }

        function getFormattedTimestamp() {
            const now = new Date();
            const pad = n => String(n).padStart(2, '0');
            const dd = pad(now.getDate());
            const mm = pad(now.getMonth() + 1);
            const yyyy = now.getFullYear();
            const hh = pad(now.getHours());
            const min = pad(now.getMinutes());
            const ss = pad(now.getSeconds());
            return `${dd}${mm}${yyyy}_${hh}${min}${ss}`;
        }

        document.addEventListener('click', function (event) {
            // 关闭表格三点操作下拉菜单
            const rowMenu = document.getElementById('rowActionMenu');
            const rowBtn = event.target.closest('button[onclick^="openRowActionMenu"]');
            if (!rowBtn && rowMenu && !rowMenu.classList.contains('hidden')) {
                rowMenu.classList.add('hidden');
            }
        });

        window.addEventListener('scroll', closeRowActionMenu, true);

        function exportDataJSON() {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(window.records, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", `pdd_${getFormattedTimestamp()}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
        }

        function exportDataCSV() {
            if (!window.records.length) return window.showToast("没有可导出的数据", "error");
            let csvContent = "\uFEFF订单号,下单时间,签收时间,商品名称,规格描述,价格(RMB),价格(MYR),中国快递,中国单号,大马快递,大马单号,备注,其他\n";
            window.records.forEach(r => {
                const row = [
                    r.orderNum, r.orderTime, r.receivedTime, r.productName, r.description,
                    r.priceRMB, r.priceMYR, r.cnCourier, r.cnTracking, r.myCourier, r.myTracking,
                    r.remarks, r.other
                ].map(v => `"${(v || '').toString().replace(/"/g, '""')}"`).join(',');
                csvContent += row + "\n";
            });
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.setAttribute("download", `pdd_${getFormattedTimestamp()}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        }

        function openSettingsModal() { document.getElementById('settingsModal').classList.remove('hidden'); }
        function closeSettingsModal() { document.getElementById('settingsModal').classList.add('hidden'); }

        window.importDataJSON = function (event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function (e) {
                let importedRecords;
                try {
                    // 去除可能存在的 UTF-8 BOM 字符后再解析
                    const cleanText = String(e.target.result || '').replace(/^\uFEFF/, '').trim();
                    importedRecords = JSON.parse(cleanText);
                } catch (parseErr) {
                    console.error("JSON 语法解析错误:", parseErr);
                    window.showToast("JSON 格式错误：" + parseErr.message, "error");
                    return;
                }

                if (!Array.isArray(importedRecords)) {
                    window.showToast("文件格式不正确：根节点必须是数组！", "error");
                    return;
                }

                try {
                    window.records = importedRecords.map((item, idx) => ({
                        ...item,
                        id: item.id ? String(item.id) : `${Date.now()}_${idx}`
                    }));

                    if (typeof selectedIds !== 'undefined' && selectedIds instanceof Set) {
                        selectedIds.clear();
                    }

                    if (typeof window.renderTable === 'function') {
                        window.renderTable();
                    }

                    if (typeof window.saveRecords === 'function') {
                        window.saveRecords();
                    }

                    if (typeof closeSettingsModal === 'function') {
                        closeSettingsModal();
                    }

                    window.showToast(`成功导入 ${window.records.length} 条记录！`, "success");
                } catch (renderErr) {
                    console.error("导入后渲染或同步错误:", renderErr);
                    window.showToast("数据渲染异常：" + renderErr.message, "error");
                }
            };
            reader.readAsText(file, 'UTF-8');
            event.target.value = '';
        };

        window.showToast = function (msg, type = 'info') {
            const c = document.getElementById('toastContainer'), t = document.createElement('div');
            t.className = `px-4 py-3 rounded-xl shadow-xl border text-sm text-white transition-all transform translate-y-2 opacity-0 flex items-center gap-2 ${type === 'success' ? 'bg-gradient-to-r from-emerald-700 to-teal-700 border-emerald-500/50' : type === 'error' ? 'bg-rose-800 border-rose-600/80' : 'bg-slate-800 border-slate-700'}`;
            const icon = type === 'success'
                ? `<svg class="w-4 h-4 text-emerald-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`
                : type === 'error'
                    ? `<svg class="w-4 h-4 text-rose-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`
                    : `<svg class="w-4 h-4 text-sky-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;
            t.innerHTML = `${icon}<span>${msg}</span>`; c.appendChild(t);
            setTimeout(() => t.classList.remove('translate-y-2', 'opacity-0'), 10);
            setTimeout(() => { t.classList.add('opacity-0'); setTimeout(() => t.remove(), 300); }, 3000);
        }