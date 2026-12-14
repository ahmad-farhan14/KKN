import 'package:flutter/material.dart';

/// PLACEHOLDER theme. Warna, tipografi, dan komponen final dikerjakan di
/// task "Perancangan komponen UI & design system Flutter".
class AppTheme {
  AppTheme._();

  static ThemeData get light => ThemeData(
        useMaterial3: true,
        colorSchemeSeed: Colors.green,
        brightness: Brightness.light,
        appBarTheme: const AppBarTheme(centerTitle: false),
      );
}
