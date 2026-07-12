const API_URL = '/api';

// ==========================================
// CORE APP LOGIC
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  // Navigation
  const navItems = document.querySelectorAll('.nav-item');
  const viewSections = document.querySelectorAll('.view-section');
  const pageTitle = document.getElementById('current-page-title');

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = item.getAttribute('data-target');
      
      // Update active nav
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
      
      // Update page title
      pageTitle.innerText = item.innerText;

      // Show target view
      viewSections.forEach(section => section.classList.remove('active'));
      document.getElementById(targetId).classList.add('active');

      // Load data based on view
      loadViewData(targetId);
    });
  });

  // Theme Switcher
  const themeSwitch = document.getElementById('theme-switch');
  const body = document.body;
  const themeIcon = themeSwitch.querySelector('i');
  const themeText = themeSwitch.querySelector('span');

  themeSwitch.addEventListener('click', () => {
    body.classList.toggle('dark-theme');
    if (body.classList.contains('dark-theme')) {
      themeIcon.className = 'fa-solid fa-sun';
      themeText.innerText = 'Light Mode';
    } else {
      themeIcon.className = 'fa-solid fa-moon';
      themeText.innerText = 'Dark Mode';
    }
  });

  // Search filter for Phòng
  const searchPhong = document.getElementById('search-phong');
  if (searchPhong) {
    searchPhong.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('#table-phong tbody tr');
      rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
      });
    });
  }

  // Initial data load
  loadViewData('dashboard');
});

// Load view data
function loadViewData(viewId) {
  switch(viewId) {
    case 'dashboard':
      loadDashboard();
      break;
    case 'phongktx':
      loadPhongKTX();
      break;
    case 'sinhvien':
      loadSinhVien();
      break;
    case 'hopdong':
      loadHopDong();
      break;
    case 'hoadon':
      loadHoaDon();
      break;
    case 'deadlock':
      loadDeadlockLogs();
      break;
  }
}

// ==========================================
// UTILITIES
// ==========================================

function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('vi-VN');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
  toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function openModal(modalId) {
  document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
  // Reset form inside modal if exists
  const form = document.querySelector(`#${modalId} form`);
  if (form) form.reset();
}

async function apiCall(endpoint, method = 'GET', body = null) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    if (body) {
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Đã có lỗi xảy ra');
    }
    return data;
  } catch (error) {
    showToast(error.message, 'error');
    throw error;
  }
}

// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
  try {
    // Tổng doanh thu
    const dtData = await apiCall('/thongke/doanhthu');
    document.getElementById('dash-doanhthu').innerText = formatCurrency(dtData.TongDoanhThu || 0);

    // Hóa đơn chưa thanh toán
    const hdData = await apiCall('/thongke/hoadon-chua-thanhtoan');
    document.getElementById('dash-hoadon-chuatt').innerText = hdData.length;

    // Phòng trống
    const ptData = await apiCall('/thongke/phongtrong');
    const ptTbody = document.querySelector('#table-phongtrong tbody');
    ptTbody.innerHTML = '';
    ptData.forEach(p => {
      ptTbody.innerHTML += `
        <tr>
          <td>${p.MaPhong} - ${p.TenPhong}</td>
          <td><span class="badge badge-success">${p.SoChoTrong} chỗ</span></td>
        </tr>
      `;
    });

    // Sinh viên theo khu
    const svKhuData = await apiCall('/thongke/sv-theo-khu');
    const svKhuTbody = document.querySelector('#table-sv-khu tbody');
    svKhuTbody.innerHTML = '';
    svKhuData.forEach(k => {
      svKhuTbody.innerHTML += `
        <tr>
          <td>Khu ${k.KhuVuc}</td>
          <td>${k.TongSinhVien} SV</td>
        </tr>
      `;
    });
  } catch (e) {
    console.error('Error loading dashboard:', e);
  }
}

// ==========================================
// PHÒNG KTX
// ==========================================

async function loadPhongKTX() {
  try {
    const data = await apiCall('/phong');
    const tbody = document.querySelector('#table-phong tbody');
    tbody.innerHTML = '';
    
    data.forEach(p => {
      const isFull = p.SoLuongHienTai >= p.SoLuongToiDa;
      const statusBadge = isFull ? 
        '<span class="badge badge-danger">Đã đầy</span>' : 
        '<span class="badge badge-success">Còn trống</span>';

      tbody.innerHTML += `
        <tr>
          <td><strong>${p.MaPhong}</strong></td>
          <td>${p.TenPhong}</td>
          <td>${p.SoLuongToiDa}</td>
          <td>${p.SoLuongHienTai} ${statusBadge}</td>
          <td>${formatCurrency(p.GiaPhong)}</td>
          <td>${p.KhuVuc}</td>
          <td>
            <button class="btn btn-sm btn-warning" onclick="openSuaGiaPhong('${p.MaPhong}', ${p.GiaPhong})">
              <i class="fa-solid fa-pen-to-square"></i> Giá
            </button>
            <button class="btn btn-sm btn-danger ml-2" onclick="xoaPhong('${p.MaPhong}')">
              <i class="fa-solid fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
    });
  } catch (e) {
    console.error(e);
  }
}

async function submitPhong() {
  const ma = document.getElementById('p-ma').value;
  const ten = document.getElementById('p-ten').value;
  const suc = parseInt(document.getElementById('p-suc').value);
  const gia = parseFloat(document.getElementById('p-gia').value);
  const khu = document.getElementById('p-khu').value;

  try {
    const res = await apiCall('/phong', 'POST', {
      maPhong: ma, tenPhong: ten, soLuongToiDa: suc, giaPhong: gia, khuVuc: khu
    });
    showToast(res.message);
    closeModal('modal-phong');
    loadPhongKTX();
  } catch (e) {
    // Error handled by apiCall toast
  }
}

function openSuaGiaPhong(maPhong, giaHienTai) {
  document.getElementById('edit-p-ma').value = maPhong;
  document.getElementById('edit-p-gia').value = giaHienTai;
  openModal('modal-gia-phong');
}

async function submitSuaGiaPhong() {
  const maPhong = document.getElementById('edit-p-ma').value;
  const giaMoi = parseFloat(document.getElementById('edit-p-gia').value);

  try {
    const res = await apiCall(`/phong/${maPhong}/gia`, 'PUT', { giaPhongMoi: giaMoi });
    showToast(res.message);
    closeModal('modal-gia-phong');
    loadPhongKTX();
    // Load Deadlock logs just in case there were retries
    loadDeadlockLogs();
  } catch (e) {}
}

async function xoaPhong(maPhong) {
  if (confirm(`Bạn có chắc muốn xóa phòng ${maPhong}? Lệnh này có thể bị Trigger chặn nếu phòng còn sinh viên.`)) {
    try {
      const res = await apiCall(`/phong/${maPhong}`, 'DELETE');
      showToast(res.message);
      loadPhongKTX();
    } catch (e) {}
  }
}

// ==========================================
// SINH VIÊN
// ==========================================

let currentSinhVienList = [];

async function loadSinhVien() {
  try {
    const data = await apiCall('/sinhvien');
    renderSinhVienTable(data);
  } catch (e) { console.error(e); }
}

function renderSinhVienTable(data) {
  const tbody = document.querySelector('#table-sinhvien tbody');
  tbody.innerHTML = '';
  
  // Handle case where data is a single object from search
  const list = Array.isArray(data) ? data : (data.ThongBao ? [] : [data]);
  currentSinhVienList = list;
  
  if (data.ThongBao) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center">${data.ThongBao}</td></tr>`;
    return;
  }

  list.forEach(sv => {
    tbody.innerHTML += `
      <tr>
        <td><strong>${sv.MaSV}</strong></td>
        <td>${sv.HoVaTen}</td>
        <td>${formatDate(sv.NgaySinh)}</td>
        <td>${sv.GioiTinh}</td>
        <td>${sv.SoDienThoai}</td>
        <td><span class="badge badge-info">${sv.MaPhong}</span></td>
        <td>
          <button class="btn btn-sm btn-warning" onclick="openSuaSinhVien('${sv.MaSV}')">
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          <button class="btn btn-sm btn-danger ml-2" onclick="xoaSinhVien('${sv.MaSV}')">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  });
}

async function searchSinhVien() {
  const val = document.getElementById('search-sv-input').value.trim();
  if (!val) {
    loadSinhVien();
    return;
  }
  
  // Decide if it's code or name (simple logic: if contains SV -> code)
  const isMa = val.toUpperCase().includes('SV');
  const url = isMa ? `/sinhvien/search?maSV=${val}` : `/sinhvien/search?ten=${val}`;
  
  try {
    const data = await apiCall(url);
    renderSinhVienTable(data);
  } catch (e) {}
}

async function filterSinhVienTheoPhong() {
  const maPhong = document.getElementById('filter-phong-input').value.trim();
  if (!maPhong) return;
  try {
    const data = await apiCall(`/sinhvien/phong/${maPhong}`);
    renderSinhVienTable(Array.isArray(data) ? data : [data]);
  } catch (e) {}
}

function openSuaSinhVien(maSV) {
  const sv = currentSinhVienList.find(s => s.MaSV === maSV);
  if (sv) {
    document.getElementById('edit-sv-ma').value = sv.MaSV;
    document.getElementById('edit-sv-ten').value = sv.HoVaTen;
    document.getElementById('edit-sv-diachi').value = sv.DiaChi || '';
    document.getElementById('edit-sv-sdt').value = sv.SoDienThoai || '';
    openModal('modal-sua-sinhvien');
  }
}

async function submitSuaSinhVien() {
  const maSV = document.getElementById('edit-sv-ma').value;
  const svData = {
    hoVaTen: document.getElementById('edit-sv-ten').value,
    diaChi: document.getElementById('edit-sv-diachi').value,
    soDienThoai: document.getElementById('edit-sv-sdt').value
  };

  try {
    const res = await apiCall(`/sinhvien/${maSV}`, 'PUT', svData);
    showToast(res.message);
    closeModal('modal-sua-sinhvien');
    loadSinhVien();
  } catch (e) {}
}

async function submitSinhVien() {
  const svData = {
    maSV: document.getElementById('sv-ma').value,
    hoVaTen: document.getElementById('sv-ten').value,
    ngaySinh: document.getElementById('sv-ngay').value,
    gioiTinh: document.getElementById('sv-gioi').value,
    diaChi: document.getElementById('sv-diachi').value,
    soDienThoai: document.getElementById('sv-sdt').value,
    maPhong: document.getElementById('sv-phong').value,
    maHD: document.getElementById('sv-hd-ma').value,
    ngayBD: document.getElementById('sv-hd-bd').value,
    ngayKT: document.getElementById('sv-hd-kt').value,
    maHoaDon: document.getElementById('sv-hdon-ma').value,
    soTien: parseFloat(document.getElementById('sv-hdon-tien').value)
  };

  try {
    const res = await apiCall('/sinhvien', 'POST', svData);
    showToast(res.message);
    closeModal('modal-sinhvien');
    loadSinhVien();
  } catch (e) {}
}

async function xoaSinhVien(maSV) {
  if (confirm(`Xác nhận xóa sinh viên ${maSV}? Hợp đồng và hóa đơn liên quan cũng sẽ bị xóa (Giao tác All-or-Nothing).`)) {
    try {
      const res = await apiCall(`/sinhvien/${maSV}`, 'DELETE');
      showToast(res.message);
      loadSinhVien();
    } catch (e) {}
  }
}

function openChuyenPhong(maSV) {
  document.getElementById('chuyen-sv-ma').value = maSV;
  document.getElementById('chuyen-p-ma').value = '';
  openModal('modal-chuyen-phong');
}

async function submitChuyenPhong() {
  const maSV = document.getElementById('chuyen-sv-ma').value;
  const maPhongMoi = document.getElementById('chuyen-p-ma').value;
  try {
    const res = await apiCall(`/sinhvien/${maSV}/chuyenphong`, 'PUT', { maPhongMoi });
    showToast(res.message);
    closeModal('modal-chuyen-phong');
    loadSinhVien();
  } catch (e) {}
}

// ==========================================
// HỢP ĐỒNG
// ==========================================

async function loadHopDong() {
  try {
    const data = await apiCall('/hopdong');
    const tbody = document.querySelector('#table-hopdong tbody');
    tbody.innerHTML = '';
    
    data.forEach(hd => {
      let badgeClass = 'badge-info';
      if (hd.TrangThai === 'Hoạt động') badgeClass = 'badge-success';
      if (hd.TrangThai === 'Hết hạn' || hd.TrangThai === 'Hủy') badgeClass = 'badge-warning';

      tbody.innerHTML += `
        <tr>
          <td><strong>${hd.MaHopDong}</strong></td>
          <td>${hd.MaSV}</td>
          <td>${hd.MaPhong}</td>
          <td>${formatDate(hd.NgayBatDau)}</td>
          <td>${formatDate(hd.NgayKetThuc)}</td>
          <td><span class="badge ${badgeClass}">${hd.TrangThai}</span></td>
        </tr>
      `;
    });

    // Thống kê
    const thongKeData = await apiCall('/hopdong/thongke');
    const tkList = Array.isArray(thongKeData) ? thongKeData : [thongKeData];
    const statsDiv = document.getElementById('stats-hopdong');
    statsDiv.innerHTML = '';
    tkList.forEach(tk => {
      statsDiv.innerHTML += `
        <div class="stat-card glass-panel">
          <div class="stat-info">
            <h3>${tk.TrangThai || 'Trạng thái'}</h3>
            <h2>${tk.SoLuongHopDong || 0}</h2>
          </div>
        </div>
      `;
    });

  } catch (e) { console.error(e); }
}

// ==========================================
// HÓA ĐƠN
// ==========================================

let danhSachHoaDon = [];

async function loadHoaDon(filterStatus = '') {
  try {
    if (!filterStatus || danhSachHoaDon.length === 0) {
      danhSachHoaDon = await apiCall('/hoadon');
    }
    
    const tbody = document.querySelector('#table-hoadon tbody');
    tbody.innerHTML = '';
    document.getElementById('check-all-hoadon').checked = false;
    
    const filtered = filterStatus 
      ? danhSachHoaDon.filter(h => h.TrangThai === filterStatus) 
      : danhSachHoaDon;

    filtered.forEach(hd => {
      const isPaid = hd.TrangThai === 'Đã thanh toán';
      const badgeClass = isPaid ? 'badge-success' : 'badge-danger';
      const checkboxStr = !isPaid ? `<input type="checkbox" class="check-hd" value="${hd.MaHoaDon}">` : '';

      tbody.innerHTML += `
        <tr>
          <td>${checkboxStr}</td>
          <td><strong>${hd.MaHoaDon}</strong></td>
          <td>${hd.MaHopDong}</td>
          <td>${hd.MaSV}</td>
          <td>${formatCurrency(hd.SoTien)}</td>
          <td><span class="badge ${badgeClass}">${hd.TrangThai}</span></td>
          <td>
            ${!isPaid ? `
            <button class="btn btn-sm btn-success" onclick="capNhatTrangThaiHoaDon('${hd.MaHoaDon}', 'Đã thanh toán')">
              <i class="fa-solid fa-check"></i> TT
            </button>` : ''}
          </td>
        </tr>
      `;
    });
} catch (e) { console.error(e); }
}

function searchHoaDon() {
  const term = document.getElementById('search-hoadon').value.toLowerCase();
  const rows = document.querySelectorAll('#table-hoadon tbody tr');
  rows.forEach(row => {
    // Mã hóa đơn is the second column (index 1)
    const maHD = row.cells[1].innerText.toLowerCase();
    row.style.display = maHD.includes(term) ? '' : 'none';
  });
}

function toggleCheckAll(source) {
  const checkboxes = document.querySelectorAll('.check-hd');
  checkboxes.forEach(cb => cb.checked = source.checked);
}

async function capNhatTrangThaiHoaDon(maHoaDon, trangThai) {
  try {
    const res = await apiCall(`/hoadon/${maHoaDon}`, 'PUT', { trangThai });
    showToast(res.message);
    danhSachHoaDon = []; // Force reload
    loadHoaDon(document.getElementById('filter-hoadon').value);
  } catch (e) {}
}

async function thanhtoanHangLoat() {
  const checkboxes = document.querySelectorAll('.check-hd:checked');
  if (checkboxes.length === 0) {
    showToast('Vui lòng chọn ít nhất 1 hóa đơn để thanh toán', 'error');
    return;
  }
  
  const dsHoaDon = Array.from(checkboxes).map(cb => cb.value).join(',');
  
  if (confirm(`Xác nhận thanh toán ${checkboxes.length} hóa đơn: ${dsHoaDon}?\nĐây là Giao tác (Transaction) - nếu 1 hóa đơn bị lỗi, toàn bộ sẽ bị ROLLBACK.`)) {
    try {
      const res = await apiCall('/hoadon/thanhtoan-hangloat', 'POST', { danhSachMaHoaDon: dsHoaDon });
      showToast(res.message);
      danhSachHoaDon = []; // Force reload
      loadHoaDon();
    } catch (e) {}
  }
}

// ==========================================
// DEADLOCK LOGS
// ==========================================

async function loadDeadlockLogs() {
  try {
    const data = await apiCall('/logs/deadlock');
    const tbody = document.querySelector('#table-deadlock tbody');
    tbody.innerHTML = '';
    
    if (data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center">Chưa có sự kiện Deadlock nào xảy ra.</td></tr>`;
      return;
    }

    data.forEach(log => {
      let badgeClass = 'badge-info';
      if (log.TrangThai === 'THÀNH CÔNG') badgeClass = 'badge-success';
      if (log.TrangThai === 'DEADLOCK - RETRY') badgeClass = 'badge-warning';
      if (log.TrangThai === 'THẤT BẠI' || log.TrangThai === 'LỖI KHÁC') badgeClass = 'badge-danger';

      tbody.innerHTML += `
        <tr>
          <td>${log.LogID}</td>
          <td>${new Date(log.ThoiGian).toLocaleString('vi-VN')}</td>
          <td>${log.TenThaoTac}</td>
          <td>${log.SoLanRetry}</td>
          <td><span class="badge ${badgeClass}">${log.TrangThai}</span></td>
          <td>${log.ChiTiet}</td>
        </tr>
      `;
    });
  } catch (e) { console.error(e); }
}

async function hoanDoiGiaPhong() {
  const p1 = document.getElementById('deadlock-phong1').value.trim();
  const p2 = document.getElementById('deadlock-phong2').value.trim();
  const statusDiv = document.getElementById('deadlock-status');
  const btn = document.getElementById('btn-hoandoi');

  if (!p1 || !p2) {
    showToast('Vui lòng nhập mã 2 phòng', 'error');
    return;
  }

  // Update UI to show processing
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang chờ (5s)...';
  statusDiv.style.display = 'block';
  statusDiv.innerHTML = `
    <div style="color: var(--warning-color); margin-bottom: 8px;">
      <i class="fa-solid fa-hourglass-half fa-spin"></i> Đang gọi SP (chờ 5 giây) để hoán đổi <strong>${p1}</strong> và <strong>${p2}</strong>...
    </div>
    <div class="text-hint">Hãy nhanh tay thực hiện thao tác tương tự trên thiết bị khác với phòng ngược lại (<strong>${p2}</strong> và <strong>${p1}</strong>) để tạo Deadlock!</div>
  `;

  try {
    const res = await apiCall('/phong/hoandoi-gia', 'POST', { maPhong1: p1, maPhong2: p2 });
    
    // Check if error or success based on message
    if (res.message.includes('✅')) {
      statusDiv.innerHTML = `<div style="color: var(--success-color);"><i class="fa-solid fa-check-circle"></i> ${res.message}</div>`;
      showToast(res.message);
    } else {
      statusDiv.innerHTML = `<div style="color: var(--danger-color);"><i class="fa-solid fa-times-circle"></i> ${res.message}</div>`;
      showToast(res.message, 'error');
    }
  } catch (e) {
    statusDiv.innerHTML = `<div style="color: var(--danger-color);"><i class="fa-solid fa-times-circle"></i> Lỗi: ${e.message}</div>`;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-user"></i> Đổi bằng tay';
    loadDeadlockLogs(); // Refresh logs to show the new deadlock/success event
  }
}

async function autoDeadlock() {
  const p1 = document.getElementById('deadlock-phong1').value.trim();
  const p2 = document.getElementById('deadlock-phong2').value.trim();
  const statusDiv = document.getElementById('deadlock-status');
  const btn = document.getElementById('btn-auto-deadlock');

  if (!p1 || !p2) {
    showToast('Vui lòng nhập mã 2 phòng', 'error');
    return;
  }

  // Update UI to show processing
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gọi 2 API cùng lúc...';
  statusDiv.style.display = 'block';
  statusDiv.innerHTML = `
    <div style="color: var(--warning-color); margin-bottom: 8px;">
      <i class="fa-solid fa-bolt fa-bounce"></i> <strong>Đang bắn 2 request đồng thời vào server:</strong><br>
      - Request 1: Hoán đổi ${p1} ↔ ${p2}<br>
      - Request 2: Hoán đổi ${p2} ↔ ${p1}<br>
      <em>(Vui lòng đợi ~5 giây để MySQL phát hiện Deadlock...)</em>
    </div>
  `;

  try {
    // Fire BOTH requests at the EXACT SAME TIME using Promise.all
    // Thêm query param ngẫu nhiên (?_t=...) để trình duyệt không tự động xếp hàng (queue) 2 request này
    const req1 = apiCall('/phong/hoandoi-gia?_t=' + Date.now() + '1', 'POST', { maPhong1: p1, maPhong2: p2 });
    const req2 = apiCall('/phong/hoandoi-gia?_t=' + Date.now() + '2', 'POST', { maPhong1: p2, maPhong2: p1 });

    const [res1, res2] = await Promise.all([req1, req2]);
    
    // Check results
    let html = '';
    html += `<div><strong>Request 1:</strong> ${res1.message}</div>`;
    html += `<div><strong>Request 2:</strong> ${res2.message}</div>`;
    statusDiv.innerHTML = `<div style="color: var(--success-color);"><i class="fa-solid fa-check-circle"></i> Hoàn thành! Xem kết quả bên dưới:<br>${html}</div>`;
    
  } catch (e) {
    statusDiv.innerHTML = `<div style="color: var(--danger-color);"><i class="fa-solid fa-times-circle"></i> Có lỗi xảy ra: ${e.message}</div>`;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-bolt"></i> Tự động tạo Deadlock!';
    loadDeadlockLogs(); // Refresh logs to show the new deadlock
    
    // Also scroll to logs
    document.getElementById('table-deadlock').scrollIntoView({ behavior: 'smooth' });
  }
}
