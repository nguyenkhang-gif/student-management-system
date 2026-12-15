# Student Management System

Hệ thống quản lý sinh viên cho trường đại học: đăng ký học phần, thời khóa biểu, điểm và GPA.

Dự án cá nhân để học backend, chỉ dùng dữ liệu giả. **Đang ở mốc M1** (tài khoản, đăng nhập): đã có schema, seed và health check, chưa đăng nhập được. Web chưa bắt đầu.

## Công nghệ

- **API:** NestJS 11, TypeScript, Prisma 7
- **Database:** PostgreSQL 16, chạy bằng Docker
- **Web (sắp làm):** Next.js

## Chạy dự án

Cần có Node.js 22.18 trở lên (bản 22 LTS), Docker và Git.

### 1. Lấy code

```bash
git clone https://github.com/nguyenkhang-gif/student-management-system.git
cd student-management-system
```

### 2. Tạo file môi trường

`.env` ở thư mục gốc, cho PostgreSQL:

```dotenv
POSTGRES_USER=app
POSTGRES_PASSWORD=change_me
POSGRES_DB=student_manage_db
POSTGRES_PORT=5432
POSTGRES_PATH=/var/lib/postgresql/data
```

`apps/api/.env`, cho API. User, mật khẩu, cổng và tên DB phải khớp với file trên:

```dotenv
PORT=3000
DATABASE_URL="postgresql://app:change_me@localhost:5432/student_manage_db"
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=change_me
```

Hai biến `SEED_ADMIN_*` là tài khoản giáo vụ đầu tiên, do seed tạo ra.

### 3. Bật database

```bash
docker compose up -d --wait
```

### 4. Chạy API

```bash
cd apps/api
npm ci
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

### 5. Kiểm tra

```bash
curl -i http://localhost:3000/health
```

Trả về `200` khi kết nối được database, `503` khi không.

## Lệnh thường dùng

Chạy trong `apps/api`:

| Lệnh | Việc |
|---|---|
| `npm run start:dev` | Chạy API, tự tải lại khi sửa code |
| `npm test` | Chạy unit test |
| `npm run lint` | Kiểm tra và tự sửa lỗi lint |
| `npm run build` | Build |
| `npx prisma migrate dev` | Tạo và áp dụng migration sau khi sửa `schema.prisma` |
| `npx prisma db seed` | Tạo giáo vụ đầu tiên, chạy lại không tạo trùng |
| `npx prisma generate` | Sinh lại Prisma Client sau khi sửa `schema.prisma` |

Chạy ở thư mục gốc:

| Lệnh | Việc |
|---|---|
| `docker compose stop` | Dừng database, giữ dữ liệu |
| `docker compose down -v` | Xóa database và **toàn bộ dữ liệu** |

## Cấu trúc

```
apps/api/        API NestJS
  prisma/        Schema, migration và seed
  src/           Mỗi nghiệp vụ một module
docs/            PRD và đề bài từng mốc
compose.yaml     PostgreSQL cho môi trường phát triển
```

## Tài liệu

- [PRD](docs/PRD.md): phạm vi, quy tắc nghiệp vụ, mô hình dữ liệu
- [Các mốc và tiến độ](docs/README.md)
