# Jelajah Banyumas — Fullstack Web App (React + NestJS + Prisma + PostgreSQL)

**Jelajah Banyumas** adalah aplikasi web informasi destinasi wisata dan kuliner Kabupaten Banyumas yang dikembangkan bertahap sejak HTML/CSS, Tailwind/React, REST API NestJS (Pekan 9), hingga integrasi **PostgreSQL + Prisma ORM** (Bab 10) untuk penyimpanan data **Rencana Kunjungan** secara permanen.

## Teknologi

- **Frontend**: React 19, React Router, Vite 8.
- **Backend**: NestJS 11, TypeScript (`Module -> Controller -> Service -> PrismaService`).
- **Database & ORM**: PostgreSQL 17 + Prisma ORM (`@prisma/client` & `prisma` v6).
- **Validasi**: `class-validator`, DTO, `ValidationPipe` global.

## Skema Database (`backend/prisma/schema.prisma`)

Model utama `VisitPlan` dipetakan ke tabel PostgreSQL `visit_plans`:

| Field Prisma | Kolom PostgreSQL | Tipe | Keterangan |
|---|---|---|---|
| `id` | `id` | `String @id @default(uuid())` | Primary key UUID |
| `name` | `name` | `VarChar(100)` | Nama rencana kunjungan |
| `destinationId` | `destination_id` | `VarChar(100)` | ID destinasi wisata |
| `destinationName` | `destination_name` | `VarChar(150)` | Nama destinasi wisata |
| `visitDate` | `visit_date` | `VarChar(10)` | Tanggal kunjungan (`YYYY-MM-DD`) |
| `participantCount` | `participant_count` | `Int` | Jumlah peserta minimal 1 |
| `isCompleted` | `is_completed` | `Boolean` | Status selesai kunjungan |
| `createdAt` | `created_at` | `DateTime` | Timestamp pembuatan record |

## Cara Menjalankan Proyek (Windows / PowerShell)

### 1. Siapkan PostgreSQL & `.env`

Pastikan PostgreSQL lokal aktif di port `5432` dan database `jelajah_banyumas` sudah dibuat.

> Jika menggunakan biner portabel PostgreSQL 17 di `C:\Users\VICTUS\postgresql-17`, jalankan server dengan:
> ```powershell
> & "C:\Users\VICTUS\postgresql-17\pgsql\bin\postgres.exe" -D "C:\Users\VICTUS\postgresql-17\data"
> ```

Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/jelajah_banyumas?schema=public"
PORT=3000
```

### 2. Migrasi Prisma & Jalankan Backend

```powershell
cd backend
npm install
npx prisma migrate dev --name init
npm run start:dev
```

Backend berjalan di `http://localhost:3000/visit-plans`.

### 3. Jalankan Frontend

Buka terminal baru di root proyek (`Jelajah-Banyumas-Tugas9`):

```powershell
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173` → buka menu **Rencana kunjungan**.

## REST API `visit-plans`

| Method | Endpoint | Keterangan | Status Normal |
|---|---|---|---|
| `GET` | `/visit-plans` | Ambil seluruh rencana kunjungan dari PostgreSQL | `200` |
| `GET` | `/visit-plans/:id` | Ambil satu rencana kunjungan berdasarkan ID | `200` |
| `POST` | `/visit-plans` | Tambah rencana kunjungan baru | `201` |
| `PATCH` | `/visit-plans/:id` | Perbarui rencana kunjungan | `200` |
| `DELETE` | `/visit-plans/:id` | Hapus rencana kunjungan | `200` |
| `GET` | `/visit-plans/stats` | Query lanjutan: statistik `count`, `aggregate`, `groupBy` | `200` |
| `GET` | `/visit-plans/filter` | Query lanjutan: filter `where` (`destinationId`, `isCompleted`, `search`) | `200` |

Skenario error: `400 Bad Request` (validasi DTO), `404 Not Found` (ID tidak ditemukan), dan `409 Conflict` (duplikasi nama + destinasi + tanggal).

## Pengujian

```powershell
cd backend
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
```

Pengujian HTTP manual juga tersedia di [`backend/requests.http`](backend/requests.http).

## Screenshot Tahapan & Tampilan Desktop / Mobile

Seluruh screenshot hasil pengujian nyata tersimpan di folder [`docs/screenshots/`](docs/screenshots/):

### Tampilan Desktop

- **Beranda Desktop**:
  ![Beranda Desktop](docs/screenshots/01-desktop-beranda.png)
- **Tambah Data & Statistik PostgreSQL (Desktop)**:
  ![Tambah Data Desktop](docs/screenshots/02-desktop-rencana-tambah.png)
- **Query Lanjutan Filter `where` (Desktop)**:
  ![Filter Data Desktop](docs/screenshots/03-desktop-rencana-filter.png)
- **Edit Rencana Kunjungan (Desktop)**:
  ![Edit Data Desktop](docs/screenshots/04-desktop-rencana-edit.png)
- **Hapus Rencana Kunjungan (Desktop)**:
  ![Hapus Data Desktop](docs/screenshots/05-desktop-rencana-hapus.png)

### Tampilan Mobile

- **Beranda Mobile**:
  ![Beranda Mobile](docs/screenshots/06-mobile-beranda.png)
- **Rencana Kunjungan Mobile (Form, Statistik, Filter, Daftar)**:
  ![Rencana Kunjungan Mobile](docs/screenshots/07-mobile-rencana-kunjungan.png)

### Database PostgreSQL (Prisma Studio)

- **Tabel `VisitPlan` (`visit_plans`) di Prisma Studio**:
  ![Prisma Studio](docs/screenshots/08-prisma-studio.png)
