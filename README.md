# Quản lý Ký túc xá - Nhóm 7

Hệ thống quản lý ký túc xá với backend Node.js (Express) và frontend HTML/CSS/JS thuần, giao diện hiện đại (Dark Mode, Glassmorphism).
Sử dụng Database Aiven MySQL.

## Tính năng
- Đầy đủ chức năng theo schema `DatabaseKTX.sql`
- Giao diện Single Page Application (SPA)
- Quản lý Sinh viên, Phòng, Hợp đồng, Hóa đơn
- Thống kê (Doanh thu, phòng trống, v.v.)
- Xử lý Transaction (Commit/Rollback)
- Minh họa xử lý Deadlock (Chức năng đổi giá phòng)
- Sử dụng Trigger, Stored Procedure, View từ CSDL

## Hướng dẫn chạy Local

1. Mở terminal, trỏ tới thư mục chứa project.
2. Cài đặt thư viện:
   ```bash
   npm install
   ```
3. Khởi tạo database (chỉ cần chạy 1 lần nếu chưa có data):
   ```bash
   npm run init-db
   ```
4. Chạy server:
   ```bash
   npm start
   ```
   Hoặc:
   ```bash
   npm run dev
   ```
5. Mở trình duyệt tại: `http://localhost:3000`

## Hướng dẫn Deploy lên Render

1. Đẩy toàn bộ thư mục này lên một GitHub repository.
2. Đăng nhập vào [Render.com](https://render.com).
3. Tạo mới một **Web Service**, kết nối với repository vừa tạo.
4. Render sẽ tự động nhận diện ứng dụng Node.js thông qua file `package.json`.
5. Đảm bảo các biến môi trường (`Environment Variables`) được cấu hình trên Render giống hệt trong file `.env`:
   - `DB_HOST`
   - `DB_PORT`
   - `DB_USER`
   - `DB_PASSWORD` (Nhập mật khẩu thực tế)
   - `DB_NAME`
6. Click **Deploy**.

Ngoài ra bạn cũng có thể dùng Blueprint (`render.yaml`) nếu bật tính năng Blueprint trên Render.
