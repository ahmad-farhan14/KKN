# Komposter Pintar - Arsitektur Navigasi Flutter

Scaffold navigasi aplikasi mobile monitoring sampah (KKN), mengikuti wireframe
Figma "KKN - Wireframe Mobile Flutter" dan UI dashboard web.

## Cara menjalankan
Folder ini hanya berisi `lib/`, `test/`, dan `pubspec.yaml`. Folder platform
(android/ios) belum ada, jadi jalankan sekali:

```bash
flutter create . --project-name komposter_pintar --org id.kkn --platforms android,ios
flutter pub get
flutter run
flutter test
```
(`flutter create .` tidak menimpa `lib/` dan `pubspec.yaml` yang sudah ada;
cek `git diff` jika ragu.)

## Struktur
```
lib/
├── main.dart, app.dart          # entry + MaterialApp.router
├── core/
│   ├── router/                  # app_router.dart (GoRouter), routes.dart (konstanta path)
│   ├── theme/                   # PLACEHOLDER -> task design system
│   └── widgets/                 # placeholder_screen.dart (+ widget reusable nanti)
├── shell/main_shell.dart        # Scaffold + NavigationBar 5 tab
└── features/<fitur>/presentation/   # auth, organik, anorganik, peta, tren, akun
```
Tiap fitur nanti ditambah `data/` (API, model) dan `domain/` saat integrasi REST API.

## Peta route
| Path | Layar | Wireframe |
|---|---|---|
| /login | LoginScreen (di luar shell, opsional) | 01 |
| /organik | OrganikScreen (tab 1) | 02 |
| /organik/:deviceCode | OrganikDetailScreen | 03 |
| /anorganik | AnorganikScreen (tab 2) | 04 |
| /peta | PetaScreen (tab 3) | 05 |
| /tren | TrenScreen (tab 4, TabBar Organik/Anorganik/RT-RW) | 06 |
| /akun | AkunScreen (tab 5) | 07 |

## Aturan navigasi
- Pindah layar pakai konstanta `R` (`context.go(R.peta)`, `context.push(R.organikDetail(code))`).
- 5 tab memakai `StatefulShellRoute.indexedStack`: state tiap tab tersimpan.
- Tap tab aktif = kembali ke layar awal tab.
- Sub-tab Tren adalah `TabBar` lokal, bukan route.

## TODO untuk task berikutnya
- [ ] Design system: tema, CapacityGauge, StatusBadge, MonitoringCard (`core/theme`, `core/widgets`)
- [ ] Isi UI tiap layar sesuai wireframe
- [ ] Integrasi REST API + state management (endpoint web: `GET /api/organic/latest`)
- [x] Peta: `flutter_map` (OSM) + `geolocator` (tombol lokasi saya) — tunggu backend menambahkan lat/lng
- [ ] Auth: tentukan login wajib/opsional, tambah `redirect` di router

## Peta Lokasi (task Ratu — integrasi peta, responsivitas, build APK)
- Paket: `flutter_map ^7` (OpenStreetMap, tanpa API key) + `latlong2` + `geolocator ^13`.
- Koordinat perangkat masih dummy di `lib/features/peta/data/device_location.dart`
  (backend belum mengembalikan lat/lng). Ganti setelah backend siap.
- Layout responsif pakai `lib/core/utils/breakpoints.dart` (compact/medium/expanded).
- Android: `minSdk = 21`, permission `INTERNET` + `ACCESS_FINE_LOCATION` /
  `ACCESS_COARSE_LOCATION` di `AndroidManifest.xml`.
- Build APK: `flutter build apk --split-per-abi` (lihat bagian "Cara menjalankan").
