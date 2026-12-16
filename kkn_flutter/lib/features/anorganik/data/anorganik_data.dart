/// Data model for an inorganic waste weighing record.
class InorganicRecord {
  const InorganicRecord({
    required this.id,
    required this.timestampLabel,
    required this.location,
    required this.category,
    required this.officer,
    required this.weightKg,
    required this.heightCm,
    this.notes,
    this.createdAt,
  });

  final String id;
  final String timestampLabel;
  final String location;
  final String category;
  final String officer;
  final double weightKg;
  final int heightCm;
  final String? notes;
  final DateTime? createdAt;

  /// Parse JSON payload from Laravel API or Realtime Server.
  factory InorganicRecord.fromJson(Map<String, dynamic> json) {
    final rawDate = json['created_at'] != null
        ? DateTime.tryParse(json['created_at'].toString())
        : null;

    final formattedLabel = json['timestamp_label']?.toString() ??
        (rawDate != null
            ? '${rawDate.day} ${_monthName(rawDate.month)} ${rawDate.year} · ${_twoDigits(rawDate.hour)}:${_twoDigits(rawDate.minute)}'
            : 'Baru saja');

    return InorganicRecord(
      id: json['id']?.toString() ?? '',
      timestampLabel: formattedLabel,
      location: json['location']?.toString() ?? 'Penampungan Utama',
      category: json['category']?.toString() ?? 'Lainnya',
      officer: json['officer']?.toString() ?? 'Petugas',
      weightKg: (json['weight_kg'] as num?)?.toDouble() ?? 0.0,
      heightCm: (json['height_cm'] as num?)?.toInt() ?? 0,
      notes: json['notes']?.toString(),
      createdAt: rawDate,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'timestamp_label': timestampLabel,
      'location': location,
      'category': category,
      'officer': officer,
      'weight_kg': weightKg,
      'height_cm': heightCm,
      'notes': notes,
      'created_at': createdAt?.toIso8601String(),
    };
  }

  static String _monthName(int month) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ];
    return (month >= 1 && month <= 12) ? months[month - 1] : '';
  }

  static String _twoDigits(int n) => n.toString().padLeft(2, '0');
}

/// Monthly summary and daily chart data for inorganic monitoring.
class InorganicMonthData {
  const InorganicMonthData({
    required this.monthLabel,
    required this.todayWeightKg,
    required this.dailyAverageKg,
    required this.monthlyTotalKg,
    required this.monthlyAverageKg,
    required this.dailyWeights,
    required this.dailyLabels,
    required this.records,
  });

  final String monthLabel;
  final double todayWeightKg;
  final double dailyAverageKg;
  final double monthlyTotalKg;
  final double monthlyAverageKg;
  final List<double> dailyWeights;
  final List<String> dailyLabels;
  final List<InorganicRecord> records;

  /// Returns filtered records based on location, category, and optional search query.
  List<InorganicRecord> filterRecords({
    required String selectedLocation,
    required String selectedCategory,
    String searchQuery = '',
  }) {
    final query = searchQuery.trim().toLowerCase();
    return records.where((r) {
      final matchesLocation = selectedLocation == 'Semua Lokasi' ||
          selectedLocation == 'Semua' ||
          r.location.toLowerCase() == selectedLocation.toLowerCase();

      final matchesCategory = selectedCategory == 'Semua Kategori' ||
          selectedCategory == 'Semua' ||
          r.category.toLowerCase() == selectedCategory.toLowerCase();

      final matchesSearch = query.isEmpty ||
          r.location.toLowerCase().contains(query) ||
          r.category.toLowerCase().contains(query) ||
          r.officer.toLowerCase().contains(query) ||
          r.id.toLowerCase().contains(query) ||
          (r.notes != null && r.notes!.toLowerCase().contains(query));

      return matchesLocation && matchesCategory && matchesSearch;
    }).toList();
  }
}

/// Sample dataset for Monitoring Anorganik (wireframe 04).
class InorganicRepository {
  InorganicRepository._();

  static const List<String> locationOptions = [
    'Semua Lokasi',
    'Bank Sampah KKN',
    'Tempat Penampungan',
    'TPS 3R Utama',
  ];

  static const List<String> categoryOptions = [
    'Semua Kategori',
    'Plastik',
    'Kertas',
    'Logam',
    'Kaca',
  ];

  static const List<String> legacyFilterOptions = [
    'Semua',
    'Bank Sampah KKN',
    'Tempat Penampungan',
    'Plastik',
    'Kertas',
    'Logam',
    'Kaca',
  ];

  static final List<InorganicMonthData> months = [
    const InorganicMonthData(
      monthLabel: 'Okt 2026',
      todayWeightKg: 8.4,
      dailyAverageKg: 7.9,
      monthlyTotalKg: 174,
      monthlyAverageKg: 195,
      dailyWeights: [5.2, 8.0, 6.4, 9.1, 7.5, 10.2, 6.8, 8.9, 7.2, 9.5],
      dailyLabels: ['1', '4', '7', '10', '13', '16', '19', '22', '25', '28'],
      records: [
        InorganicRecord(
          id: 'okt-1',
          timestampLabel: '28 Okt 2026 · 09:15',
          location: 'Bank Sampah KKN',
          category: 'Plastik',
          officer: 'Petugas B',
          weightKg: 8.4,
          heightCm: 48,
          notes: 'Botol PET bersih & terpilah',
        ),
        InorganicRecord(
          id: 'okt-2',
          timestampLabel: '25 Okt 2026 · 14:20',
          location: 'Tempat Penampungan',
          category: 'Kertas',
          officer: 'Petugas A',
          weightKg: 7.2,
          heightCm: 41,
          notes: 'Kardus tebal sisa toko',
        ),
        InorganicRecord(
          id: 'okt-3',
          timestampLabel: '22 Okt 2026 · 10:05',
          location: 'Bank Sampah KKN',
          category: 'Logam',
          officer: 'Petugas C',
          weightKg: 8.9,
          heightCm: 52,
          notes: 'Kaleng aluminium bekas',
        ),
        InorganicRecord(
          id: 'okt-4',
          timestampLabel: '18 Okt 2026 · 11:40',
          location: 'TPS 3R Utama',
          category: 'Kaca',
          officer: 'Petugas D',
          weightKg: 5.5,
          heightCm: 35,
          notes: 'Botol kaca sirup',
        ),
      ],
    ),
    const InorganicMonthData(
      monthLabel: 'Nov 2026',
      todayWeightKg: 10.2,
      dailyAverageKg: 8.6,
      monthlyTotalKg: 188,
      monthlyAverageKg: 202,
      dailyWeights: [6.0, 9.4, 7.8, 11.0, 8.5, 9.8, 7.1, 10.4, 8.8, 10.2],
      dailyLabels: ['1', '4', '7', '10', '13', '16', '19', '22', '25', '28'],
      records: [
        InorganicRecord(
          id: 'nov-1',
          timestampLabel: '28 Nov 2026 · 08:45',
          location: 'Bank Sampah KKN',
          category: 'Plastik',
          officer: 'Petugas A',
          weightKg: 10.2,
          heightCm: 58,
          notes: 'Gelas kemasan & plastik keras',
        ),
        InorganicRecord(
          id: 'nov-2',
          timestampLabel: '25 Nov 2026 · 13:10',
          location: 'Tempat Penampungan',
          category: 'Kertas',
          officer: 'Petugas B',
          weightKg: 8.8,
          heightCm: 49,
          notes: 'Arsip majalah & koran',
        ),
        InorganicRecord(
          id: 'nov-3',
          timestampLabel: '22 Nov 2026 · 09:30',
          location: 'Bank Sampah KKN',
          category: 'Logam',
          officer: 'Petugas A',
          weightKg: 10.4,
          heightCm: 60,
          notes: 'Besi plat & kawat ringan',
        ),
        InorganicRecord(
          id: 'nov-4',
          timestampLabel: '15 Nov 2026 · 16:00',
          location: 'TPS 3R Utama',
          category: 'Kaca',
          officer: 'Petugas C',
          weightKg: 6.8,
          heightCm: 40,
        ),
      ],
    ),
    const InorganicMonthData(
      monthLabel: 'Des 2026',
      todayWeightKg: 12.5,
      dailyAverageKg: 9.8,
      monthlyTotalKg: 196,
      monthlyAverageKg: 210,
      dailyWeights: [4.2, 9.6, 7.5, 5.4, 11.8, 10.0, 7.2, 5.0, 11.2, 12.5],
      dailyLabels: ['2', '4', '6', '8', '10', '12', '14', '16', '18', '20'],
      records: [
        InorganicRecord(
          id: 'des-1',
          timestampLabel: '14 Des 2026 · 08:30',
          location: 'Bank Sampah KKN',
          category: 'Plastik',
          officer: 'Petugas A',
          weightKg: 12.5,
          heightCm: 68,
          notes: 'Cacahan HDPE & kemasan botol',
        ),
        InorganicRecord(
          id: 'des-2',
          timestampLabel: '13 Des 2026 · 15:45',
          location: 'Tempat Penampungan',
          category: 'Kertas',
          officer: 'Petugas B',
          weightKg: 11.2,
          heightCm: 62,
          notes: 'Karton dupleks & kertas HVS',
        ),
        InorganicRecord(
          id: 'des-3',
          timestampLabel: '12 Des 2026 · 09:10',
          location: 'Bank Sampah KKN',
          category: 'Logam',
          officer: 'Petugas A',
          weightKg: 10.0,
          heightCm: 55,
          notes: 'Kaleng seng terpilah',
        ),
        InorganicRecord(
          id: 'des-4',
          timestampLabel: '10 Des 2026 · 11:20',
          location: 'Tempat Penampungan',
          category: 'Plastik',
          officer: 'Petugas C',
          weightKg: 11.8,
          heightCm: 64,
          notes: 'Plastik film & kantong bersih',
        ),
        InorganicRecord(
          id: 'des-5',
          timestampLabel: '08 Des 2026 · 13:50',
          location: 'TPS 3R Utama',
          category: 'Kaca',
          officer: 'Petugas D',
          weightKg: 7.4,
          heightCm: 42,
          notes: 'Botol kecap & toples kaca',
        ),
      ],
    ),
  ];
}
