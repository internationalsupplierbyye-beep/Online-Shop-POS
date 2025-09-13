(function(){
  // Helpers
  const $ = (id) => document.getElementById(id);
  const money = (n) => (isNaN(n)?0:n).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2});
  const num = (v) => {
    if(v===undefined || v===null || v==='') return 0;
    const n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  };
  const todayISO = () => { const d=new Date(); d.setHours(0,0,0,0); return d.toISOString().slice(0,10); };

  // Tabs
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.tab').forEach(b=>b.classList.remove('is-active'));
      document.querySelectorAll('.tab-pane').forEach(p=>p.classList.remove('is-active'));
      btn.classList.add('is-active');
      document.getElementById('pane-'+btn.dataset.tab).classList.add('is-active');
    });
  });

  // Default dates
  $('orderDate').value = todayISO();
  $('repFrom').value = todayISO();
  $('repTo').value = todayISO();

  // Delivery toggle
  $('deliveryYN').addEventListener('change', function(){
    const show = this.value === 'Y';
    $('deliveryCompanyField').style.display = show ? 'block' : 'none';
    if(!show) $('deliveryCompany').value = '';
  });

  // Image previews (manual)
  function previewFile(input, imgId){
    input.addEventListener('change', ()=>{
      const file = input.files && input.files[0];
      if(!file) return;
      const reader = new FileReader();
      reader.onload = (e)=>{ $(imgId).src = e.target.result; };
      reader.readAsDataURL(file);
    });
  }
  previewFile($('productImageFile'), 'productPreview');
  previewFile($('ctImageFile'), 'ctPreview');
  previewFile($('logoFile'), 'logoPreview');

  // Product code auto-fill
  $('productCode').addEventListener('blur', ()=>{
    const code = $('productCode').value.trim();
    if(!code) return;
    const catalog = loadCatalog();
    const found = catalog.find(p => p.code === code);
    if(found){
      $('productName').value = found.name || '';
      $('salePrice').value = found.price != null ? found.price : '';
      if(found.image) {
        $('productPreview').src = found.image;
        $('productImageUrl').value = found.image.startsWith('data:') ? '' : found.image;
      }
    }
  });
  $('productImageUrl').addEventListener('input', ()=>{
    $('productPreview').src = $('productImageUrl').value || '';
  });

  // Calc
  function calc(){
    const qty = num($('qty').value);
    const sale = num($('salePrice').value);
    const discount = num($('discount').value);
    const delivery = num($('deliveryFee').value);
    const initial = num($('initialPayment').value);
    const grand = qty * sale - discount + delivery;
    const total = Math.max(grand, 0);
    const balance = Math.max(total - initial, 0);
    $('grandTotal').value = qty||sale||discount||delivery ? money(grand) : '';
    $('total').value = (qty||sale||discount||delivery) ? money(total) : '';
    $('balanceDue').value = (qty||sale||discount||delivery||initial) ? money(balance) : '';
  }
  ['qty','salePrice','discount','deliveryFee','initialPayment'].forEach(id=> $(id).addEventListener('input', calc));
  $('btnCalculate').addEventListener('click', calc);
  $('btnClear').addEventListener('click', ()=>{
    $('orderForm').reset();
    $('orderDate').value = todayISO();
    $('productPreview').src='';
    calc();
  });
  calc();

  // Storage keys
  const KEY_ORDERS = 'posOrders';
  const KEY_CATALOG = 'productCatalog';
  const KEY_SETTINGS = 'posSettings';

  // Catalog
  function loadCatalog(){ try{return JSON.parse(localStorage.getItem(KEY_CATALOG)||'[]');}catch{return []} }
  function saveCatalog(list){ localStorage.setItem(KEY_CATALOG, JSON.stringify(list)); }
  function renderCatalog(){
    const body = $('catalogBody'); body.innerHTML='';
    loadCatalog().forEach(p=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${esc(p.code)}</td><td>${esc(p.name)}</td><td>${money(p.price||0)}</td>
        <td>${p.image?`<img src="${p.image}" style="width:48px;height:48px;object-fit:cover;border:1px solid #0a3d91;border-radius:6px;background:white">`:''}</td>
        <td><button data-act="edit" data-code="${esc(p.code)}">Edit</button> <button data-act="del" data-code="${esc(p.code)}">Delete</button></td>`;
      body.appendChild(tr);
    });
  }
  $('catalogForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    const code = $('ctCode').value.trim();
    const name = $('ctName').value.trim();
    const price = num($('ctPrice').value);
    const img = $('ctPreview').src || $('ctImageUrl').value || '';
    if(!code || !name){ alert('Code & Name required'); return; }
    const list = loadCatalog();
    const idx = list.findIndex(p=>p.code===code);
    const data = {code, name, price, image: img};
    if(idx>-1) list[idx]=data; else list.push(data);
    saveCatalog(list);
    renderCatalog();
    e.target.reset();
    $('ctPreview').src='';
  });
  $('ctClear').addEventListener('click', ()=>{
    $('catalogForm').reset(); $('ctPreview').src='';
  });
  $('catalogBody').addEventListener('click', (e)=>{
    const b = e.target.closest('button'); if(!b) return;
    const code = b.getAttribute('data-code');
    const list = loadCatalog();
    const idx = list.findIndex(p=>p.code===code);
    if(idx<0) return;
    if(b.getAttribute('data-act')==='del'){
      if(confirm('Delete this product?')){ list.splice(idx,1); saveCatalog(list); renderCatalog(); }
    } else {
      const p = list[idx];
      $('ctCode').value = p.code;
      $('ctName').value = p.name;
      $('ctPrice').value = p.price;
      $('ctImageUrl').value = p.image && !p.image.startsWith('data:') ? p.image : '';
      $('ctPreview').src = p.image || '';
      window.scrollTo({top:0, behavior:'smooth'});
    }
  });

  // Settings
  function loadSettings(){ try{return JSON.parse(localStorage.getItem(KEY_SETTINGS)||'{}');}catch{return {}} }
  function saveSettings(s){ localStorage.setItem(KEY_SETTINGS, JSON.stringify(s)); }
  function renderSettings(){
    const s = loadSettings();
    $('staffIds').value = (s.staffIds||'');
    $('deliveryCompanies').value = (s.deliveryCompanies||'');
    $('bizName').value = s.bizName || '';
    $('bizAddress').value = s.bizAddress || '';
    $('logoUrl').value = s.logoUrl || '';
    $('thanksMsg').value = s.thanksMsg || 'ကျွန်ုပ်တို့ဆိုင်ကို ယုံကြည်ရွေးချယ်သည့်အတွက် ကျေးဇူးတင်ပါတယ်။';
    $('logoPreview').src = s.logoData || s.logoUrl || '';
  }
  $('settingsForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    const s = loadSettings();
    s.bizName = $('bizName').value.trim();
    s.bizAddress = $('bizAddress').value.trim();
    s.logoUrl = $('logoUrl').value.trim();
    s.logoData = $('logoPreview').src || '';
    s.thanksMsg = $('thanksMsg').value.trim();
    s.staffIds = $('staffIds').value.trim();
    s.deliveryCompanies = $('deliveryCompanies').value.trim();
    saveSettings(s);
    alert('Settings saved');
    buildStaffDropdown();
    buildDeliveryCompanyDropdown();
  });
  $('setClear').addEventListener('click', ()=>{ localStorage.removeItem(KEY_SETTINGS); renderSettings(); });

  // Orders
  function loadOrders(){ try{return JSON.parse(localStorage.getItem(KEY_ORDERS)||'[]');}catch{return []} }
  function saveOrders(list){ localStorage.setItem(KEY_ORDERS, JSON.stringify(list)); }

  function esc(s){ return (s||'').replace(/[&<>'"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
  function statusBadge(s){
    const map = {P:'seg-p', O:'seg-o', D:'seg-d', I:'seg-i', R:'seg-r', T:'seg-t'};
    const title = {P:'Pending', O:'Ordered', D:'Delivered', I:'In Progress', R:'Returned', T:'Terminated'}[s] || s;
    return `<span class="seg ${map[s]||''}" title="${title}" style="width:26px;height:26px;">${s}</span>`;
  }
  function toRow(o){
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(o.orderCode)}</td>
      <td>${statusBadge(o.status)}</td>
      <td>${esc(o.custName)}</td>
      <td>${esc(o.custPhone)}</td>
      <td>${esc(o.productName)}</td>
      <td>${o.qty||''}</td>
      <td>${o.salePrice!==undefined && o.salePrice!==null && o.salePrice!=='' ? money(o.salePrice) : ''}</td>
      <td>${o.discount? money(o.discount): ''}</td>
      <td>${o.deliveryFee? money(o.deliveryFee): ''}</td>
      <td>${o.grandTotal!=null? money(o.grandTotal): ''}</td>
      <td>${o.initialPayment? money(o.initialPayment): ''}</td>
      <td>${o.total!=null? money(o.total): ''}</td>
      <td>${o.balanceDue!=null? money(o.balanceDue): ''}</td>
      <td>${o.orderDate||''}</td>
      <td>
        <button data-act="invoice" data-id="${o.id}">Invoice</button>
        <button data-act="edit" data-id="${o.id}">Edit</button>
        <button data-act="dup" data-id="${o.id}">Duplicate</button>
        <button data-act="dupN" data-id="${o.id}">xN</button>
        <button data-act="delete" data-id="${o.id}">Delete</button>
      </td>`;
    return tr;
  }
  function renderOrders(){
    const b = $('ordersBody'); b.innerHTML='';
    loadOrders().forEach(o=> b.appendChild(toRow(o)));
  }

  $('orderForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    calc();
    const o = {
      id: Date.now().toString(),
      orderCode: $('orderCode').value.trim(),
      orderDate: $('orderDate').value || todayISO(),
      status: (document.querySelector('input[name="status"]:checked')||{}).value || 'P',
      pageName: $('pageName').value.trim(),
      staffId: ($('staffIdSel').value||'').trim(),
      deliveryYN: $('deliveryYN').value,
      deliveryCompany: ($('deliveryCompanySel').value||'').trim(),
      fbName: $('fbName').value.trim(),
      custName: $('custName').value.trim(),
      custAddress: $('custAddress').value.trim(),
      custPhone: $('custPhone').value.trim(),
      paymentStatus: $('paymentStatus').value,
      productCode: $('productCode').value.trim(),
      productName: $('productName').value.trim(),
      colour: $('colour').value.trim(),
      size: $('size').value.trim(),
      qty: num($('qty').value),
      salePrice: $('salePrice').value === '' ? null : num($('salePrice').value),
      discount: $('discount').value === '' ? null : num($('discount').value),
      deliveryFee: $('deliveryFee').value === '' ? null : num($('deliveryFee').value),
      initialPayment: $('initialPayment').value === '' ? null : num($('initialPayment').value),
      grandTotal: num(($('grandTotal').value||'').toString().replace(/,/g,'')),
      total: num(($('total').value||'').toString().replace(/,/g,'')),
      balanceDue: num(($('balanceDue').value||'').toString().replace(/,/g,'')),
      productImage: $('productPreview').src || $('productImageUrl').value || '',
      remark: $('remark').value.trim()
    };
    const list = loadOrders(); list.push(o); saveOrders(list);
    renderOrders();
    e.target.reset(); $('orderDate').value = todayISO(); $('productPreview').src=''; calc();
  });

  $('ordersBody').addEventListener('click', (e)=>{
    const btn = e.target.closest('button'); if(!btn) return;
    const id = btn.getAttribute('data-id');
    const act = btn.getAttribute('data-act');
    const list = loadOrders();
    const idx = list.findIndex(o=>o.id===id);
    if(idx<0) return;
    const o = list[idx];
    if(act==='dup'){
      // Prefill form with same data (new save will create new id)
      $('orderCode').value = suggestNextOrderCode(o.orderCode);
      $('orderDate').value = todayISO();
      (document.querySelector(`input[name="status"][value="${o.status}"]`)||{}).checked = true;
      $('pageName').value = o.pageName || '';
      $('staffIdSel').value = o.staffId || '';
      $('deliveryYN').value = o.deliveryYN || 'N';
      $('deliveryCompanyField').style.display = (o.deliveryYN==='Y')?'block':'none';
      $('deliveryCompanySel').value = o.deliveryCompany || '';
      $('fbName').value = o.fbName || '';
      $('custName').value = o.custName || '';
      $('custAddress').value = o.custAddress || '';
      $('custPhone').value = o.custPhone || '';
      $('paymentStatus').value = o.paymentStatus || 'Unpaid';
      $('productCode').value = o.productCode || '';
      $('productName').value = o.productName || '';
      $('colour').value = o.colour || '';
      $('size').value = o.size || '';
      $('qty').value = o.qty || '';
      $('salePrice').value = (o.salePrice!=null && o.salePrice!==0)? o.salePrice : '';
      $('discount').value = (o.discount!=null && o.discount!==0)? o.discount : '';
      $('deliveryFee').value = (o.deliveryFee!=null && o.deliveryFee!==0)? o.deliveryFee : '';
      $('initialPayment').value = (o.initialPayment!=null && o.initialPayment!==0)? o.initialPayment : '';
      $('productPreview').src = o.productImage || '';
      $('remark').value = o.remark || '';
      calc();
      window.scrollTo({top:0, behavior:'smooth'});
      return;
    } else if(act==='dupN'){
      let n = prompt('How many copies? (1-10)', '2');
      if(n===null) return; n = parseInt(n,10);
      if(!(n>=1 && n<=10)){ alert('Enter a number between 1 and 10'); return; }
      const copies = [];
      for(let i=1;i<=n;i++){
        const c = Object.assign({}, o);
        c.id = Date.now().toString() + '-' + i;
        c.orderDate = todayISO();
        c.orderCode = suggestNextOrderCode(o.orderCode, i);
        copies.push(c);
      }
      const newList = loadOrders().concat(copies);
      saveOrders(newList);
      renderOrders();
      return;
    } else if(act==='delete'){
      if(confirm('Delete this order?')){ list.splice(idx,1); saveOrders(list); renderOrders(); }
    } else if(act==='edit'){
      // load into form
      $('orderCode').value = o.orderCode || '';
      $('orderDate').value = o.orderDate || todayISO();
      (document.querySelector(`input[name="status"][value="${o.status}"]`)||{}).checked = true;
      $('pageName').value = o.pageName || '';
      $('staffIdSel').value = o.staffId || '';
      $('deliveryYN').value = o.deliveryYN || 'N';
      $('deliveryCompanyField').style.display = (o.deliveryYN==='Y')?'block':'none';
      $('deliveryCompanySel').value = o.deliveryCompany || '';
      $('fbName').value = o.fbName || '';
      $('custName').value = o.custName || '';
      $('custAddress').value = o.custAddress || '';
      $('custPhone').value = o.custPhone || '';
      $('paymentStatus').value = o.paymentStatus || 'Unpaid';
      $('productCode').value = o.productCode || '';
      $('productName').value = o.productName || '';
      $('colour').value = o.colour || '';
      $('size').value = o.size || '';
      $('qty').value = o.qty || '';
      $('salePrice').value = (o.salePrice!=null && o.salePrice!==0)? o.salePrice : '';
      $('discount').value = (o.discount!=null && o.discount!==0)? o.discount : '';
      $('deliveryFee').value = (o.deliveryFee!=null && o.deliveryFee!==0)? o.deliveryFee : '';
      $('initialPayment').value = (o.initialPayment!=null && o.initialPayment!==0)? o.initialPayment : '';
      $('productPreview').src = o.productImage || '';
      $('remark').value = o.remark || '';
      calc();
      // remove the original so next save becomes updated
      list.splice(idx,1); saveOrders(list); renderOrders();
      window.scrollTo({top:0, behavior:'smooth'});
    } else if(act==='invoice'){
      openInvoice(o);
    }
  });

  // CSV Export (clean header order)
  $('btnExport').addEventListener('click', ()=>{
    const list = loadOrders();
    if(!list.length){ alert('No data'); return; }
    const headers = [
      ['orderCode','Order Code'],
      ['orderDate','Order Date'],
      ['status','Status'],
      ['pageName','Page'],
      ['staffId','Staff'],
      ['deliveryYN','Delivery'],
      ['deliveryCompany','Delivery Company'],
      ['fbName','Facebook Name'],
      ['custName','Customer'],
      ['custAddress','Address'],
      ['custPhone','Phone'],
      ['paymentStatus','Payment'],
      ['productCode','Product Code'],
      ['productName','Product Name'],
      ['colour','Colour'],
      ['size','Size'],
      ['qty','Qty'],
      ['salePrice','Sale Price'],
      ['discount','Discount'],
      ['deliveryFee','Delivery Fee'],
      ['initialPayment','Initial Payment'],
      ['grandTotal','Grand Total'],
      ['total','Total'],
      ['balanceDue','Balance Due'],
      ['remark','Remark']
    ];
    const csv = [ headers.map(h=>h[1]).join(',') ]
      .concat(list.map(o => headers.map(h => {
        const key = h[0];
        let v = o[key];
        if (typeof v === 'number') v = v.toFixed(2);
        v = (v==null)?'':String(v);
        if (v.includes(',') || v.includes('"') || v.includes('\n')) v = '"' + v.replace(/"/g,'""') + '"';
        return v;
      }).join(',')));
    const blob = new Blob([csv.join('\n')], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download='orders_export.csv'; a.click(); URL.revokeObjectURL(url);
  });

  // Reports
  $('btnRunReport').addEventListener('click', runReport);
  function runReport(){
    const from = new Date($('repFrom').value || todayISO());
    const to = new Date($('repTo').value || todayISO()); to.setHours(23,59,59,999);
    const orders = loadOrders().filter(o=>{ const d=new Date(o.orderDate||todayISO()); return d>=from && d<=to; });
    const sum = (arr,k) => arr.reduce((a,c)=>a+(Number(c[k])||0),0);
    $('rpOrders').textContent = orders.length;
    $('rpQty').textContent = orders.reduce((a,c)=>a+(Number(c.qty)||0),0);
    $('rpSale').textContent = money(orders.reduce((a,c)=>a+((Number(c.qty)||0)*(Number(c.salePrice)||0)),0));
    $('rpDiscount').textContent = money(sum(orders,'discount'));
    $('rpDelivery').textContent = money(sum(orders,'deliveryFee'));
    $('rpGrand').textContent = money(sum(orders,'grandTotal'));
    $('rpInitial').textContent = money(sum(orders,'initialPayment'));
    $('rpTotal').textContent = money(sum(orders,'total'));
    $('rpBalance').textContent = money(sum(orders,'balanceDue'));
  }

  // Invoice open + export
  function openInvoice(o){
    // Fill invoice
    const s = loadSettings();
    $('invBizName').textContent = s.bizName || 'Business Name';
    $('invStaff').textContent = 'Staff: ' + (o.staffId||'-');
    $('invDelv').textContent = 'Delivery: ' + ((o.deliveryYN==='Y' ? (o.deliveryCompany||'Yes') : 'Pickup'));
    $('invBizAddress').textContent = s.bizAddress || '';
    $('invLogo').src = s.logoData || s.logoUrl || '';
    $('invCode').textContent = o.orderCode || '#';
    $('invDate').textContent = o.orderDate || todayISO();
    $('invCustName').textContent = o.custName || '';
    $('invCustAddress').textContent = o.custAddress || '';
    $('invCustPhone').textContent = o.custPhone || '';
    $('invRemark').textContent = o.remark || '';
    $('invThanks').textContent = s.thanksMsg || 'Thank you for your purchase!';

    const body = $('invBody'); body.innerHTML = '';
    const tr = document.createElement('tr');
    const price = (o.salePrice!=null)? o.salePrice : 0;
    const discount = (o.discount!=null)? o.discount : 0;
    const delivery = (o.deliveryFee!=null)? o.deliveryFee : 0;
    const qty = (o.qty||0);
    const lineTotal = qty * price - discount + delivery;
    tr.innerHTML = `<td>${esc(o.productName)}</td><td>${esc(o.productCode)}</td><td>${esc(o.colour)}</td><td>${esc(o.size)}</td><td>${qty||''}</td>
                    <td>${price!==null? money(price): ''}</td><td>${discount? money(discount): ''}</td>
                    <td>${delivery? money(delivery): ''}</td><td>${money(lineTotal)}</td>`;
    body.appendChild(tr);

    // Show modal
    const wrap = $('invoiceWrapper');
    wrap.style.display = 'flex';

    // Overlay toolbar outside invoice (not captured)
    if(!document.querySelector('.inv-toolbar')){
      const bar = document.createElement('div');
      bar.className = 'inv-toolbar';
      bar.innerHTML = '<button id="btnInvPrint">Print / PDF</button><button id="btnInvJpeg">Download JPEG</button><button id="btnInvClose">Close</button>';
      wrap.appendChild(bar);
      $('btnInvPrint').addEventListener('click', ()=> window.print());
      $('btnInvClose').addEventListener('click', ()=> { wrap.style.display='none'; });
      $('btnInvJpeg').addEventListener('click', async ()=>{
        const node = $('invoice');
        window.scrollTo(0,0);
        const canvas = await html2canvas(node, {scale:2, backgroundColor:'#ffffff'});
        canvas.toBlob((blob)=>{
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href=url; a.download=(o.orderCode||'invoice')+'.jpg'; a.click(); URL.revokeObjectURL(url);
        }, 'image/jpeg', 0.95);
      });
    }
  }

  // Close invoice when clicking outside
  $('invoiceWrapper').addEventListener('click', (e)=>{
    if(e.target.id==='invoiceWrapper'){ e.currentTarget.style.display='none'; }
  });

  
  function buildStaffDropdown(){
    const s = loadSettings();
    const sel = $('staffIdSel');
    if(!sel) return;
    sel.innerHTML = '';
    const list = (s.staffIds||'')
      .split(',')
      .map(x=>x.trim())
      .filter(Boolean);
    if(list.length===0){
      // if no settings, keep an empty option
      const opt = document.createElement('option');
      opt.value = ''; opt.textContent = '—';
      sel.appendChild(opt);
    } else {
      list.forEach((id,i)=>{
        const opt = document.createElement('option');
        opt.value = id; opt.textContent = id;
        if(i===0) opt.selected = true;
        sel.appendChild(opt);
      });
    }
  }

  
  function buildDeliveryCompanyDropdown(){
    const s = loadSettings();
    const sel = $('deliveryCompanySel');
    if(!sel) return;
    sel.innerHTML = '';
    const list = (s.deliveryCompanies||'')
      .split(',')
      .map(x=>x.trim())
      .filter(Boolean);
    if(list.length===0){
      const opt = document.createElement('option');
      opt.value = ''; opt.textContent = '—';
      sel.appendChild(opt);
    } else {
      list.forEach((name,i)=>{
        const opt = document.createElement('option');
        opt.value = name; opt.textContent = name;
        if(i===0) opt.selected = true;
        sel.appendChild(opt);
      });
    }
  }

  
  function suggestNextOrderCode(code, idx){
    if(!code) return '';
    // If code ends with -number, increment; else append -copy or -{idx}
    const m = code.match(/^(.*?)(?:[-_ ](\d+))$/);
    if(m){
      const base = m[1]; const n = parseInt(m[2]||'0',10);
      return base + '-' + (isNaN(n)?1:n+1);
    }
    if(idx!=null){ return code + '-' + idx; }
    return code + '-copy';
  }

  // Initial renders
  renderCatalog();
  renderSettings();
  buildStaffDropdown();
  buildDeliveryCompanyDropdown();
  renderOrders();
  runReport();
})();