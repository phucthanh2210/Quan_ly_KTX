const pool = require('./db');

async function initDatabase() {
  let conn;
  try {
    conn = await pool.getConnection();
    console.log('🔄 Đang khởi tạo database...\n');

    // Drop tables in reverse dependency order
    console.log('🗑️  Xóa bảng cũ (nếu có)...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DROP TABLE IF EXISTS DeadlockLog');
    await conn.query('DROP TABLE IF EXISTS HoaDon');
    await conn.query('DROP TABLE IF EXISTS HopDong');
    await conn.query('DROP TABLE IF EXISTS SinhVien');
    await conn.query('DROP TABLE IF EXISTS PhongKTX');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // 1. Create PhongKTX table
    console.log('📦 Tạo bảng PhongKTX...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS PhongKTX (
        MaPhong VARCHAR(10) NOT NULL,
        TenPhong VARCHAR(100) NOT NULL,
        SoLuongToiDa INT NOT NULL,
        SoLuongHienTai INT NOT NULL,
        GiaPhong DECIMAL(10, 2) NOT NULL,
        KhuVuc VARCHAR(10) NOT NULL,
        CONSTRAINT PK_PhongKTX PRIMARY KEY (MaPhong),
        CONSTRAINT CK_PhongKTX_SoLuongToiDa CHECK (SoLuongToiDa > 0),
        CONSTRAINT CK_PhongKTX_SoLuongHienTai CHECK (SoLuongHienTai >= 0),
        CONSTRAINT CK_PhongKTX_GiaPhong CHECK (GiaPhong > 0),
        CONSTRAINT CK_PhongKTX_KhuVuc CHECK (KhuVuc IN ('Nam', 'Nữ'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 2. Create SinhVien table
    console.log('📦 Tạo bảng SinhVien...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS SinhVien (
        MaSV VARCHAR(10) NOT NULL,
        HoVaTen VARCHAR(100) NOT NULL,
        NgaySinh DATE NOT NULL,
        GioiTinh VARCHAR(10) NOT NULL,
        DiaChi VARCHAR(200) NOT NULL,
        SoDienThoai VARCHAR(15) NOT NULL,
        MaPhong VARCHAR(10) NOT NULL,
        CONSTRAINT PK_SinhVien PRIMARY KEY (MaSV),
        CONSTRAINT UQ_SinhVien_SDT UNIQUE (SoDienThoai),
        CONSTRAINT CK_SinhVien_GioiTinh CHECK (GioiTinh IN ('Nam', 'Nữ')),
        CONSTRAINT FK_SinhVien_PhongKTX FOREIGN KEY (MaPhong) REFERENCES PhongKTX(MaPhong)
          ON DELETE NO ACTION ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 3. Create HopDong table
    console.log('📦 Tạo bảng HopDong...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS HopDong (
        MaHopDong VARCHAR(10) NOT NULL,
        MaSV VARCHAR(10) NOT NULL,
        MaPhong VARCHAR(10) NOT NULL,
        NgayBatDau DATE NOT NULL,
        NgayKetThuc DATE NOT NULL,
        TrangThai VARCHAR(20) NULL DEFAULT 'Hoạt động',
        CONSTRAINT PK_HopDong PRIMARY KEY (MaHopDong),
        CONSTRAINT FK_HopDong_SinhVien FOREIGN KEY (MaSV) REFERENCES SinhVien(MaSV),
        CONSTRAINT FK_HopDong_PhongKTX FOREIGN KEY (MaPhong) REFERENCES PhongKTX(MaPhong),
        CONSTRAINT CK_HopDong_TrangThai CHECK (TrangThai IN ('Hoạt động', 'Hết hạn', 'Hủy'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 4. Create HoaDon table
    console.log('📦 Tạo bảng HoaDon...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS HoaDon (
        MaHoaDon VARCHAR(10) NOT NULL,
        MaHopDong VARCHAR(10) NOT NULL,
        MaSV VARCHAR(10) NOT NULL,
        SoTien DECIMAL(10, 2) NOT NULL,
        NgayLap DATE NOT NULL,
        TrangThai VARCHAR(20) NULL DEFAULT 'Chưa thanh toán',
        CONSTRAINT PK_HoaDon PRIMARY KEY (MaHoaDon),
        CONSTRAINT FK_HoaDon_SinhVien FOREIGN KEY (MaSV) REFERENCES SinhVien(MaSV),
        CONSTRAINT FK_HoaDon_HopDong FOREIGN KEY (MaHopDong) REFERENCES HopDong(MaHopDong),
        CONSTRAINT CK_HoaDon_SoTien CHECK (SoTien > 0),
        CONSTRAINT CK_HoaDon_TrangThai CHECK (TrangThai IN ('Đã thanh toán', 'Chưa thanh toán'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 5. Create DeadlockLog table
    console.log('📦 Tạo bảng DeadlockLog...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS DeadlockLog (
        LogID INT AUTO_INCREMENT PRIMARY KEY,
        ThoiGian DATETIME DEFAULT CURRENT_TIMESTAMP,
        TenThaoTac VARCHAR(200),
        SoLanRetry INT,
        TrangThai VARCHAR(50),
        ChiTiet VARCHAR(500)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Insert sample data
    console.log('\n📝 Thêm dữ liệu mẫu...');

    // PhongKTX data
    console.log('   → PhongKTX...');
    await conn.query(`
      INSERT INTO PhongKTX (MaPhong, TenPhong, SoLuongToiDa, SoLuongHienTai, GiaPhong, KhuVuc) VALUES
      ('P101', 'Phòng 101 - Khu A', 4, 2, 1200000, 'Nam'),
      ('P102', 'Phòng 102 - Khu A', 4, 0, 1200000, 'Nam'),
      ('P201', 'Phòng 201 - Khu B', 6, 2, 1200000, 'Nữ'),
      ('P202', 'Phòng 202 - Khu B', 6, 1, 1200000, 'Nữ')
    `);

    // SinhVien data
    console.log('   → SinhVien...');
    await conn.query(`
      INSERT INTO SinhVien (MaSV, HoVaTen, NgaySinh, GioiTinh, DiaChi, SoDienThoai, MaPhong) VALUES
      ('SV001', 'Nguyễn Văn Anh', '2005-03-15', 'Nam', 'Hà Nội', '0912345678', 'P101'),
      ('SV002', 'Trần Văn Bình', '2004-07-20', 'Nam', 'Đà Nẵng', '0923456789', 'P101'),
      ('SV003', 'Lê Thị Cẩm', '2005-11-02', 'Nữ', 'TP Hồ Chí Minh', '0934567890', 'P201'),
      ('SV004', 'Phạm Thị Dung', '2006-01-25', 'Nữ', 'Cần Thơ', '0945678901', 'P201'),
      ('SV005', 'Hoàng Thị Yến', '2005-05-30', 'Nữ', 'Hải Phòng', '0956789012', 'P202')
    `);

    // HopDong data
    console.log('   → HopDong...');
    await conn.query(`
      INSERT INTO HopDong (MaHopDong, MaSV, MaPhong, NgayBatDau, NgayKetThuc, TrangThai) VALUES
      ('HD001', 'SV001', 'P101', '2025-09-01', '2026-06-30', 'Hoạt động'),
      ('HD002', 'SV002', 'P101', '2025-09-01', '2026-06-30', 'Hoạt động'),
      ('HD003', 'SV003', 'P201', '2025-09-01', '2026-06-30', 'Hoạt động'),
      ('HD004', 'SV004', 'P201', '2025-09-01', '2026-06-30', 'Hoạt động'),
      ('HD005', 'SV005', 'P202', '2024-09-01', '2025-06-30', 'Hết hạn')
    `);

    // HoaDon data
    console.log('   → HoaDon...');
    await conn.query(`
      INSERT INTO HoaDon (MaHoaDon, MaHopDong, MaSV, SoTien, NgayLap, TrangThai) VALUES
      ('HDON01', 'HD001', 'SV001', 1200000, '2026-01-01', 'Đã thanh toán'),
      ('HDON02', 'HD002', 'SV002', 1200000, '2026-01-01', 'Chưa thanh toán'),
      ('HDON03', 'HD003', 'SV003', 1200000, '2026-01-01', 'Đã thanh toán'),
      ('HDON04', 'HD004', 'SV004', 1200000, '2026-01-01', 'Chưa thanh toán'),
      ('HDON05', 'HD005', 'SV005', 1200000, '2025-01-01', 'Đã thanh toán')
    `);

    console.log('\n✅ Khởi tạo database thành công!');
    console.log('📊 Dữ liệu mẫu:');
    console.log('   - 4 phòng KTX');
    console.log('   - 5 sinh viên');
    console.log('   - 5 hợp đồng');
    console.log('   - 5 hóa đơn');

  } catch (error) {
    console.error('❌ Lỗi khởi tạo database:', error.message);
  } finally {
    if (conn) conn.release();
    process.exit(0);
  }
}

initDatabase();
