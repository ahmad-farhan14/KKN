#!/usr/bin/env python3
"""
analisis_tren.py - ubah file Excel "Pembagian Data Timbulan Sampah" menjadi
public/data/tren.json yang dibaca halaman "Tren" di web Komposter Pintar.

Pustaka : pandas + openpyxl   (pip install -r analytics/requirements.txt)

Pemakaian
  python analytics/analisis_tren.py "Pembagian_Data_Timbulan_Sampah.xlsx"
  python analytics/analisis_tren.py november.xlsx desember.xlsx        # banyak file
  python analytics/analisis_tren.py data.xlsx --out public/data/tren.json --tahun 2026

Cara kerja
  1. Membaca sheet "Daftar Pengisian" (gabungan semua prodi). Sheet lain diabaikan
     karena isinya hanya salinan, sehingga tidak ada hitung ganda.
  2. Bulan dibaca otomatis dari judul kolom ("... pada Bulan November").
     Kirim file Desember dan bulan Desember otomatis muncul di filter web.
  3. Tiap rumah tangga punya dua pengukuran:
       - "puncak" : tanggal dengan timbulan terbesar (berbeda tiap RW)
       - "akhir"  : hari ke-30
  4. Data diringkas per (bulan, RW, jenis pengukuran, tanggal, kelompok ukuran KK).
     Nama, alamat, email, NIM dan nama mahasiswa TIDAK ikut ke JSON.
  5. Mencetak laporan kualitas data ke layar.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

SHEET = "Daftar Pengisian"

BULAN_ID = {
    "januari": 1, "februari": 2, "maret": 3, "april": 4, "mei": 5, "juni": 6,
    "juli": 7, "agustus": 8, "september": 9, "oktober": 10, "november": 11, "desember": 12,
}
NAMA_BULAN = {v: k.capitalize() for k, v in BULAN_ID.items()}

# Kelompok ukuran rumah tangga (jumlah anggota) -> label
UKURAN = ["1", "2", "3", "4", "5", "6-7", "8-10", "11+"]
UKURAN_BATAS = [0, 1, 2, 3, 4, 5, 7, 10, 10_000]


def cari_kolom(df: pd.DataFrame, *pola: str) -> str:
    """Cari nama kolom yang cocok dengan semua pola regex (tanpa peduli huruf besar/kecil)."""
    for kolom in df.columns:
        teks = str(kolom)
        if all(re.search(p, teks, re.I) for p in pola):
            return kolom
    raise KeyError(f"Kolom dengan pola {pola} tidak ditemukan. Kolom tersedia: {list(df.columns)}")


def baca_koreksi(path: Path) -> int:
    """Jumlah nilai residu yang diubah dari negatif ke positif (dari sheet 'Catatan Koreksi').
    Mengembalikan 0 bila file tidak punya sheet itu."""
    try:
        cat = pd.read_excel(path, sheet_name="Catatan Koreksi", header=None, engine="openpyxl")
    except ValueError:
        return 0
    utama = cat[cat[0].astype(str).str.strip() == SHEET]  # hanya sheet utama, tanpa salinan per prodi
    return int(pd.to_numeric(utama[2], errors="coerce").fillna(0).sum())


def baca_file(path: Path, tahun: int | None) -> tuple[pd.DataFrame, dict]:
    """Baca satu file -> tabel panjang (satu baris per rumah tangga per pengukuran)."""
    df = pd.read_excel(path, sheet_name=SHEET, engine="openpyxl")

    c_rt = cari_kolom(df, r"^RT$")
    c_rw = cari_kolom(df, r"^RW$")
    c_ang = cari_kolom(df, r"anggota")
    c_tgl1 = cari_kolom(df, r"tanggal.*1")
    c_org1 = cari_kolom(df, r"organik", r"terbesar")
    c_res1 = cari_kolom(df, r"residu", r"terbesar")
    c_tgl2 = cari_kolom(df, r"tanggal.*2")
    c_org2 = cari_kolom(df, r"organik", r"hari\s*30|akhir")
    c_res2 = cari_kolom(df, r"residu", r"hari\s*30|akhir")

    # Bulan dari judul kolom, mis. "Tanggal pengisian 1 pada Bulan November"
    m = re.search(r"bulan\s+([a-z]+)", str(c_tgl1), re.I)
    if not m or m.group(1).lower() not in BULAN_ID:
        sys.exit(f"[{path.name}] Nama bulan tidak ditemukan di judul kolom: {c_tgl1!r}")
    bulan = BULAN_ID[m.group(1).lower()]

    if tahun is None:
        t = re.search(r"(20\d{2})", path.name)
        tahun = int(t.group(1)) if t else datetime.now().year

    dasar = pd.DataFrame(
        {
            "rw": df[c_rw].astype(str).str.strip(),
            "rt": df[c_rt].astype(str).str.strip(),
            "anggota": pd.to_numeric(df[c_ang], errors="coerce"),
        }
    )
    puncak = dasar.assign(
        jenis="puncak",
        hari=pd.to_numeric(df[c_tgl1], errors="coerce"),
        organik=pd.to_numeric(df[c_org1], errors="coerce"),
        residu=pd.to_numeric(df[c_res1], errors="coerce"),
    )
    akhir = dasar.assign(
        jenis="akhir",
        hari=pd.to_numeric(df[c_tgl2], errors="coerce"),
        organik=pd.to_numeric(df[c_org2], errors="coerce"),
        residu=pd.to_numeric(df[c_res2], errors="coerce"),
    )
    panjang = pd.concat([puncak, akhir], ignore_index=True)
    panjang["bulan"] = f"{tahun}-{bulan:02d}"
    panjang["bulan_label"] = f"{NAMA_BULAN[bulan]} {tahun}"

    # Kualitas data (dihitung sebelum pembersihan)
    kualitas = {
        "file": path.name,
        "bulan": f"{NAMA_BULAN[bulan]} {tahun}",
        "rumah_tangga": int(len(df)),
        "baris_kosong_dibuang": int(panjang[["anggota", "hari", "organik", "residu"]].isna().any(axis=1).sum()),
        "residu_negatif_puncak": int((puncak["residu"] < 0).sum()),
        "residu_negatif_akhir": int((akhir["residu"] < 0).sum()),
        "organik_negatif": int(((puncak["organik"] < 0) | (akhir["organik"] < 0)).sum()),
    }
    # Sama persis nama+alamat+RT+RW yang muncul dua kali (kemungkinan data ganda)
    kunci = [c for c in (cari_kolom(df, r"^nama$"), cari_kolom(df, r"alamat$"), c_rt, c_rw)]
    kualitas["koreksi_residu"] = baca_koreksi(path)
    kualitas["kemungkinan_ganda"] = int(df.duplicated(kunci, keep=False).sum())

    panjang = panjang.dropna(subset=["anggota", "hari", "organik", "residu"])
    panjang = panjang[panjang["anggota"] > 0]
    return panjang, kualitas


def kelompok_ukuran(anggota: pd.Series) -> pd.Series:
    return pd.cut(anggota, bins=UKURAN_BATAS, labels=UKURAN, right=True).astype(str)


def ringkas(panjang: pd.DataFrame) -> pd.DataFrame:
    """Ringkas ke (bulan, RW, jenis, hari, kelompok ukuran). Hanya angka agregat."""
    p = panjang.copy()
    p["ukuran"] = kelompok_ukuran(p["anggota"])
    g = p.groupby(["bulan", "rw", "jenis", "hari", "ukuran"], as_index=False).agg(
        rumah_tangga=("anggota", "size"),
        jiwa=("anggota", "sum"),
        organik_kg=("organik", "sum"),
        residu_kg=("residu", "sum"),
    )
    g["hari"] = g["hari"].astype(int)
    g["jiwa"] = g["jiwa"].astype(int)
    g[["organik_kg", "residu_kg"]] = g[["organik_kg", "residu_kg"]].round(4)
    return g.sort_values(["bulan", "rw", "jenis", "hari", "ukuran"]).reset_index(drop=True)


def cetak_laporan(panjang: pd.DataFrame, kualitas: list[dict]) -> None:
    print("\n=== KUALITAS DATA ===")
    for k in kualitas:
        print(f"- {k['file']} ({k['bulan']}): {k['rumah_tangga']} rumah tangga")
        print(f"    residu negatif  : {k['residu_negatif_puncak']} (puncak), {k['residu_negatif_akhir']} (hari ke-30)")
        if k["koreksi_residu"]:
            print(f"    residu dikoreksi : {k['koreksi_residu']} nilai negatif diubah jadi positif di berkas sumber")
        print(f"    kemungkinan ganda: {k['kemungkinan_ganda']} baris | dibuang karena kosong: {k['baris_kosong_dibuang']}")

    print("\n=== RINGKASAN PER RW (kg/hari, hari ke-30) ===")
    a = panjang[panjang["jenis"] == "akhir"]
    t = a.groupby(["bulan", "rw"]).agg(
        KK=("anggota", "size"), jiwa=("anggota", "sum"), organik=("organik", "sum"), residu=("residu", "sum")
    )
    t["organik_per_jiwa"] = (t["organik"] / t["jiwa"]).round(3)
    t["porsi_organik_%"] = (100 * t["organik"] / (t["organik"] + t["residu"])).round(1)
    print(t.round(2).to_string())

    print("\n=== PERUBAHAN HARI PUNCAK -> HARI KE-30 (organik per jiwa) ===")
    pj = panjang.groupby(["bulan", "rw", "jenis"]).agg(org=("organik", "sum"), jiwa=("anggota", "sum"))
    pj["per_jiwa"] = pj["org"] / pj["jiwa"]
    w = pj["per_jiwa"].unstack("jenis")
    w["turun_%"] = (100 * (1 - w["akhir"] / w["puncak"])).round(1)
    print(w.round(3).to_string())


def main() -> None:
    ap = argparse.ArgumentParser(description="Excel timbulan sampah -> public/data/tren.json")
    ap.add_argument("xlsx", nargs="+", type=Path, help="satu atau lebih file .xlsx")
    ap.add_argument("--out", type=Path, default=Path("public/data/tren.json"))
    ap.add_argument("--tahun", type=int, default=None, help="tahun data (default: dari nama file)")
    args = ap.parse_args()

    tabel, kualitas = [], []
    for f in args.xlsx:
        if not f.exists():
            sys.exit(f"File tidak ditemukan: {f}")
        t, k = baca_file(f, args.tahun)
        tabel.append(t)
        kualitas.append(k)

    panjang = pd.concat(tabel, ignore_index=True)
    baris = ringkas(panjang)
    cetak_laporan(panjang, kualitas)

    bulan = (
        panjang[["bulan", "bulan_label"]].drop_duplicates().sort_values("bulan")
        .rename(columns={"bulan": "kode", "bulan_label": "label"}).to_dict("records")
    )
    hasil = {
        "meta": {
            "dibuat": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "sumber": [f.name for f in args.xlsx],
            "satuan": "kg per hari per kelompok",
            "rumah_tangga": int(panjang.groupby("bulan").apply(lambda d: len(d) // 2).sum()),
        },
        "bulan": bulan,
        "ukuran": UKURAN,
        "kualitas": kualitas,
        "baris": [
            {
                "bulan": r.bulan, "rw": r.rw, "jenis": r.jenis, "hari": int(r.hari), "ukuran": r.ukuran,
                "rumahTangga": int(r.rumah_tangga), "jiwa": int(r.jiwa),
                "organikKg": float(r.organik_kg), "residuKg": float(r.residu_kg),
            }
            for r in baris.itertuples()
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(hasil, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"\nTersimpan: {args.out}  ({args.out.stat().st_size/1024:.1f} KB, {len(hasil['baris'])} baris agregat)")


if __name__ == "__main__":
    main()
