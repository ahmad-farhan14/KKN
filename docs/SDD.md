# Software Design Document (SDD)
## Sistem Monitoring IoT Sampah Organik & Komposter 12 Bilik (Proyek KKN)

| Atribut | Keterangan |
| :--- | :--- |
| **Nama Sistem** | **Komposter Pintar** — Modul Monitoring Sampah Organik |
| **Versi Dokumen** | `v1.4` (14 Desember 2026 — Penambahan Modul Monitoring Anorganik `/anorganik`, Input Manual Berat, & Tabel `inorganic_monitoring_logs`) |
| **Dokumen Acuan** | [PRD.md](./PRD.md) · [RENCANA_TEKNIS_3D.md](./RENCANA_TEKNIS_3D.md) |
| **Cakupan WBS** | `1.02` (Kontrak Data IoT) · `2.03` (Database MySQL) · `4.02` (Dashboard Monitoring & Input Petugas) |
| **Arsitektur Target** | Frontend React + Vite + Three.js (SPA / Inertia) ↔ Backend Laravel REST API + Sanctum ↔ MySQL |

---

## 1. Tujuan Dokumen

Dokumen *Software Design Document* (SDD) ini menerjemahkan kebutuhan produk pada [PRD.md](./PRD.md) menjadi rancangan teknis detail meliputi **arsitektur sistem**, **struktur modul frontend & 3D WebGL**, **skema database MySQL**, **spesifikasi REST API untuk tim Elektro**, serta **standar keamanan dan performa**. Dokumen ini menjadi acuan teknis bersama bagi tim KKN (>30 orang: Elektro, Organik, Anorganik, Admin) maupun asisten AI dalam pengembangan lanjutan.

---

## 2. Arsitektur Sistem Tingkat Tinggi (*High-Level Architecture*)

Sistem dirancang terpisah secara bersih (*decoupled*) menjadi 3 lapisan agar pengembangan frontend/3D tetap dapat berjalan menggunakan simulator sementara tim Elektro merakit perangkat keras ESP32.

```mermaid
flowchart LR
    subgraph Hardware["Perangkat IoT (Tim Elektro)"]
        E1["ESP32 Penampungan<br/>TMP-BILIK-01..12 (Blok A & B)"]
        E2["ESP32 Lingkungan Warga<br/>WRG-TITIK-01..03"]
    end

    subgraph Backend["Backend & Database (Laravel + Sanctum + MySQL)"]
        API["REST API Laravel<br/>/api/iot/organic · /api/organic/*<br/>/api/inorganic/manual · /api/inorganic/summary"]
        DB[("MySQL Database<br/>users (role: admin/petugas)<br/>organic_devices · organic_monitoring_logs<br/>inorganic_monitoring_logs")]
    end

    subgraph Frontend["Web Publik & Operasional (React + Vite + Tailwind)"]
        CTX["TelemetryProvider + InorganicProvider + AuthProvider<br/>(Simulator / API Adapter)"]
        P1["/ Beranda 3D<br/>Lazy Three.js (1 Bilik)"]
        P2["/dashboard Organik & /anorganik<br/>Publik Read-Only 2D (0 WebGL)"]
        P3["/login & /petugas<br/>Input Manual Organik & Anorganik"]
    end

    E1 -->|"HTTP POST JSON + X-API-Key"| API
    E2 -->|"HTTP POST JSON + X-API-Key"| API
    P3 -->|"HTTP POST + Bearer / Sanctum"| API
    API --> DB
    DB --> API
    API -->|"HTTP GET Polling 5-10s"| CTX
    CTX --> P1
    CTX --> P2
    CTX --> P3
```

### Prinsip Pemisahan Lapisan Data (*Single Source of Telemetry*)
Seluruh halaman UI dan komponen 3D **tidak memanggil simulator maupun API secara langsung**, melainkan membaca state terpusat dari `TelemetryProvider` (`src/services/telemetryContext.tsx`). Saat backend Laravel sudah aktif, migrasi dari Mode Simulasi ke data asli cukup mengganti sumber pembaruan di satu file tersebut tanpa mengubah komponen UI maupun 3D.

---

## 3. Desain Arsitektur Frontend & Struktur Modul

### 3.1 Struktur Direktori Aktual (`d:/VsCode/KKN`)
```text
d:/VsCode/KKN/
├── docs/
│   ├── PRD.md                             # Kebutuhan produk & kriteria selesai
│   ├── SDD.md                             # Dokumen desain teknis (file ini)
│   ├── RENCANA_TEKNIS_3D.md               # Spesifikasi koreografi kamera 3D
│   └── PROJECT_BRIEF.md                   # Ringkasan cepat proyek
├── public/
│   └── images/
│       └── komposter-isometric.jpg        # Aset banner 2D statis untuk /dashboard
└── src/
    ├── main.tsx                           # Entry point React DOM
    ├── App.tsx                            # Router & React.lazy code-splitting
    ├── index.css                          # Token warna, blueprint grid, corner brackets
    ├── types/
    │   └── telemetry.ts                   # Kontrak tipe TypeScript 1:1 dengan MySQL/API
    ├── services/
    │   ├── authContext.tsx                # Konteks autentikasi Admin/Petugas (siap Sanctum)
    │   ├── iotSimulator.ts                # Generator data 6 bilik + 3 titik warga & log awal
    │   └── telemetryContext.tsx           # React Context state global, input manual & riwayat
    ├── components/
    │   ├── layout/
    │   │   ├── Navbar.tsx                 # Floating Pill Glassmorphism + Shrink-on-Scroll Navbar
    │   │   └── BlueprintDecor.tsx         # Dekorasi SVG grid, lingkaran & crosshair (+)
    │   ├── three/
    │   │   ├── ComposterBayMesh.tsx       # Geometri 3D monolitik 1 bilik + aktuator reaktif
    │   │   ├── ScrollSceneCanvas.tsx      # Kanvas WebGL tunggal, optimasi mobile & rig kamera
    │   │   ├── IoTHotspots.tsx            # 5 pin HTML 3D interaktif
    │   │   ├── motionConfig.ts            # Keyframe 5 tahap scroll & interpolasi smoothstep
    │   │   └── textures.ts                # Generator tekstur PBR prosedural (CanvasTexture)
    │   └── dashboard/
    │       ├── CapacityGauge.tsx          # Gauge kapasitas semi-lingkaran (SVG murni)
    │       └── DashboardCharts.tsx        # Bar perbandingan & grafik tren 7 hari (SVG)
    └── pages/
        ├── HomePage.tsx                   # / — 3D Scroll 1 Bilik (lazy-loaded)
        ├── DashboardPage.tsx              # /dashboard — Monitoring Publik Read-Only 2D (0 WebGL)
        ├── LoginPage.tsx                  # /login — Login khusus Admin & Petugas (0 WebGL)
        └── PetugasPage.tsx                # /petugas — Form Input Manual & Riwayat (0 WebGL)
```

### 3.2 Strategi *Code-Splitting* & Isolasi Bundle
Pada `src/App.tsx` dan `vite.config.ts`, bundle dipisah melalui `React.lazy()` dan `manualChunks`:
* **`index`:** Router, `Navbar`, `DashboardPage`, `LoginPage`, `PetugasPage` (seluruhnya 2D), `AuthProvider`, dan `TelemetryProvider`.
* **`react-vendor`:** `react`, `react-dom`, `react-router-dom`.
* **`three-vendor`:** `three`, `@react-three/fiber`, `@react-three/drei` — **hanya diunduh ketika pengguna membuka `/`**. Pengunjung yang langsung membuka `/dashboard`, `/login`, atau `/petugas` tidak memuat library 3D sama sekali.

### 3.3 Desain Antarmuka Data TypeScript (`src/types/telemetry.ts`)
Setiap perangkat direpresentasikan oleh interface `OrganicDeviceTelemetry`:
* **Identitas & Metadata:** `id`, `device_code`, `name`, `source_type` (`'tempat_penampungan' | 'lingkungan_warga'`), `bay_number`, `location_detail`, `max_height_cm`, `max_weight_kg`.
* **Pengukuran Wajib (`1.02` / `2.03` / `4.02`):** `weight_kg`, `height_cm`, `capacity_percent`, `capacity_status` (`'tersedia' | 'hampir_penuh' | 'penuh' | 'kosong'`), `recorded_at`.
* **Perluasan Fleksibel:** `extra_data` (suhu, kelembapan, gas, kipas, pompa — bersifat opsional jika tim Elektro menambahkan sensor kompos) dan `history` (7 titik terakhir untuk grafik tren).

---

## 4. Desain Subsistem 3D WebGL (`src/components/three/`)

### 4.1 Geometri Monolitik Gaya SketchUp (`ComposterBayMesh.tsx`)
Untuk menghilangkan sambungan kotak tumpang tindih (*stacked rectangle seams*), elemen struktural utama dibentuk dari 1 kurva 2D yang diekstrusi:
* **`FrontRosterWall`:** `THREE.Shape` berukuran `1,20 × 0,68 m` dengan **20 `THREE.Path` lubang persegi** (4 baris × 5 kolom) diekstrusi `0,085 m` via `THREE.ExtrudeGeometry` + `<Edges threshold={18} />`.
* **`BasePlinth`:** `THREE.Shape` profil U-terbalik mengelilingi lubang panen bawah (`0,38 × 0,15 m`), diekstrusi `1,07 m`.
* **`TopConcreteRim`:** `THREE.Shape` persegi luar dengan 1 lubang tengah, diekstrusi `0,08 m`.
* **`LidHingePivot`:** Grup poros diletakkan tepat pada engsel belakang `(0, 0.965, -0.50)`. Rotasi negatif sumbu-X (`rotation.x = -lidRad`) mengangkat sisi depan tutup besi hijau secara presisi hingga `92°–95°`, memperlihatkan rangka tulangan besi di sisi bawah.
* **Ketinggian Kompos Dinamis:** Grup `compostPileRef` dipatok di lantai bilik (`y = 0,20`) dengan `scale.y` yang diinterpolasi halus mengikuti `capacity_percent` (`0.12 + (capacity_percent / 100) * 1.38`).
* **Transisi Kaca Buram X-Ray:** Saat `frontOpacity < 0,45`, mesh beton solid memudar dan digantikan mesh `MeshPhysicalMaterial` semi-transparan (`#c3e3f7`, `opacity: 0.2`) dengan garis tepi biru-abu arsitektural.

### 4.2 Koreografi Kamera, Responsif & Optimasi Mobile (`ScrollSceneCanvas.tsx`, `ComposterBayMesh.tsx`, & `motionConfig.ts`)
* Menggunakan **1 `WebGLRenderer`** (`fov: 30°`) dalam kontainer *sticky* `h-screen` di dalam trek scroll `440vh`.
* Posisi kamera diinterpolasi dengan `smoothstep` antar 6 *keyframe* (`0% → 100%`) lalu diredam via `THREE.MathUtils.lerp` di `useFrame` (otomatis mematikan *damping* saat `prefers-reduced-motion: reduce`).
* **Adaptasi Mobile Potret (`aspect < 0,72`):** Skala jarak kamera mundur `1,88×` dengan sedikit geseran `lookAt.y + 0,06`, label dimensi CAD disembunyikan (`isCompactViewport`), dan overlay `HomePage.tsx` berubah ke **tata letak 3 zona vertikal** (Header + strip telemetri di atas, 3D bersih di tengah, dock `#1–#6` + CTA di bawah).
* **Optimasi GPU Mobile (Tanpa Mengurangi Kualitas PC):**
  * `<ContactShadows frames={1} />` dirender 1× saja untuk semua perangkat.
  * `IntersectionObserver` menjeda `frameloop="never"` otomatis saat kanvas 3D berada di luar layar.
  * Khusus layar mobile (`< 768px`): `dpr` dibatasi `[1, 1.25]` (`[0.85, 1]` saat `<PerformanceMonitor>` mendeteksi penurunan FPS / perangkat *low-end*), `shadow-mapSize` diturunkan ke `512×512` (PC tetap `2048×2048`), kaca X-Ray beralih ke `MeshStandardMaterial`, `<Edges>` difokuskan pada siluet utama, efek *glassmorphism* memakai `backdrop-blur-sm`, serta tersedia tombol **Mode Ringan (2D)** yang mengganti WebGL dengan gambar statis `komposter-isometric.jpg`.

### 4.3 Kompatibilitas Aset `.glb` Blender
Jika di masa depan dibuat file `.glb` (kompresi Draco, `< 3 MB`) di `public/models/`, cukup pertahankan hirarki nama node (`ComposterBayRoot`, `FrontRosterWall`, `LidHingePivot`, `CompostInterior`, `AerationFanPivot`) agar seluruh animasi *scroll* dan interaksi data tetap berfungsi tanpa ubah logika kamera.

---

## 5. Desain Subsistem Dashboard 2D (`DashboardPage.tsx` — Job `4.02`)

Dirancang khusus agar **ringan di perangkat mobile warga (0 WebGL)**:
1. **Banner Atas (Gaya Style #1):** Memakai 1 gambar isometrik statis (`public/images/komposter-isometric.jpg`) + 3 kartu *light frosted glass* (`Total Berat`, `Rata-Rata Kapasitas`, `Perangkat Aktif & Waktu Pembaruan` + tombol Jeda & Unduh CSV).
2. **Pemisah Sumber Data & Blok (`sourceFilter` + `blockFilter`):** Tab tegas `Semua Sumber (15)` · `Tempat Penampungan (12)` · `Lingkungan Warga (3)`, ditambah sub-filter `Blok A (#1–#6)` & `Blok B (#7–#12)`, filter status (`Tersedia`, `Hampir Penuh`, `Penuh`, `Kosong`), dan pencarian teks.
3. **Visualisasi 2D SVG Aksesibel:**
   * `CapacityGauge.tsx`: Busur 180° dengan 13 *tick* arsitektural, menampilkan `% kapasitas` dan `height_cm / max_height_cm`.
   * `DashboardCharts.tsx`: Grafik batang perbandingan (dengan garis ambang `65%` & `90%`) dan grafik tren 7 hari 2 seri yang dibedakan dengan **garis solid (`Berat kg`) vs garis putus-putus (`Kapasitas %`)** serta ringkasan nilai yang dapat difokus lewat *keyboard*.
4. **Ekspor Laporan CSV:** Fungsi sisi klien menghasilkan file `monitoring-organik-kkn-YYYY-MM-DD.csv` untuk dokumentasi KKN.

---

## 6. Desain Database MySQL (`2.03` — Siap Laravel Migration)

Seluruh tabel menggunakan prefix **`organic_`** agar aman berdampingan dengan tabel kelompok Anorganik dan Admin dalam satu database MySQL yang sama.

### 6.1 Entity Relationship Diagram (ERD)
```mermaid
erDiagram
    users ||--o{ organic_monitoring_logs : "input manual (created_by)"
    organic_devices ||--o{ organic_monitoring_logs : "memiliki banyak log"

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        enum role "admin | petugas"
        timestamp created_at
    }

    organic_devices {
        bigint id PK
        varchar device_code UK "TMP-BILIK-01..12 / WRG-TITIK-01.."
        varchar name
        enum source_type "lingkungan_warga | tempat_penampungan"
        tinyint bay_number "nullable, 1-12 (Blok A & B)"
        varchar location_detail
        decimal max_height_cm
        decimal max_weight_kg
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    organic_monitoring_logs {
        bigint id PK
        bigint device_id FK
        decimal weight_kg
        decimal height_cm
        decimal capacity_percent
        enum input_source "iot | manual"
        bigint created_by FK "nullable, null jika dari ESP32"
        varchar notes "nullable"
        json extra_data "nullable (temp/moisture/gas opsional)"
        timestamp recorded_at
        timestamp created_at
    }
```

### 6.2 DDL SQL Acuan (MySQL 8.0+)
*(Catatan: Tabel `users` memakai tabel autentikasi standar Laravel milik tim Admin/Web dengan tambahan kolom `role ENUM('admin', 'petugas')`.)*

```sql
CREATE TABLE organic_devices (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    device_code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    source_type ENUM('lingkungan_warga', 'tempat_penampungan') NOT NULL,
    bay_number TINYINT UNSIGNED NULL,
    location_detail VARCHAR(255) NULL,
    max_height_cm DECIMAL(6,2) NOT NULL DEFAULT 80.00,
    max_weight_kg DECIMAL(8,2) NOT NULL DEFAULT 100.00,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_source_active (source_type, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE organic_monitoring_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    device_id BIGINT UNSIGNED NOT NULL,
    weight_kg DECIMAL(8,2) NOT NULL,
    height_cm DECIMAL(6,2) NOT NULL,
    capacity_percent DECIMAL(5,2) NOT NULL,
    input_source ENUM('iot', 'manual') NOT NULL DEFAULT 'iot',
    created_by BIGINT UNSIGNED NULL,
    notes VARCHAR(255) NULL,
    extra_data JSON NULL,
    recorded_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_organic_logs_device
        FOREIGN KEY (device_id) REFERENCES organic_devices(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_organic_logs_user
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL,
    INDEX idx_device_recorded (device_id, recorded_at DESC),
    INDEX idx_input_source (input_source)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel Monitoring Anorganik (Input Manual Berat Harian & Rekap Bulanan)
CREATE TABLE inorganic_monitoring_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    recorded_date DATE NOT NULL,
    weight_kg DECIMAL(8,2) NOT NULL,
    location_name VARCHAR(120) NOT NULL DEFAULT 'Tempat Penampungan / Bank Sampah KKN',
    created_by BIGINT UNSIGNED NULL,
    notes VARCHAR(255) NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inorganic_logs_user
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL,
    INDEX idx_inorganic_date (recorded_date DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 7. Desain REST API, Autentikasi & Alur Komunikasi (`1.02`)

### 7.1 Sequence Diagram Pengiriman IoT, Input Manual & Pemantauan Publik
```mermaid
sequenceDiagram
    participant ESP as ESP32 (Tim Elektro)
    participant PTG as Admin / Petugas
    participant API as Laravel REST API + Sanctum
    participant DB as MySQL (2.03)
    participant WEB as Web Publik (Tanpa Login)

    ESP->>API: POST /api/iot/organic (X-API-Key + JSON)
    API->>DB: INSERT organic_monitoring_logs (input_source='iot', created_by=NULL)
    API-->>ESP: 201 Created

    PTG->>API: POST /api/auth/login (email, password)
    API-->>PTG: 200 OK (Token Sanctum / Cookie + role)
    PTG->>API: POST /api/organic/manual (device_code, weight_kg, height_cm, notes)
    API->>API: Cek middleware auth + role(admin|petugas)
    API->>DB: INSERT organic_monitoring_logs (input_source='manual', created_by=user.id)
    API-->>PTG: 201 Created

    loop Setiap 5-10 detik (Publik tanpa login)
        WEB->>API: GET /api/organic/latest
        API->>DB: Query bacaan terakhir per device + tren 7 hari
        API-->>WEB: 200 OK { devices: [...] }
        WEB->>WEB: Update gauge, kartu, grafik & tinggi tumpukan 3D
    end
```

### 7.2 Kontrak Endpoint

#### A. `POST /api/iot/organic` *(Dipanggil oleh ESP32)*
* **Header Wajib:** `Content-Type: application/json`, `X-API-Key: <IOT_ORGANIC_API_KEY>`
* **Request Body:**
  ```json
  {
    "device_code": "TMP-BILIK-02",
    "weight_kg": 52.6,
    "height_cm": 57.6,
    "recorded_at": "2026-12-02T14:00:00Z",
    "extra_data": {
      "temp_c": 54.8,
      "moisture_pct": 51.4,
      "gas_ppm": 165
    }
  }
  ```
* **Aturan Validasi Backend:**
  * `device_code`: wajib ada dan terdaftar aktif di `organic_devices`.
  * `weight_kg`: numerik, `0 <= weight_kg <= 500`.
  * `height_cm`: numerik, `0 <= height_cm <= 250` *(tinggi tumpukan dari dasar wadah; bila ultrasonik mengirim jarak kosong `distance_cm`, konversi menjadi `max_height_cm - distance_cm`)*.
  * `recorded_at`: opsional; bila kosong diisi `now()` server.
  * `extra_data`: opsional; objek JSON valid.
  * Server otomatis mengisi `input_source = 'iot'` dan `created_by = null`.
* **Kode Status:** `201 Created` (tersimpan), `401 Unauthorized` (API key salah), `422 Unprocessable Entity` (validasi field gagal), `429 Too Many Requests` (melebihi *rate limit*).

#### B. Autentikasi Admin & Petugas (`/api/auth/*`)
* `POST /api/auth/login` — menerima `email` dan `password`, mengembalikan profil user (`id`, `name`, `role`: `'admin' | 'petugas'`) + token/session Laravel Sanctum.
* `POST /api/auth/logout` — mencabut token/session aktif.
* `GET /api/auth/me` — mengecek sesi login aktif saat halaman `/petugas` dimuat ulang.

#### C. `POST /api/organic/manual` *(Khusus Admin & Petugas Terautentikasi)*
* **Middleware Wajib:** `auth:sanctum` + `role:admin,petugas` *(masyarakat / pengguna tanpa login ditolak dengan `401`/`403`)*.
* **Request Body:**
  ```json
  {
    "device_code": "WRG-TITIK-02",
    "weight_kg": 24.5,
    "height_cm": 38.0,
    "notes": "Input manual petugas — sensor ultrasonic sedang dikalibrasi"
  }
  ```
* **Perilaku Server:** Menghitung `capacity_percent` berdasarkan `max_height_cm` di `organic_devices`, lalu menyimpan ke `organic_monitoring_logs` dengan `input_source = 'manual'` dan `created_by = auth()->id()`.

#### D. `GET /api/organic/latest` *(Publik — Dipanggil oleh Web Monitoring Tanpa Login)*
* Mengembalikan daftar seluruh perangkat aktif (`tempat_penampungan` dan `lingkungan_warga`) beserta pembacaan terbaru, `input_source` (`'iot' | 'manual'`), status kapasitas (`tersedia`, `hampir_penuh`, `penuh`, `kosong`), dan ringkasan tren 7 hari.

#### E. Endpoint Monitoring Sampah Anorganik (`/api/inorganic/*`)
* `POST /api/inorganic/manual` *(Middleware `auth:sanctum` + `role:admin,petugas`)* — menerima `recorded_date` (`YYYY-MM-DD`), `weight_kg` (`0.1 – 2000`), `location_name`, dan `notes` (opsional), menyimpan ke `inorganic_monitoring_logs` dengan `created_by = auth()->id()`.
* `GET /api/inorganic/summary` *(Publik — Read-Only)* — mengembalikan agregasi total berat per hari, **rata-rata berat harian (`SUM(weight_kg) / COUNT(DISTINCT recorded_date)`)** per bulan, total berat per bulan, **rata-rata bulanan**, dan riwayat catatan terbaru.

---

## 8. Keamanan, Performa & Strategi Verifikasi

| Aspek | Standar Implementasi |
| :--- | :--- |
| **Autentikasi & Otorisasi** | Masyarakat mengakses `/` dan `/dashboard` secara publik (*read-only*). Halaman `/petugas` dan endpoint `POST /api/organic/manual` dilindungi Laravel Sanctum + middleware role (`admin`, `petugas`). Password wajib di-hash (`bcrypt`/`argon2`). Validasi frontend tidak pernah dijadikan pengganti otorisasi backend. |
| **Keamanan IoT & Secrets** | Endpoint `POST /api/iot/organic` wajib memverifikasi header `X-API-Key` dari `.env` (tidak pernah di-*hardcode* di repo) + *rate limit* (`throttle:60,1` per IP/device). File `.env` diblokir oleh `.gitignore`. |
| **Keamanan Database** | Seluruh query memakai *Prepared Statement* / Laravel Eloquent (anti SQL Injection) dan validasi tipe ketat pada `weight_kg` serta `height_cm`. |
| **Performa Web & Mobile** | 0 WebGL pada `/dashboard`, `/login`, & `/petugas` (`React.lazy` + `manualChunks`), maksimal 1 *WebGLRenderer* pada `/`, `<ContactShadows frames={1} />`, penyesuaian `dpr`/shadow khusus mobile, dan Mode Ringan 2D di layar HP. |
| **Aksesibilitas & UI** | Kontras teks ≥ 4,5:1, status memadukan warna + ikon + teks, tombol mobile ≥ `44×44px`, mendukung `prefers-reduced-motion`, dan bebas warna ungu/violet. |
| **Verifikasi Wajib** | 1) `npm run build` (`tsc -b && vite build`, exit code 0); 2) Uji responsif Mobile (`390px`) & desktop (`1440px`); 3) Uji integrasi API `POST`/`GET` dan penolakan `401`/`403` untuk akses non-petugas sebelum uji langsung bersama ESP32 tim Elektro. |
