
class R {
  R._();

  static const String login = '/login';

  static const String organik = '/organik';
  static const String anorganik = '/anorganik';
  static const String peta = '/peta';
  static const String tren = '/tren';
  static const String akun = '/akun';

  // Detail titik organik
  // Contoh: /organik/TMP-BILIK-02
  static String organikDetail(String deviceCode) {
    return '$organik/$deviceCode';
  }
}
