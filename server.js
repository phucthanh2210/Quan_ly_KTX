const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// API PHÒNG KTX
// ==========================================

// Lấy danh sách phòng
app.get('/api/phong', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM PhongKTX');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Thêm phòng mới (Gọi SP sp_ThemPhongMoi)
app.post('/api/phong', async (req, res) => {
  const { maPhong, tenPhong, soLuongToiDa, giaPhong, khuVuc } = req.body;
  try {
    const [result] = await pool.query('CALL sp_ThemPhongMoi(?, ?, ?, ?, ?)', 
      [maPhong, tenPhong, soLuongToiDa, giaPhong, khuVuc]);
    // The SP returns a message
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Sửa giá phòng - An toàn deadlock (Gọi SP sp_CapNhatGiaPhong_AnToanDeadlock)
app.put('/api/phong/:id/gia', async (req, res) => {
  const { giaPhongMoi } = req.body;
  try {
    const [result] = await pool.query('CALL sp_CapNhatGiaPhong_AnToanDeadlock(?, ?)', 
      [req.params.id, giaPhongMoi]);
    res.json({ message: result[0][0].KetQua });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Xóa phòng (Gọi SP sp_XoaPhongKTX)
app.delete('/api/phong/:id', async (req, res) => {
  try {
    const [result] = await pool.query('CALL sp_XoaPhongKTX(?)', [req.params.id]);
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ==========================================
// API SINH VIÊN
// ==========================================

// Lấy danh sách sinh viên
app.get('/api/sinhvien', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM SinhVien');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Tìm sinh viên (theo mã hoặc tên)
app.get('/api/sinhvien/search', async (req, res) => {
  const { maSV, ten } = req.query;
  try {
    let rows;
    if (maSV) {
      [rows] = await pool.query('CALL TimSinhVien(?)', [maSV]);
    } else if (ten) {
      [rows] = await pool.query('CALL TimSinhVienTheoTen(?)', [ten]);
    } else {
      return res.status(400).json({ error: 'Vui lòng cung cấp mã sinh viên hoặc tên' });
    }
    
    // Procedure có thể trả về nhiều Result Set (vd: Đọc lần 1, Đọc lần 2 thành các mảng riêng biệt)
    // Ta lọc ra tất cả các kết quả là Mảng (Array), sau đó gộp chung chúng lại với nhau (flatten)
    const allResultSets = rows.filter(r => Array.isArray(r));
    let finalData = [];
    if (allResultSets.length > 0) {
      finalData = allResultSets.flat();
    } else {
      finalData = rows[0];
    }
    
    res.json(finalData);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Sinh viên theo phòng
app.get('/api/sinhvien/phong/:maPhong', async (req, res) => {
  try {
    const [rows] = await pool.query('CALL TimSinhVienTheoPhong(?)', [req.params.maPhong]);
    
    // Gộp tất cả kết quả trả về từ Procedure (để lấy cả Lần 1 và Lần 2)
    const allResultSets = rows.filter(r => Array.isArray(r));
    let finalData = [];
    if (allResultSets.length > 0) {
      finalData = allResultSets.flat();
    } else {
      finalData = rows[0];
    }
    
    res.json(finalData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Thêm sinh viên & hợp đồng
app.post('/api/sinhvien', async (req, res) => {
  const { 
    maSV, hoVaTen, ngaySinh, gioiTinh, diaChi, soDienThoai, 
    maPhong, maHD, ngayBD, ngayKT, maHoaDon, soTien 
  } = req.body;
  try {
    const [result] = await pool.query(
      'CALL sp_ThemSinhVienVaHopDong(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [maSV, hoVaTen, ngaySinh, gioiTinh, diaChi, soDienThoai, maPhong, maHD, ngayBD, ngayKT, maHoaDon, soTien]
    );
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Sửa thông tin sinh viên
app.put('/api/sinhvien/:id', async (req, res) => {
  const { hoVaTen, diaChi, soDienThoai } = req.body;
  try {
    const [result] = await pool.query('CALL sp_SuaThongTinSinhVien(?, ?, ?, ?)', 
      [req.params.id, hoVaTen, diaChi, soDienThoai]);
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Xóa sinh viên
app.delete('/api/sinhvien/:id', async (req, res) => {
  try {
    const [result] = await pool.query('CALL sp_XoaSinhVien(?)', [req.params.id]);
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Chuyển phòng
app.put('/api/sinhvien/:id/chuyenphong', async (req, res) => {
  const { maPhongMoi } = req.body;
  try {
    const [result] = await pool.query('CALL sp_ChuyenPhongSinhVien(?, ?)', 
      [req.params.id, maPhongMoi]);
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ==========================================
// API HỢP ĐỒNG
// ==========================================

// Lấy danh sách hợp đồng
app.get('/api/hopdong', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM HopDong');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Thống kê hợp đồng
app.get('/api/hopdong/thongke', async (req, res) => {
  try {
    const [rows] = await pool.query('CALL sp_ThongKeHopDongTheoTrangThai(NULL)');
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// API HÓA ĐƠN
// ==========================================

// Lấy danh sách hóa đơn
app.get('/api/hoadon', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM HoaDon');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cập nhật trạng thái
app.put('/api/hoadon/:id', async (req, res) => {
  const { trangThai } = req.body;
  try {
    const [result] = await pool.query('CALL sp_CapNhatTrangThaiHoaDon(?, ?)', 
      [req.params.id, trangThai]);
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Thanh toán hàng loạt
app.post('/api/hoadon/thanhtoan-hangloat', async (req, res) => {
  const { danhSachMaHoaDon } = req.body;
  try {
    const [result] = await pool.query('CALL sp_ThanhToanHoaDonHangLoat(?)', 
      [danhSachMaHoaDon]);
    res.json({ message: result[0][0].Message });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Hoán đổi giá 2 phòng (Demo Deadlock - SLEEP 5s để tạo cửa sổ lock)
app.post('/api/phong/hoandoi-gia', async (req, res) => {
  const { maPhong1, maPhong2 } = req.body;
  try {
    const [result] = await pool.query('CALL sp_HoanDoiGiaPhong(?, ?)', 
      [maPhong1, maPhong2]);
    res.json({ message: result[0][0].KetQua });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ==========================================
// API THỐNG KÊ & LOGS
// ==========================================

app.get('/api/thongke/phongtrong', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM View_ThongKePhongTrong');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/thongke/hoadon-chua-thanhtoan', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM View_HoaDonChuaThanhToan');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/thongke/doanhthu', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT fn_TinhTongDoanhThu() AS TongDoanhThu');
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/thongke/sv-theo-khu', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM View_ThongKeSinhVienTheoKhu');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/logs/deadlock', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM DeadlockLog ORDER BY LogID DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Catch-all route to serve the frontend for any unhandled routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
});
