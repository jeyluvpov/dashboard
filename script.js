(() => {
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebarToggle');
  const themeToggle = document.getElementById('themeToggle');
  const search = document.getElementById('search');
  const dataTable = document.getElementById('dataTable');
  const sortBtn = document.getElementById('sortAmount');
  const refreshBtn = document.getElementById('refreshKpis');
  const notifBadge = document.getElementById('notifBadge');
  const notifElement = document.querySelector('.notif');
  const notifModal = document.getElementById('notifModal');
  const closeNotifModal = document.getElementById('closeNotifModal');
  const notifList = document.getElementById('notifList');

  // Notification counter and list
  let notifCount = parseInt(notifBadge.textContent) || 0;
  let notifications = [];

  // Sample notification messages
  const notificationMessages = [
    'New order received from customer',
    'Product stock updated',
    'Payment processed successfully',
    'New user registration',
    'System alert triggered',
    'Report generated',
    'Inventory low on item',
    'Customer review submitted'
  ];

  function getRandomMessage() {
    return notificationMessages[Math.floor(Math.random() * notificationMessages.length)];
  }

  function formatTime(date) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  function renderNotifications() {
    notifList.innerHTML = notifications.length === 0 
      ? '<div style="padding: 20px; text-align: center; color: #666;">No notifications</div>'
      : notifications.map((n, i) => 
          `<div class="notif-item">
            <div class="notif-time">${n.time}</div>
            <div class="notif-message">${n.message}</div>
          </div>`
        ).join('');
  }

  // Click notification to show modal (don't reset immediately)
  notifElement.addEventListener('click', ()=>{
    notifModal.style.display = 'flex';
    renderNotifications();
  });

  closeNotifModal.addEventListener('click', ()=>{
    notifModal.style.display = 'none';
    // Reset when closing modal
    notifCount = 0;
    notifBadge.textContent = notifCount;
    notifications = [];
  });

  // Close modal when clicking outside
  notifModal.addEventListener('click', (e)=>{
    if(e.target === notifModal) {
      notifModal.style.display = 'none';
      notifCount = 0;
      notifBadge.textContent = notifCount;
      notifications = [];
    }
  });
  function setSidebarState(collapsed){
    if(collapsed) sidebar.classList.add('collapsed'); else sidebar.classList.remove('collapsed');
    localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0');
  }
  sidebarToggle.addEventListener('click', () => {
    if(window.innerWidth <= 640){
      sidebar.classList.toggle('open');
      return;
    }
    setSidebarState(!sidebar.classList.contains('collapsed'));
  });

  // Theme toggle
  function applyTheme(name){
    const isDark = name === 'dark';
    if(isDark) document.body.classList.add('dark'); 
    else document.body.classList.remove('dark');
    localStorage.setItem('theme', name);
    
    // Update button display
    const themeIcon = document.querySelector('.theme-icon');
    const themeLabel = document.querySelector('.theme-label');
    if(themeIcon && themeLabel) {
      themeIcon.textContent = isDark ? '🌙' : '☀️';
      themeLabel.textContent = isDark ? 'Dark Mode' : 'Light Mode';
    }
  }
  themeToggle.addEventListener('click', ()=>{
    applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark');
  });

  // Init from localStorage
  if(localStorage.getItem('theme') === 'dark') applyTheme('dark');
  else applyTheme('light');
  if(localStorage.getItem('sidebarCollapsed') === '1') setSidebarState(true);

  // Menu active state and page switching
  document.getElementById('menu').addEventListener('click', (e)=>{
    const a = e.target.closest('.menu-item'); if(!a) return;
    // when sidebar is collapsed on desktop, ignore menu clicks
    if(sidebar.classList.contains('collapsed') && window.innerWidth > 640) return;
    document.querySelectorAll('.menu-item').forEach(i=>i.classList.remove('active'));
    a.classList.add('active');
    // Update active menu display in topbar
    const menuLabel = a.querySelector('.label').textContent;
    document.getElementById('activeMenuLabel').textContent = menuLabel;
    
    // Switch pages
    const pageKey = a.getAttribute('data-key');
    if(pageKey) switchPage(pageKey);
  });

  // Page switching logic
  function switchPage(pageKey){
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    const pageEl = document.getElementById(pageKey + 'Page');
    if(pageEl) pageEl.classList.add('active');
  }

  // Search filter
  search.addEventListener('input', ()=>{
    const q = search.value.trim().toLowerCase();
    const rows = dataTable.tBodies[0].rows;
    for(const r of rows){
      const text = r.innerText.toLowerCase();
      r.style.display = text.includes(q) ? '' : 'none';
    }
  });

  // Sorting by Amount column (4th column index 3)
  let sortDir = 1; // 1 asc, -1 desc
  sortBtn.addEventListener('click', ()=>{
    const tbody = dataTable.tBodies[0];
    const rows = Array.from(tbody.rows);
    rows.sort((a,b)=>{
      const va = parseFloat(a.cells[3].dataset.value || a.cells[3].innerText.replace(/[^0-9.-]+/g,'')) || 0;
      const vb = parseFloat(b.cells[3].dataset.value || b.cells[3].innerText.replace(/[^0-9.-]+/g,'')) || 0;
      return (va - vb) * sortDir;
    });
    sortDir *= -1;
    rows.forEach(r=>tbody.appendChild(r));
  });

  // KPIs randomize and chart
  const kpiRevenue = document.querySelector('#kpiRevenue span');
  const kpiOrders = document.querySelector('#kpiOrders span');
  const kpiUsers = document.querySelector('#kpiUsers span');
  const kpiConversion = document.querySelector('#kpiConversion span');
  const chartEl = document.getElementById('salesChart');
  let canvas = null;
  let ctx = null;
  let useCanvas = false;
  if(chartEl && chartEl.tagName === 'CANVAS'){
    canvas = chartEl;
    ctx = canvas.getContext('2d');
    useCanvas = true;
  }

  function rand(min,max){return Math.floor(Math.random()*(max-min+1))+min}

  // chart colors and helper
  const chartColors = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#6366f1'];
  const productLabels = ['T-Shirt','Pants','Shoes','Jacket','Dress','Socks','Hat','Shorts'];
  
  // Track KPI values for realistic updates
  let kpiState = {
    revenue: 12340,
    orders: 345,
    users: 1230,
    conversion: 3.2
  };

  // Track product sales for incremental updates
  let productSales = [34, 42, 32, 81, 72, 26, 55, 38];
  
  function hexToRgba(hex, a){
    const h = hex.replace('#','');
    const r = parseInt(h.substring(0,2),16);
    const g = parseInt(h.substring(2,4),16);
    const b = parseInt(h.substring(4,6),16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  function updateKpis(){
    // Adjust values realistically (±5-8%)
    kpiState.revenue = Math.round(kpiState.revenue * (1 + (Math.random() - 0.5) * 0.16));
    kpiState.orders = Math.round(kpiState.orders * (1 + (Math.random() - 0.5) * 0.12));
    kpiState.users = Math.round(kpiState.users * (1 + (Math.random() - 0.5) * 0.08));
    kpiState.conversion = parseFloat(kpiState.conversion) + (Math.random() - 0.5) * 0.8;
    kpiState.conversion = Math.max(0.1, Math.min(8, kpiState.conversion));
    
    // Update product sales randomly (sometimes increase, sometimes stay same)
    productSales = productSales.map(sales => {
      const change = Math.round(Math.random() * 5); // 0 to +5
      return sales + change;
    });
    
    kpiRevenue.textContent = kpiState.revenue.toLocaleString();
    kpiOrders.textContent = kpiState.orders;
    kpiUsers.textContent = kpiState.users.toLocaleString();
    kpiConversion.textContent = kpiState.conversion.toFixed(1) + '%';
    // Increment notification counter and add notification
    notifCount++;
    notifications.push({ time: formatTime(new Date()), message: getRandomMessage() });
    notifBadge.textContent = notifCount;
    drawChart();
  }
  
  function drawChart(){
    // Canvas rendering
    if(useCanvas && canvas && ctx){
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const cssWidth = Math.max(100, rect.width);
      const cssHeight = 300;

      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      canvas.style.width = cssWidth + 'px';
      canvas.style.height = cssHeight + 'px';

      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,cssWidth,cssHeight);

      const padding = { top:30, right:20, bottom:50, left:50 };
      const chartW = cssWidth - padding.left - padding.right;
      const chartH = cssHeight - padding.top - padding.bottom;

      const data = productSales;
      const max = Math.max(...data,100);
      const isDark = document.body.classList.contains('dark');

      // grid
      ctx.strokeStyle = isDark ? '#334155' : '#e6eef8';
      ctx.lineWidth = 1;
      ctx.font = '12px Segoe UI';
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      for(let i=0;i<=5;i++){
        const y = padding.top + (chartH/5)*i;
        ctx.beginPath(); ctx.moveTo(padding.left,y); ctx.lineTo(padding.left+chartW,y); ctx.stroke();
        const yVal = Math.round((max/5)*(5-i)); ctx.textAlign='right'; ctx.fillText(yVal,padding.left-10,y+4);
      }

      // bars
      const barW = chartW / data.length * 0.6;
      const gap = (chartW - barW * data.length) / (data.length + 1);
      data.forEach((v,i)=>{
        const x = padding.left + gap + i*(barW+gap);
        const barH = (v/max)*chartH; const y = padding.top + chartH - barH;
        const grad = ctx.createLinearGradient(x,y,x,padding.top+chartH);
        grad.addColorStop(0, chartColors[i]); grad.addColorStop(1, hexToRgba(chartColors[i],0.42));
        ctx.fillStyle = grad; ctx.fillRect(x,y,barW,barH);
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a'; ctx.textAlign='center'; ctx.font='bold 13px Segoe UI'; ctx.fillText(v,x+barW/2,y-8);
        ctx.fillStyle = isDark ? '#94a3b8' : '#64748b'; ctx.font='12px Segoe UI'; ctx.fillText(productLabels[i], x+barW/2, padding.top+chartH+30);
      });

      // axes
      ctx.strokeStyle = isDark ? '#475569' : '#cbd5e1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(padding.left,padding.top); ctx.lineTo(padding.left,padding.top+chartH); ctx.lineTo(padding.left+chartW,padding.top+chartH); ctx.stroke();
      return;
    }

    // DOM fallback (div bars)
    if(!chartEl) return;
    const cssWidth = chartEl.clientWidth || 600; const cssHeight = 300;
    chartEl.innerHTML = '';
    chartEl.style.display = 'flex'; chartEl.style.alignItems = 'flex-end'; chartEl.style.height = cssHeight + 'px'; chartEl.style.padding = '30px 20px 50px 50px'; chartEl.style.gap = '10px';
    const data = productSales; const max = Math.max(...data,100);
    const charHeight = cssHeight - 30 - 50;
    data.forEach((v,i)=>{
      const barWrapper = document.createElement('div'); barWrapper.style.flex='1 1 auto'; barWrapper.style.display='flex'; barWrapper.style.flexDirection='column'; barWrapper.style.alignItems='center'; barWrapper.style.justifyContent='flex-end'; barWrapper.style.height='100%';
      const valueLabel = document.createElement('div'); valueLabel.textContent = v; valueLabel.style.fontWeight='700'; valueLabel.style.fontSize='13px'; valueLabel.style.marginBottom='8px'; valueLabel.style.order='1';
      const barH = Math.max(4, Math.round((v/max)*charHeight)); 
      const bar = document.createElement('div'); bar.style.width='100%'; bar.style.height=barH+'px'; bar.style.borderRadius='6px 6px 0 0'; bar.style.background=`linear-gradient(180deg, ${chartColors[i]}, ${hexToRgba(chartColors[i],0.5)})`; bar.style.boxShadow='inset 0 -6px 10px rgba(0,0,0,0.04)'; bar.style.order='2';
      const monthLabel = document.createElement('div'); monthLabel.textContent = productLabels[i]; monthLabel.style.marginTop='8px'; monthLabel.style.fontSize='12px'; monthLabel.style.color='var(--muted)'; monthLabel.style.order='3';
      barWrapper.appendChild(valueLabel); barWrapper.appendChild(bar); barWrapper.appendChild(monthLabel); chartEl.appendChild(barWrapper);
    });
  }

  // ensure chart draws once layout is ready and on resize
  window.addEventListener('resize', ()=>{
    drawChart();
  });

  // Refresh button click handler
  refreshBtn.addEventListener('click', ()=>{
    updateKpis();
  });

  // Users page handlers
  const addUserBtn = document.getElementById('addUserBtn');
  const filterUserStatusBtn = document.getElementById('filterUserStatus');
  const usersTable = document.getElementById('usersTable');

  if(addUserBtn) {
    addUserBtn.addEventListener('click', ()=>{
      alert('Add user feature would open a dialog form here');
    });
  }

  if(filterUserStatusBtn) {
    let userFilterDir = 1;
    filterUserStatusBtn.addEventListener('click', ()=>{
      const tbody = usersTable.tBodies[0];
      const rows = Array.from(tbody.rows);
      const statusOrder = {Active:1, Inactive:2, Pending:3};
      rows.sort((a,b)=>{
        const statusA = a.cells[3].textContent.trim();
        const statusB = b.cells[3].textContent.trim();
        const valA = statusOrder[statusA] || 0;
        const valB = statusOrder[statusB] || 0;
        return (valA - valB) * userFilterDir;
      });
      userFilterDir *= -1;
      rows.forEach(r=>tbody.appendChild(r));
    });
  }

  // Orders page handlers
  const newOrderBtn = document.getElementById('newOrderBtn');
  const filterOrderStatusBtn = document.getElementById('filterOrderStatus');
  const sortOrderAmountBtn = document.getElementById('sortOrderAmount');
  const ordersTable = document.getElementById('ordersTable');

  if(newOrderBtn) {
    newOrderBtn.addEventListener('click', ()=>{
      alert('Create new order feature would open a form here');
    });
  }

  if(filterOrderStatusBtn) {
    let orderFilterDir = 1;
    filterOrderStatusBtn.addEventListener('click', ()=>{
      const tbody = ordersTable.tBodies[0];
      const rows = Array.from(tbody.rows);
      const statusOrder = {Paid:1, Shipped:2, Pending:3, Cancelled:4};
      rows.sort((a,b)=>{
        const statusA = a.cells[6].textContent.trim();
        const statusB = b.cells[6].textContent.trim();
        const valA = statusOrder[statusA] || 0;
        const valB = statusOrder[statusB] || 0;
        return (valA - valB) * orderFilterDir;
      });
      orderFilterDir *= -1;
      rows.forEach(r=>tbody.appendChild(r));
    });
  }

  if(sortOrderAmountBtn) {
    let orderSortDir = 1;
    sortOrderAmountBtn.addEventListener('click', ()=>{
      const tbody = ordersTable.tBodies[0];
      const rows = Array.from(tbody.rows);
      rows.sort((a,b)=>{
        const va = parseFloat(a.cells[4].dataset.value) || 0;
        const vb = parseFloat(b.cells[4].dataset.value) || 0;
        return (va - vb) * orderSortDir;
      });
      orderSortDir *= -1;
      rows.forEach(r=>tbody.appendChild(r));
    });
  }

  // Settings page handlers
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const resetSettingsBtn = document.getElementById('resetSettingsBtn');

  if(saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', ()=>{
      const settingsInputs = document.querySelectorAll('.setting-input, .setting-select, .toggle-switch');
      const settings = {};
      settingsInputs.forEach(input => {
        if(input.classList.contains('toggle-switch')) {
          settings[input.parentElement.previousElementSibling.textContent] = input.checked;
        } else {
          settings[input.previousElementSibling?.textContent || input.previousElementSibling?.value] = input.value;
        }
      });
      localStorage.setItem('dashboardSettings', JSON.stringify(settings));
      alert('Settings saved successfully!');
    });
  }

  if(resetSettingsBtn) {
    resetSettingsBtn.addEventListener('click', ()=>{
      if(confirm('Are you sure you want to reset all settings to default?')) {
        document.querySelectorAll('.setting-input').forEach(input => {
          if(input.value === 'Panot User') input.value = 'Panot User';
          else if(input.value.includes('@')) input.value = 'panot@example.com';
          else if(input.value.includes('+1')) input.value = '+1-234-567-8900';
        });
        document.querySelectorAll('.setting-select').forEach(select => {
          if(select.name === 'theme') select.value = 'Light';
          else if(select.name === 'sidebar') select.value = 'Left (Collapsible)';
          else if(select.name === 'font') select.value = 'Normal';
        });
        alert('Settings reset to default!');
      }
    });
  }

  // Products page handlers
  const addProductBtn = document.getElementById('addProductBtn');
  const productSearch = document.getElementById('productSearch');
  const productCategory = document.getElementById('productCategory');
  const productSort = document.getElementById('productSort');
  const productsGrid = document.querySelector('.products-grid');
  
  // Image viewer modal handlers
  const imageViewerModal = document.getElementById('imageViewerModal');
  const viewerImage = document.getElementById('viewerImage');
  const closeImageViewer = document.getElementById('closeImageViewer');
  const imageAltText = document.getElementById('imageAlt');

  if(addProductBtn) {
    addProductBtn.addEventListener('click', ()=>{
      alert('Add product feature would open a form here');
    });
  }

  // Product image viewer functionality
  function openImageViewer(imgSrc, altText) {
    viewerImage.src = imgSrc;
    imageAltText.textContent = altText;
    imageViewerModal.classList.add('active');
    imageViewerModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function closeImageViewerModal() {
    imageViewerModal.classList.remove('active');
    imageViewerModal.style.display = 'none';
    document.body.style.overflow = '';
  }

  // Close button handler
  closeImageViewer.addEventListener('click', closeImageViewerModal);

  // Close modal when clicking outside the image
  imageViewerModal.addEventListener('click', (e) => {
    if(e.target === imageViewerModal) {
      closeImageViewerModal();
    }
  });

  // Close modal on Escape key
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && imageViewerModal.style.display === 'flex') {
      closeImageViewerModal();
    }
  });

  // Setup click handlers for product images
  function setupProductImageViewers() {
    const productImages = document.querySelectorAll('.product-image');
    productImages.forEach(container => {
      container.addEventListener('click', () => {
        const img = container.querySelector('.product-img');
        const productCard = container.closest('.product-card');
        const productName = productCard.querySelector('h3').textContent;
        openImageViewer(img.src, productName);
      });

      // Keyboard support (Enter/Space)
      container.addEventListener('keydown', (e) => {
        if(e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const img = container.querySelector('.product-img');
          const productCard = container.closest('.product-card');
          const productName = productCard.querySelector('h3').textContent;
          openImageViewer(img.src, productName);
        }
      });
    });
  }

  // Setup viewers when page loads or when products are sorted
  setupProductImageViewers();

  // Product search functionality
  if(productSearch) {
    productSearch.addEventListener('input', ()=>{
      const searchTerm = productSearch.value.toLowerCase();
      document.querySelectorAll('.product-card').forEach(card => {
        const productName = card.querySelector('h3').textContent.toLowerCase();
        const productDesc = card.querySelector('.product-desc').textContent.toLowerCase();
        const matches = productName.includes(searchTerm) || productDesc.includes(searchTerm);
        card.style.display = matches ? '' : 'none';
      });
      setupProductImageViewers(); // Re-setup after filtering
    });
  }

  // Product sorting functionality
  if(productSort) {
    productSort.addEventListener('change', ()=>{
      const sortType = productSort.value;
      const cards = Array.from(document.querySelectorAll('.product-card'));
      
      cards.sort((a, b) => {
        if(sortType === 'name') {
          const nameA = a.querySelector('h3').textContent;
          const nameB = b.querySelector('h3').textContent;
          return nameA.localeCompare(nameB);
        } else if(sortType === 'price-low') {
          const priceA = parseFloat(a.querySelector('.product-price').textContent.replace('$',''));
          const priceB = parseFloat(b.querySelector('.product-price').textContent.replace('$',''));
          return priceA - priceB;
        } else if(sortType === 'price-high') {
          const priceA = parseFloat(a.querySelector('.product-price').textContent.replace('$',''));
          const priceB = parseFloat(b.querySelector('.product-price').textContent.replace('$',''));
          return priceB - priceA;
        } else if(sortType === 'rating') {
          const ratingA = a.querySelector('.stars').textContent.split('★').length - 1;
          const ratingB = b.querySelector('.stars').textContent.split('★').length - 1;
          return ratingB - ratingA;
        }
        return 0;
      });
      
      cards.forEach(card => productsGrid.appendChild(card));
      setupProductImageViewers(); // Re-setup after sorting
    });
  }

  // initial draw
  updateKpis();

})();
