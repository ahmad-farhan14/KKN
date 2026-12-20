import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import '../features/anorganik/data/anorganik_data.dart';
import '../models/organic_model.dart';

class ApiService {
  static const String defaultBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://127.0.0.1:8000/api',
  );

  ApiService({http.Client? client, String? baseUrl})
      : _client = client ?? http.Client(),
        _baseUrl = (baseUrl ?? defaultBaseUrl).replaceFirst(
          RegExp(r'/+$'),
          '',
        );

  final http.Client _client;
  final String _baseUrl;

  Future<List<OrganicMonitoring>> getOrganicMonitoring() async {
    final uri = Uri.parse('$_baseUrl/organic/latest');
    late final http.Response response;

    try {
      response = await _client.get(uri).timeout(const Duration(seconds: 10));
    } on SocketException {
      throw Exception('Tidak ada koneksi internet. Periksa jaringan Anda.');
    } on TimeoutException {
      throw Exception('Koneksi timeout. Server tidak merespons.');
    }

    if (response.statusCode != 200) {
      throw Exception('Server error (${response.statusCode})');
    }

    final decoded = jsonDecode(response.body);
    if (decoded is! Map<String, dynamic> || decoded['devices'] is! List) {
      throw const FormatException(
        'Response API harus berupa objek dengan daftar devices.',
      );
    }

    return (decoded['devices'] as List).map((device) {
      if (device is! Map<String, dynamic>) {
        throw const FormatException('Setiap devices harus berupa objek JSON.');
      }
      return OrganicMonitoring.fromJson(device);
    }).toList(growable: false);
  }

  /// Mengambil daftar riwayat bank sampah anorganik dari GET /api/inorganic.
  /// Mendukung query filter opsional sesuai CONTRACT_API.md.
  Future<List<InorganicRecord>> getInorganicRecords({
    String? category,
    String? startDate,
    String? endDate,
  }) async {
    final queryParams = <String, String>{};
    if (category != null &&
        category.isNotEmpty &&
        category != 'Semua Kategori' &&
        category != 'Semua') {
      queryParams['category'] = category;
    }
    if (startDate != null && startDate.isNotEmpty) {
      queryParams['start_date'] = startDate;
    }
    if (endDate != null && endDate.isNotEmpty) {
      queryParams['end_date'] = endDate;
    }

    final uri = Uri.parse('$_baseUrl/inorganic').replace(
      queryParameters: queryParams.isEmpty ? null : queryParams,
    );

    late final http.Response response;
    try {
      response = await _client.get(uri).timeout(const Duration(seconds: 10));
    } on SocketException {
      throw Exception('Tidak ada koneksi internet. Periksa jaringan Anda.');
    } on TimeoutException {
      throw Exception('Koneksi timeout. Server tidak merespons.');
    }

    if (response.statusCode != 200) {
      throw Exception('Server error (${response.statusCode})');
    }

    final decoded = jsonDecode(response.body);
    final List<dynamic> rawList;

    if (decoded is List) {
      rawList = decoded;
    } else if (decoded is Map<String, dynamic>) {
      if (decoded['data'] is List) {
        rawList = decoded['data'] as List;
      } else if (decoded['records'] is List) {
        rawList = decoded['records'] as List;
      } else {
        throw const FormatException(
          'Response API anorganik harus berisi List pada key data atau records.',
        );
      }
    } else {
      throw const FormatException('Format response API anorganik tidak valid.');
    }

    return rawList.map((item) {
      if (item is! Map<String, dynamic>) {
        throw const FormatException(
          'Setiap item anorganik harus berupa objek JSON.',
        );
      }
      return InorganicRecord.fromJson(item);
    }).toList(growable: false);
  }

  void dispose() => _client.close();
}
