/// Konstanta path route. Pakai ini, jangan menulis string path manual.
class R {
  R._();

  static const login = '/login';
  static const organik = '/organik';
  static const anorganik = '/anorganik';
  static const peta = '/peta';
  static const tren = '/tren';
  static const akun = '/akun';

  /// Detail titik organik, mis. `/organik/TMP-BILIK-02`.
  static String organikDetail(String deviceCode) => '$organik/$deviceCode';
}
