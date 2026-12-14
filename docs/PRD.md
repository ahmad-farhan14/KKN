# Product Requirements Document (PRD)
## Sistem Monitoring IoT Sampah Organik & Komposter 12 Bilik (Proyek KKN)

| Atribut | Keterangan |
| :--- | :--- |
| **Nama Produk** | **Komposter Pintar** — Modul Monitoring Sampah Organik |
| **Versi Dokumen** | `v1.4` (Diperbarui 14 Desember 2026 — Penambahan Modul Monitoring Anorganik `/anorganik` & Input Manual Berat Harian/Bulanan) |
| **Konteks Organisasi** | Proyek besar KKN (>30 orang, lintas kelompok: Elektro/IoT, Organik, Anorganik, Admin/Web) |
| **Ruang Lingkup Pemilik** | Job **`1.02`** (Kebutuhan Data IoT), **`2.03`** (Database MySQL), **`4.02`** (Dashboard Monitoring Organik) + Modul Monitoring Anorganik |
| **Arsitektur Halaman** | **Publik 3 Halaman + Area Petugas:** `/` (3D Scroll 1 Bilik), `/dashboard` (Organik 2D Publik *Read-Only*), `/anorganik` (Anorganik 2D Publik *Read-Only*), serta `/login` & `/petugas` (Input Manual Organik & Anorganik Khusus Admin/Petugas) |
| **Target Pengguna** | Masyarakat umum (akses publik tanpa login), Petugas Lapangan, & Admin KKN |

---

## 1. Latar Belakang & Tujuan

Di lokasi KKN terdapat **Tempat Penampungan** berupa bak komposter permanen bersekat **12 bilik (Blok A `#1–#6` & Blok B `#7–#12`)** yang seluruhnya digunakan untuk mengolah sampah organik warga menjadi kompos, serta titik pengumpulan di **Lingkungan Warga**.

### Tujuan Utama
1. Menyediakan **kontrak data IoT standar (`1.02`)** yang jelas untuk disepakati bersama tim Elektro (hardware ESP32/ESP8266).
2. Menyediakan **penyimpanan database MySQL (`2.03`)** yang mencatat berat dan ketinggian sampah organik secara terpisah menurut perangkat dan sumber lokasi.
3. Menyediakan **antarmuka web publik (`4.02`)** agar masyarakat dapat memantau kondisi sampah organik (berat, tingkat kapasitas/ketinggian, status, dan waktu pembaruan terakhir) dengan tampilan visual 3D yang edukatif namun tetap ringan diakses di ponsel.

### Batasan Ruang Lingkup (*Out of Scope*)
* Modul pemantauan **sampah anorganik** dikerjakan oleh kelompok lain (sistem organik harus mudah digabung ke ekosistem database/repo yang sama).
* Perakitan perangkat keras mikrokontroler dan sensor dikerjakan oleh **tim Elektro**. Selama perangkat keras belum selesai, web berjalan penuh menggunakan **IoT Data Simulator** dengan struktur JSON identik perangkat keras.

---

## 2. Pemetaan Job Desk Resmi & Kriteria Selesai (*Acceptance Criteria*)

| Kode | Kategori & Nama Job | Deskripsi Tugas | Kriteria Selesai (*Acceptance Criteria*) |
| :--- | :--- | :--- | :--- |
| **`1.02`** | **Analisis Kebutuhan & Perencanaan Sistem** — Identifikasi kebutuhan data IoT | Mencatat format data dari kelompok hardware, ID perangkat, satuan, lokasi, dan frekuensi pengiriman. | Tersedia dokumen spesifikasi JSON, daftar ID perangkat (`Lingkungan Warga` & `Tempat Penampungan`), definisi satuan berat & ketinggian, serta kesepakatan protokol (`HTTP POST`) bersama tim Elektro. |
| **`2.03`** | **Pengembangan Database** — Pembuatan tabel monitoring organik | Menyimpan data berat dan ketinggian dari lingkungan warga serta tempat penampungan di MySQL. | Tabel `organic_devices` dan `organic_monitoring_logs` terbentuk di MySQL (siap Laravel Migration), dapat menyimpan log sensor secara akurat, dan memisahkan data berdasarkan perangkat serta kategori lokasi. |
| **`4.02`** | **Pengembangan Dashboard Monitoring** — Tampilan monitoring organik | Menampilkan berat dan ketinggian dari titik lingkungan warga dan tempat penampungan serta waktu pembaruan. | Halaman monitoring organik (`/dashboard`) menampilkan berat (`kg`), ketinggian (`cm` dan `%` kapasitas), status bahasa masyarakat, dan waktu pembaruan terakhir dengan pemisahan/filter sumber yang jelas, responsif di HP & desktop. |

---

## 3. Pengguna & Kebutuhan Informasi

### A. Masyarakat Umum (Pengguna Utama — Tanpa Login)
* Dapat langsung mengakses `/` dan `/dashboard` secara **publik tanpa perlu login** (tampilan baca/*read-only* agar warga tidak kesulitan membuka informasi).
* Ingin melihat secara cepat: **berapa berat sampah saat ini (`kg`)**, **seberapa penuh wadah/bilik (`%` kapasitas)**, dan **kapan data terakhir diperbarui**.
* Membutuhkan bahasa status yang ramah awam, bukan istilah teknis mikrokontroler:
  * **`Tersedia`** (kapasitas `< 65%`)
  * **`Hampir Penuh`** (kapasitas `65% – 89%`)
  * **`Penuh`** (kapasitas `≥ 90%`)
  * **`Kosong / Persiapan`** (bilik sedang dibuka / belum diisi, misal Bilik #6)

### B. Admin & Petugas Lapangan (Akses Terbatas via `/login`)
* **Login khusus untuk Admin dan Petugas** (bukan untuk masyarakat umum) agar halaman publik tetap bersih dari tombol ubah data.
* **Kebutuhan Petugas:** Menginput data berat (`kg`) dan ketinggian (`cm`) **secara manual** lewat form apabila perangkat IoT di suatu titik belum terpasang, sedang *offline*/perbaikan, atau saat mencatat pengosongan wadah warga & panen kompos.
* **Kebutuhan Admin:** Selain fitur Petugas, Admin dapat memantau riwayat asal data (`IoT Otomatis` vs `Input Manual`) serta mengelola akun/hak akses petugas (terintegrasi dengan modul user kelompok Admin KKN).

### C. Tim Elektro (Hardware)
* Membutuhkan **Mode Simulasi** sebelum alat jadi untuk demonstrasi dan uji tampilan.
* Membutuhkan endpoint API yang jelas dan mudah diuji (Postman / `HTTPClient` ESP32) serta skema MySQL yang tidak perlu dibongkar apabila tim Elektro menambahkan sensor kompos tambahan di kemudian hari.

---

## 4. Arsitektur Halaman Web

### 1. Halaman Utama (`/`) — *3D Scroll Showcase (1 Bilik)*
* **Tujuan:** Mengenalkan cara kerja bak komposter organik dan letak perangkat IoT secara visual melalui animasi *scroll*.
* **Gaya Visual:** *Blueprint Editorial* (Referensi #4: latar putih ber-grid tipis, *crosshair* `+`, panel *corner-bracket*, `SCROLL TO ZOOM IN`) dipadukan palet hijau organik (Referensi #2: `#3F6B3A`, `#58B95A`, `#A8C97A`, `#F8FAF7`, `#E6F0F8`).
* **Model 3D (Three.js Gaya SketchUp / Arsitektural):**
  * 1 bilik komposter berproporsi nyata (`120 × 105 × 95 cm`): **dinding depan 1 bidang monolitik utuh berlubang 20 ventilasi** (`ExtrudeGeometry` + `Shape.holes`), alas beton monolitik + lubang panen bawah, bibir atas tanpa sambungan, garis tepi `<Edges>`, tutup besi hijau berengsel belakang + pintu inspeksi tengah + rangka tulangan bawah, alas maquette putih, dan potongan dinding Hebel belakang.
  * **Tinggi tumpukan organik di dalam 3D bergerak dinamis** mengikuti persentase `height_cm` bilik yang dipilih (`#1–#6`).
  * **5 Tahap Koreografi Scroll (`0% → 100%`):**
    1. `0%–20%` — Maquette Arsitektural + garis dimensi + hero panel (Berat, Kapasitas %, Waktu Pembaruan, pemilih Bilik `#1–#6`).
    2. `20%–45%` — Tutup besi hijau terbuka `0° → 92°` pada engsel belakang.
    3. `45%–70%` — Kamera *zoom* masuk + dinding depan bertransisi ke **Kaca Buram Arsitektural (X-Ray)**.
    4. `70%–90%` — Pin interaktif komponen IoT (Box ESP32, Sensor Ketinggian/Ultrasonik, Sensor Berat/Load Cell, + sensor kompos opsional jika ada) dengan data *live*.
    5. `90%–100%` — Sudut showcase akhir + tombol navigasi ke **Dashboard 2D (`/dashboard`)** dan **Input Petugas (`/petugas`)**.

### 2. Halaman Dashboard Monitoring Organik (`/dashboard` — Job `4.02`) — *Murni 2D Super Ringan*
* **Tujuan:** Pemantauan harian cepat untuk masyarakat di HP maupun laptop **tanpa memuat WebGL/3D sama sekali** dan **tanpa perlu login**.
* **Gaya Visual:** Kartu putih solid berkontras tinggi (≥ 4,5:1) terinspirasi palet & kerapian Referensi #1 (*Intelligent Eco System*) + **Gauge Kapasitas (`%`)** & navigasi ramah HP dari Referensi #3 (*SolarSync*).
* **Komponen Wajib:**
  * **Tab / Filter Sumber Data & Blok:** `Semua Sumber (15)` · `Tempat Penampungan (12 Bilik: Blok A #1–#6 & Blok B #7–#12)` · `Lingkungan Warga (3 Titik)`.
  * **Kartu Ringkasan (KPI):** Total Berat Terkumpul (`kg`), Rata-Rata Kapasitas (`%`), Perangkat Aktif (`Online`), dan Waktu Pembaruan Terakhir.
  * **Kartu / Grid Monitoring Per Titik:** Menampilkan nama lokasi/bilik, badge sumber (`Penampungan` / `Warga`), **Berat (`kg`)**, **Ketinggian (`cm`)** + **Gauge/Bar Kapasitas (`%`)**, status masyarakat (`Tersedia / Hampir Penuh / Penuh`), label sumber pembaruan (`Sensor IoT` / `Input Petugas`), dan stempel waktu (*"Diperbarui 5 detik lalu"*).
  * **Grafik Tren 2D:** Grafik perbandingan berat & tingkat isi per titik / riwayat harian (ringan, memakai SVG).
  * **Indikator Transparansi & Akses Petugas:** Label jelas **`MODE SIMULASI`** (otomatis menjadi **`LIVE DATA`** saat terhubung API Laravel) dan tautan halus menuju **`/login`** bagi Admin/Petugas *(tombol ubah data manual tidak ditampilkan di tampilan publik warga)*.

### 3. Halaman Monitoring Sampah Anorganik (`/anorganik`) — *Murni 2D Berat Harian & Bulanan*
* **Tujuan:** Menyajikan rekapitulasi **total berat (`kg`)** sampah anorganik di 1 lokasi utama (**Tempat Penampungan / Bank Sampah KKN**) secara publik tanpa login dan tanpa WebGL.
* **Fitur Utama:**
  * **4 Kartu KPI:** Berat Hari Ini (`kg` + selisih terhadap rata-rata), **Rata-Rata Per Hari (`kg/hari`)** pada bulan aktif, Total Bulan Aktif (`kg`), dan **Rata-Rata Per Bulan (`kg/bulan`)** lintas seluruh bulan tercatat.
  * **Grafik Interaktif 2D:** Grafik batang berat harian (dilengkapi garis putus-putus rata-rata harian) dan grafik perbandingan bulanan (dilengkapi garis putus-putus rata-rata bulanan; klik bulan untuk beralih periode).
  * **Tabel Rincian & Ekspor CSV:** Tabel catatan penimbangan harian (tanggal, berat `kg`, selisih rata-rata, petugas, catatan) + tombol unduh CSV.

### 4. Halaman Login (`/login`) & Input Manual Petugas (`/petugas`) — *Khusus Admin & Petugas*
* **Tujuan:** Menyediakan jalur aman dan sederhana bagi Admin/Petugas untuk memasukkan data sampah **Organik** maupun **Anorganik** secara manual tanpa mengganggu tampilan publik masyarakat.
* **Fitur Utama:**
  * **Halaman `/login`:** Form email & kata sandi untuk role `admin` dan `petugas` (tervalidasi oleh backend Laravel Sanctum/Session; sementara di fase prototype frontend memakai mode demo terlabel jelas dengan akun siap uji).
  * **Halaman `/petugas` (Terproteksi Login — 2 Tab Utama):**
    * **Tab Organik (`12 Bilik + 3 RT`):** Pilih lokasi/perangkat (`TMP-BILIK-01..12` terbagi **Blok A `#1–#6` & Blok B `#7–#12`** atau `WRG-TITIK-01..03`), masukkan `weight_kg` dan `height_cm` (pratinjau `% kapasitas` & status), tombol **Catat Pengosongan**, riwayat log, & inspektor JSON API.
    * **Tab Anorganik (`Berat Harian/Bulanan`):** Input cepat tanggal penimbangan, total berat (`kg`) tanpa kategori, dan catatan opsional untuk 1 lokasi utama (**Tempat Penampungan / Bank Sampah**), lengkap dengan **pratinjau dampak rata-rata harian & bulanan live**, daftar riwayat dengan tombol hapus koreksi, dan inspektor JSON API (`POST /api/inorganic/manual`).

---

## 5. Kontrak Data IoT & Spesifikasi API (`1.02` — Acuan Tim Elektro)

### Konvensi ID Perangkat (`device_code`)
* **Tempat Penampungan (12 Bilik — Blok A & Blok B):** `TMP-BILIK-01` s.d. `TMP-BILIK-06` (Blok A) dan `TMP-BILIK-07` s.d. `TMP-BILIK-12` (Blok B)
* **Lingkungan Warga:** `WRG-TITIK-01`, `WRG-TITIK-02`, dst. (menyesuaikan jumlah titik RT/RW dari tim KKN)

### Aturan Parameter & Satuan
| Field JSON | Tipe | Satuan | Wajib? | Keterangan Kesepakatan Tim Elektro |
| :--- | :--- | :--- | :---: | :--- |
| `device_code` | `string` | — | **Wajib** | ID unik perangkat (misal `TMP-BILIK-02` atau `WRG-TITIK-01`). |
| `weight_kg` | `number` | `kg` | **Wajib** | Berat sampah organik (2 angka desimal; jika sensor kirim gram, konversi di ESP32 atau sepakati `weight_g`). |
| `height_cm` | `number` | `cm` | **Wajib** | **Tinggi tumpukan sampah dari dasar wadah.** *(Catatan wajib ke Elektro: jika ultrasonik mengukur jarak kosong `d` dari tutup atas, hitung `height_cm = max_height_cm - d` agar kapasitas tidak terbalik.)* |
| `recorded_at` | `string` | ISO-8601 | Opsional | Waktu pembacaan alat; jika tidak dikirim ESP32 (tanpa RTC/NTP), server otomatis mengisi waktu penerimaan (`now()`). |
| `extra_data` | `object` | Variatif | Opsional | Menampung sensor tambahan bila Elektro memasangnya nanti (misal `temp_c`, `moisture_pct`, `gas_ppm`, `fan_on`, `pump_on`). |

### Protokol & Endpoint REST API (Laravel)
* **Protokol:** **HTTP REST API (JSON)** — dipilih agar ringan di `HTTPClient` ESP32, tanpa server broker MQTT terpisah, dan mudah diuji via Postman.
* **Frekuensi Pengiriman Disarankan:** Setiap `10 – 60 detik` (hemat daya & kuota internet lokasi penampungan).
* **Keamanan Minimum:** Header `X-API-Key: <token-perangkat>`.

#### 1. Kirim Data dari ESP32 (`POST /api/iot/organic`)
```json
{
  "device_code": "TMP-BILIK-02",
  "weight_kg": 42.5,
  "height_cm": 58.0,
  "extra_data": {
    "temp_c": 54.2,
    "moisture_pct": 52.0
  }
}
```

#### 2. Input Data Manual oleh Admin/Petugas (`POST /api/organic/manual`)
* **Akses:** Wajib terautentikasi (`Bearer Token` / Laravel Sanctum Session) dengan role `admin` atau `petugas`.
* **Payload:** `device_code`, `weight_kg`, `height_cm`, `notes` (opsional). Server otomatis menandai `input_source = 'manual'` dan `created_by = auth()->id()`.

#### 3. Ambil Data Terbaru untuk Web (`GET /api/organic/latest`)
Mengembalikan daftar seluruh perangkat (`lingkungan_warga` & `tempat_penampungan`) beserta bacaan terakhir (`weight_kg`, `height_cm`, `capacity_percent`, `status`, `input_source`, `recorded_at`, `extra_data`).

---

## 6. Rancangan Database MySQL (`2.03` — Siap Laravel Migration)

Database menggunakan **2 tabel utama organik** (prefix `organic_`) yang terhubung ke tabel `users` bawaan Laravel (milik tim web/admin) agar data tetap dibedakan berdasarkan perangkat, lokasi, serta sumber input (`iot` vs `manual`):

### Tabel 1: `organic_devices` (Master Perangkat & Lokasi)
| Kolom | Tipe MySQL | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED PK AUTO_INCREMENT` | Primary key |
| `device_code` | `VARCHAR(32) UNIQUE NOT NULL` | Contoh: `TMP-BILIK-01`, `WRG-TITIK-01` |
| `name` | `VARCHAR(100) NOT NULL` | Contoh: `Bilik Komposter #1`, `Titik Warga RT 02` |
| `source_type` | `ENUM('lingkungan_warga','tempat_penampungan')` | Pembeda utama sumber data |
| `bay_number` | `TINYINT UNSIGNED NULL` | Nomor bilik `1–12` (Blok A `1–6`, Blok B `7–12`, khusus `tempat_penampungan`) |
| `location_detail` | `VARCHAR(255) NULL` | Keterangan alamat/blok penempatan |
| `max_height_cm` | `DECIMAL(6,2) NOT NULL DEFAULT 80.00` | Tinggi maksimal efektif wadah (untuk hitung `% kapasitas`) |
| `max_weight_kg` | `DECIMAL(8,2) NOT NULL DEFAULT 100.00` | Batas kapasitas berat acuan |
| `is_active` | `BOOLEAN NOT NULL DEFAULT TRUE` | Status aktif perangkat |
| `created_at` / `updated_at` | `TIMESTAMP` | Standar Laravel |

### Tabel 2: `organic_monitoring_logs` (Riwayat Pembacaan Sensor & Input Manual)
| Kolom | Tipe MySQL | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED PK AUTO_INCREMENT` | Primary key |
| `device_id` | `BIGINT UNSIGNED FK -> organic_devices.id` | Relasi ke master perangkat (`ON DELETE CASCADE`) |
| `weight_kg` | `DECIMAL(8,2) NOT NULL` | Berat sampah organik (`kg`) |
| `height_cm` | `DECIMAL(6,2) NOT NULL` | Tinggi tumpukan sampah organik (`cm`) |
| `capacity_percent` | `DECIMAL(5,2) NOT NULL` | Persentase terisi (`0.00 – 100.00`) |
| `input_source` | `ENUM('iot','manual') NOT NULL DEFAULT 'iot'` | Membedakan kiriman sensor ESP32 otomatis vs input manual Petugas/Admin |
| `created_by` | `BIGINT UNSIGNED NULL FK -> users.id` | ID Admin/Petugas penginput (`NULL` jika otomatis dari alat IoT, `ON DELETE SET NULL`) |
| `notes` | `VARCHAR(255) NULL` | Catatan opsional petugas (mis. panen kompos / sensor offline) |
| `extra_data` | `JSON NULL` | Sensor opsional tambahan dari tim Elektro |
| `recorded_at` | `TIMESTAMP NOT NULL` | Waktu pembaruan data |
| `created_at` | `TIMESTAMP` | Waktu simpan server |

* **Indeks Wajib:** `INDEX idx_device_recorded (device_id, recorded_at DESC)` agar query data terbaru & grafik harian tetap super cepat.
* **Catatan Integrasi Role `users`:** Memanfaatkan tabel `users` Laravel (dengan kolom `role` bernilai `'admin'` atau `'petugas'`) sehingga satu sistem login dapat dipakai bersama kelompok lain di tim KKN.

---

## 7. Standar Teknis, Desain & Performa (*Non-Functional Requirements*)

1. **Arsitektur Tech Stack & Kesiapan Integrasi Laravel:**
   * **Frontend:** React 18 + Vite 6 + TypeScript + Tailwind CSS + Three.js (`@react-three/fiber`, `@react-three/drei`) + React Router v7 + Lucide Icons.
   * **Backend & DB Integrasi Tim:** Laravel + MySQL + REST API. Seluruh komponen React/Three.js dirancang modular agar bisa langsung dimuat lewat **Laravel Vite / Inertia.js** atau mengonsumsi API Laravel tanpa ubah kode 3D.
2. **Panduan Gaya Visual (*Design System*):**
   * **Palet Warna:** Latar `#F8FAF7`, permukaan lembut `#F7F9EE` / `#FFFFFF`, aksen utama hijau organik `#3F6B3A`, hijau tutup `#58B95A`, sage `#A8C97A`, langit studio 3D `#E6F0F8`. **Tanpa warna ungu/violet.**
   * **Glassmorphism Terkontrol (*Hybrid Architectural Glass*):** Hanya dipakai tipis (`bg-white/75 backdrop-blur-md`) pada navbar dan HUD yang melayang di atas kanvas 3D; seluruh kartu data di `/dashboard` tetap putih solid demi kontras ≥ 4,5:1.
   * **Tipografi:** `Playfair Display` (judul editorial), `Inter` (teks UI & masyarakat), `JetBrains Mono` (`tabular-nums` untuk angka sensor & waktu pembaruan).
3. **Performa & Aksesibilitas:**
   * Hanya **1 WebGLRenderer aktif** pada halaman `/` (dilengkapi optimasi mobile + Mode Ringan 2D); **0 WebGL** pada `/dashboard`, `/login`, dan `/petugas` (`React.lazy` code-splitting agar halaman non-3D tidak memuat bundle Three.js).
   * Target sentuh tombol minimal `44×44px` di mobile, mendukung `prefers-reduced-motion`, dan responsif di lebar `390px`, `768px`, `1024px`, `1440px`.

---

## 8. Status Progres & Tahapan Pengerjaan Berikutnya

| Tahap | Pekerjaan | Status |
| :--- | :--- | :--- |
| **Tahap 1** | Setup Vite + React + Three.js + Skill UI/UX + Model 3D SketchUp 1 Bilik Monolitik + Halaman Utama (`/`) + Floating Pill Glassmorphism Navbar | **Selesai** |
| **Tahap 2** | **Penyelarasan Data Resmi (`1.02`/`4.02`):** Simulator & Halaman Utama (`/`) diselaraskan ke **Berat (`kg`), Ketinggian (`cm`/`%`), Waktu Pembaruan, & sumber `Lingkungan Warga` vs `Tempat Penampungan`** + animasi tinggi tumpukan 3D dinamis + optimasi GPU mobile | **Selesai** |
| **Tahap 3** | **Halaman Dashboard 2D Publik (`/dashboard` — Job `4.02`):** Murni 2D tanpa WebGL (*read-only* publik), pemisah sumber Penampungan vs Warga, gauge & grafik SVG, badge asal data (`Sensor IoT` vs `Input Petugas`), & unduh CSV | **Selesai** |
| **Tahap 4** | **Login Admin/Petugas (`/login`) & Form Input Manual (`/petugas`):** Menggantikan halaman 6 Bilik 3D (`/unit`) dengan halaman login role `admin`/`petugas`, form input manual dengan pratinjau gauge live, catat pengosongan, riwayat log, & inspektor JSON API | **Selesai (Mode Demo Frontend)** |
| **Tahap 5** | **Paket Integrasi Tim (`1.02` & `2.03`):** Dokumen kesepakatan tim Elektro + Migration/Seeder/API Controller Laravel (IoT + Auth Sanctum + Manual Input) + MySQL | Berikutnya |
