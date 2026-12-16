
class OrganikDevice {
  final String id;
  final String deviceCode;
  final String name;
  final String sourceType;

  final int? bayNumber;
  final String? bayBlock;
  final String? locationDetail;

  final double maxHeightCm;
  final double maxWeightKg;
  final double weightKg;
  final double heightCm;

  final double compostTemp;
  final double? ambientTemp;
  final double moisture;
  final double gasPpm;

  final bool fanOn;
  final bool pumpOn;
  final bool autoMode;
  final bool lidOpen;
  final bool online;

  final String inputSource;
  final String? lastRecordedBy;
  final String? notes;

  final String? batchName;
  final int batchDay;

  const OrganikDevice({
    required this.id,
    required this.deviceCode,
    required this.name,
    required this.sourceType,
    this.bayNumber,
    this.bayBlock,
    this.locationDetail,
    required this.maxHeightCm,
    required this.maxWeightKg,
    required this.weightKg,
    required this.heightCm,
    required this.compostTemp,
    required this.ambientTemp,
    required this.moisture,
    required this.gasPpm,
    this.fanOn = false,
    this.pumpOn = false,
    this.autoMode = true,
    this.lidOpen = false,
    this.online = true,
    this.inputSource = 'iot',
    this.lastRecordedBy,
    this.notes,
    this.batchName,
    this.batchDay = 0,
  });

  // Mengikuti rumus computeCapacity() pada React.
  double get capacityPercent {
    if (maxHeightCm <= 0) return 0;

    final capacity = (heightCm / maxHeightCm) * 100;
    final clamped = capacity.clamp(0.0, 100.0);

    return (clamped * 10).round() / 10;
  }

  // Mengikuti deriveCapacityStatus() pada React.
  String get capacityStatus {
    final capacity = capacityPercent;

    if (capacity <= 8 && lidOpen) return 'kosong';
    if (capacity >= 90) return 'penuh';
    if (capacity >= 65) return 'hampir_penuh';

    return 'tersedia';
  }

  String get sourceLabel {
    return sourceType == 'tempat_penampungan'
        ? 'Penampungan'
        : 'Warga';
  }

  String get statusLabel {
    switch (capacityStatus) {
      case 'hampir_penuh':
        return 'Hampir Penuh';
      case 'penuh':
        return 'Penuh';
      case 'kosong':
        return 'Kosong';
      default:
        return 'Tersedia';
    }
  }

  String get blockLabel {
    if (bayBlock == null) return 'Lingkungan Warga';
    return 'Blok $bayBlock';
  }
}

class OrganikData {
  OrganikData._();

  static final List<OrganikDevice> initialDevices = [
    // ==========================================
    // TEMPAT PENAMPUNGAN - BLOK A
    // ==========================================

    const OrganikDevice(
      id: '1',
      deviceCode: 'TMP-BILIK-01',
      name: 'Bilik Komposter #1',
      sourceType: 'tempat_penampungan',
      bayNumber: 1,
      bayBlock: 'A',
      locationDetail: 'Tempat Penampungan · Blok A · Sekat 1',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 34.2,
      heightCm: 36.8,
      compostTemp: 37.6,
      ambientTemp: 29.8,
      moisture: 55.2,
      gasPpm: 122,
      batchName: 'Batch #05 — Sayur & Sisa Dapur',
      batchDay: 4,
    ),

    const OrganikDevice(
      id: '2',
      deviceCode: 'TMP-BILIK-02',
      name: 'Bilik Komposter #2',
      sourceType: 'tempat_penampungan',
      bayNumber: 2,
      bayBlock: 'A',
      locationDetail: 'Tempat Penampungan · Blok A · Sekat 2',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 52.6,
      heightCm: 57.6,
      compostTemp: 54.8,
      ambientTemp: 30.1,
      moisture: 51.4,
      gasPpm: 165,
      fanOn: true,
      batchName: 'Batch #04 — Limbah Pasar Organik',
      batchDay: 11,
    ),

    const OrganikDevice(
      id: '3',
      deviceCode: 'TMP-BILIK-03',
      name: 'Bilik Komposter #3',
      sourceType: 'tempat_penampungan',
      bayNumber: 3,
      bayBlock: 'A',
      locationDetail: 'Tempat Penampungan · Blok A · Sekat 3',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 46.8,
      heightCm: 52.8,
      compostTemp: 48.2,
      ambientTemp: 30.0,
      moisture: 34.5,
      gasPpm: 138,
      pumpOn: true,
      batchName: 'Batch #03 — Daun Kering & Rumput',
      batchDay: 14,
    ),

    const OrganikDevice(
      id: '4',
      deviceCode: 'TMP-BILIK-04',
      name: 'Bilik Komposter #4',
      sourceType: 'tempat_penampungan',
      bayNumber: 4,
      bayBlock: 'A',
      locationDetail: 'Tempat Penampungan · Blok A · Sekat 4',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 74.4,
      heightCm: 73.6,
      compostTemp: 58.1,
      ambientTemp: 30.2,
      moisture: 64.0,
      gasPpm: 318,
      fanOn: true,
      batchName: 'Batch #02 — Limbah Basah RT 03',
      batchDay: 9,
    ),

    const OrganikDevice(
      id: '5',
      deviceCode: 'TMP-BILIK-05',
      name: 'Bilik Komposter #5',
      sourceType: 'tempat_penampungan',
      bayNumber: 5,
      bayBlock: 'A',
      locationDetail: 'Tempat Penampungan · Blok A · Sekat 5',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 38.5,
      heightCm: 35.2,
      compostTemp: 31.4,
      ambientTemp: 29.9,
      moisture: 44.8,
      gasPpm: 78,
      batchName: 'Batch #01 — Panen Perdana KKN',
      batchDay: 26,
    ),

    const OrganikDevice(
      id: '6',
      deviceCode: 'TMP-BILIK-06',
      name: 'Bilik Komposter #6',
      sourceType: 'tempat_penampungan',
      bayNumber: 6,
      bayBlock: 'A',
      locationDetail: 'Tempat Penampungan · Blok A · Sekat 6',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 2.1,
      heightCm: 4.0,
      compostTemp: 29.9,
      ambientTemp: 29.9,
      moisture: 18.0,
      gasPpm: 38,
      lidOpen: true,
      batchName: 'Kosong — Siap Batch #06',
      batchDay: 0,
    ),

    // ==========================================
    // TEMPAT PENAMPUNGAN - BLOK B
    // ==========================================

    const OrganikDevice(
      id: '7',
      deviceCode: 'TMP-BILIK-07',
      name: 'Bilik Komposter #7',
      sourceType: 'tempat_penampungan',
      bayNumber: 7,
      bayBlock: 'B',
      locationDetail: 'Tempat Penampungan · Blok B · Sekat 7',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 29.6,
      heightCm: 32.0,
      compostTemp: 36.4,
      ambientTemp: 29.8,
      moisture: 52.8,
      gasPpm: 108,
      batchName: 'Batch #07 — Sisa Dapur RT 01',
      batchDay: 5,
    ),

    const OrganikDevice(
      id: '8',
      deviceCode: 'TMP-BILIK-08',
      name: 'Bilik Komposter #8',
      sourceType: 'tempat_penampungan',
      bayNumber: 8,
      bayBlock: 'B',
      locationDetail: 'Tempat Penampungan · Blok B · Sekat 8',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 61.5,
      heightCm: 60.8,
      compostTemp: 55.2,
      ambientTemp: 30.1,
      moisture: 54.0,
      gasPpm: 188,
      fanOn: true,
      batchName: 'Batch #08 — Limbah Sayur Pasar',
      batchDay: 10,
    ),

    const OrganikDevice(
      id: '9',
      deviceCode: 'TMP-BILIK-09',
      name: 'Bilik Komposter #9',
      sourceType: 'tempat_penampungan',
      bayNumber: 9,
      bayBlock: 'B',
      locationDetail: 'Tempat Penampungan · Blok B · Sekat 9',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 41.2,
      heightCm: 43.2,
      compostTemp: 44.6,
      ambientTemp: 30.0,
      moisture: 49.5,
      gasPpm: 132,
      batchName: 'Batch #09 — Serasah & Potongan Rumput',
      batchDay: 8,
    ),

    const OrganikDevice(
      id: '10',
      deviceCode: 'TMP-BILIK-10',
      name: 'Bilik Komposter #10',
      sourceType: 'tempat_penampungan',
      bayNumber: 10,
      bayBlock: 'B',
      locationDetail: 'Tempat Penampungan · Blok B · Sekat 10',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 78.2,
      heightCm: 74.4,
      compostTemp: 59.4,
      ambientTemp: 30.2,
      moisture: 62.5,
      gasPpm: 304,
      fanOn: true,
      batchName: 'Batch #10 — Limbah Basah Gabungan',
      batchDay: 12,
    ),

    const OrganikDevice(
      id: '11',
      deviceCode: 'TMP-BILIK-11',
      name: 'Bilik Komposter #11',
      sourceType: 'tempat_penampungan',
      bayNumber: 11,
      bayBlock: 'B',
      locationDetail: 'Tempat Penampungan · Blok B · Sekat 11',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 33.6,
      heightCm: 32.0,
      compostTemp: 32.1,
      ambientTemp: 29.9,
      moisture: 46.2,
      gasPpm: 84,
      batchName: 'Batch #11 — Pematangan Kompos',
      batchDay: 24,
    ),

    const OrganikDevice(
      id: '12',
      deviceCode: 'TMP-BILIK-12',
      name: 'Bilik Komposter #12',
      sourceType: 'tempat_penampungan',
      bayNumber: 12,
      bayBlock: 'B',
      locationDetail: 'Tempat Penampungan · Blok B · Sekat 12',
      maxHeightCm: 80,
      maxWeightKg: 100,
      weightKg: 1.5,
      heightCm: 3.2,
      compostTemp: 29.8,
      ambientTemp: 29.8,
      moisture: 19.0,
      gasPpm: 36,
      lidOpen: true,
      batchName: 'Kosong — Siap Batch #12',
      batchDay: 0,
    ),

    // ==========================================
    // LINGKUNGAN WARGA
    // ==========================================

    const OrganikDevice(
      id: '13',
      deviceCode: 'WRG-TITIK-01',
      name: 'Titik Warga RT 01',
      sourceType: 'lingkungan_warga',
      locationDetail: 'Lingkungan Warga · Gang Melati RT 01',
      maxHeightCm: 65,
      maxWeightKg: 45,
      weightKg: 16.4,
      heightCm: 29.9,
      compostTemp: 31.0,
      ambientTemp: 30.0,
      moisture: 48.0,
      gasPpm: 64,
      batchName: 'Pengumpulan Harian RT 01',
      batchDay: 2,
    ),

    const OrganikDevice(
      id: '14',
      deviceCode: 'WRG-TITIK-02',
      name: 'Titik Warga RT 02',
      sourceType: 'lingkungan_warga',
      locationDetail: 'Lingkungan Warga · Dekat Pos Ronda RT 02',
      maxHeightCm: 65,
      maxWeightKg: 45,
      weightKg: 33.8,
      heightCm: 53.3,
      compostTemp: 33.2,
      ambientTemp: 30.1,
      moisture: 54.0,
      gasPpm: 92,
      inputSource: 'manual',
      lastRecordedBy: 'Petugas Lapangan 01',
      notes: 'Pengecekan rutin wadah warga RT 02 sebelum pengangkutan',
      batchName: 'Pengumpulan Harian RT 02',
      batchDay: 3,
    ),

    const OrganikDevice(
      id: '15',
      deviceCode: 'WRG-TITIK-03',
      name: 'Titik Warga RT 03',
      sourceType: 'lingkungan_warga',
      locationDetail: 'Lingkungan Warga · Area Balai Warga RT 03',
      maxHeightCm: 65,
      maxWeightKg: 45,
      weightKg: 39.2,
      heightCm: 59.8,
      compostTemp: 34.4,
      ambientTemp: 30.0,
      moisture: 57.5,
      gasPpm: 110,
      batchName: 'Pengumpulan Harian RT 03',
      batchDay: 3,
    ),
  ];

  // ==========================================
  // HELPER DATA
  // ==========================================

  static OrganikDevice? findByCode(String deviceCode) {
    try {
      return initialDevices.firstWhere(
        (device) => device.deviceCode == deviceCode,
      );
    } catch (_) {
      return null;
    }
  }

  static List<OrganikDevice> get penampungan {
    return initialDevices
        .where(
          (device) => device.sourceType == 'tempat_penampungan',
        )
        .toList();
  }

  static List<OrganikDevice> get lingkunganWarga {
    return initialDevices
        .where(
          (device) => device.sourceType == 'lingkungan_warga',
        )
        .toList();
  }

  static double get totalWeight {
    return initialDevices.fold<double>(
      0,
      (total, device) => total + device.weightKg,
    );
  }

  static double get averageCapacity {
    if (initialDevices.isEmpty) return 0;

    final total = initialDevices.fold<double>(
      0,
      (sum, device) => sum + device.capacityPercent,
    );

    return total / initialDevices.length;
  }
}
