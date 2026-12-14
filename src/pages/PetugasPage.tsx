import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  ClipboardEdit,
  Clock,
  Code2,
  Copy,
  Cpu,
  FileText,
  Home,
  LogOut,
  Recycle,
  RotateCcw,
  Ruler,
  Scale,
  ShieldCheck,
  Trash2,
  UserCheck
} from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '../services/authContext';
import { useTelemetry } from '../services/telemetryContext';
import {
  buildElektroSamplePayload,
  computeCapacity,
  deriveCapacityStatus
} from '../services/iotSimulator';
import {
  CAPACITY_STATUS_LABELS,
  INPUT_SOURCE_LABELS,
  SOURCE_LABELS,
  type BayBlock,
  type CapacityStatus,
  type DeviceSourceType,
  type InputSource
} from '../types/telemetry';
import { CapacityGauge } from '../components/dashboard/CapacityGauge';
import { InorganicInputSection } from '../components/inorganic/InorganicInputSection';

function formatTimeWib(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

function getStatusBadgeClasses(status: CapacityStatus): string {
  if (status === 'tersedia') return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (status === 'hampir_penuh') return 'border-amber-200 bg-amber-50 text-amber-800';
  if (status === 'penuh') return 'border-red-200 bg-red-50 text-red-800';
  return 'border-slate-200 bg-slate-100 text-slate-700';
}

function getStatusDotClass(status: CapacityStatus): string {
  if (status === 'tersedia') return 'bg-emerald-600';
  if (status === 'hampir_penuh') return 'bg-amber-600';
  if (status === 'penuh') return 'bg-red-600';
  return 'bg-slate-400';
}

export const PetugasPage: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeStream: 'organik' | 'anorganik' =
    searchParams.get('tab') === 'anorganik' ? 'anorganik' : 'organik';

  const handleSelectStream = (stream: 'organik' | 'anorganik') => {
    if (stream === 'anorganik') {
      setSearchParams({ tab: 'anorganik' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };
  const {
    devices,
    penampunganBays,
    wargaPoints,
    activityLogs,
    submitManualEntry,
    emptyDevice,
    triggerScenario,
    resetAllSimulation,
    selectBay
  } = useTelemetry();

  const [sourceTab, setSourceTab] = useState<DeviceSourceType>('tempat_penampungan');
  const [blockTab, setBlockTab] = useState<BayBlock>('A');
  const [selectedCode, setSelectedCode] = useState<string>('TMP-BILIK-02');
  const [weightInput, setWeightInput] = useState<string>(() => {
    const initial = devices.find((d) => d.device_code === 'TMP-BILIK-02') ?? devices[0];
    return String(initial?.weight_kg ?? 0);
  });
  const [heightInput, setHeightInput] = useState<string>(() => {
    const initial = devices.find((d) => d.device_code === 'TMP-BILIK-02') ?? devices[0];
    return String(initial?.height_cm ?? 0);
  });
  const [notesInput, setNotesInput] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<{ weight?: string; height?: string }>({});
  const [confirmEmpty, setConfirmEmpty] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    title: string;
    detail: string;
    bayNumber: number | null;
  } | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | InputSource>('all');
  const [showApiPanel, setShowApiPanel] = useState<boolean>(false);
  const [apiTab, setApiTab] = useState<'manual' | 'iot'>('manual');
  const [copiedApi, setCopiedApi] = useState<boolean>(false);
  const [clockText, setClockText] = useState<string>(() => formatTimeWib(new Date().toISOString()));

  useEffect(() => {
    const id = window.setInterval(() => setClockText(formatTimeWib(new Date().toISOString())), 1000);
    return () => window.clearInterval(id);
  }, []);

  const blokABays = useMemo(
    () => penampunganBays.filter((b) => b.bay_block === 'A'),
    [penampunganBays]
  );
  const blokBBays = useMemo(
    () => penampunganBays.filter((b) => b.bay_block === 'B'),
    [penampunganBays]
  );

  const visibleDevices =
    sourceTab === 'tempat_penampungan'
      ? blockTab === 'A'
        ? blokABays
        : blokBBays
      : wargaPoints;

  const selectedDevice = useMemo(
    () => devices.find((d) => d.device_code === selectedCode) ?? devices[0],
    [devices, selectedCode]
  );

  // Sync form defaults whenever the officer selects a different device
  const handleSelectDevice = (code: string) => {
    const target = devices.find((d) => d.device_code === code);
    setSelectedCode(code);
    setConfirmEmpty(false);
    setFieldErrors({});
    if (target) {
      setWeightInput(String(target.weight_kg));
      setHeightInput(String(target.height_cm));
    }
  };

  const handleSwitchSource = (nextSource: DeviceSourceType) => {
    setSourceTab(nextSource);
    const list =
      nextSource === 'tempat_penampungan'
        ? blockTab === 'A'
          ? blokABays
          : blokBBays
        : wargaPoints;
    if (list[0]) {
      handleSelectDevice(list[0].device_code);
    }
  };

  const handleSwitchBlock = (nextBlock: BayBlock) => {
    setBlockTab(nextBlock);
    const list = nextBlock === 'A' ? blokABays : blokBBays;
    if (list[0]) {
      handleSelectDevice(list[0].device_code);
    }
  };

  const parsedWeight = Number(weightInput);
  const parsedHeight = Number(heightInput);
  const previewWeight = Number.isFinite(parsedWeight)
    ? Math.max(0, Math.min(selectedDevice.max_weight_kg, parsedWeight))
    : 0;
  const previewHeight = Number.isFinite(parsedHeight)
    ? Math.max(0, Math.min(selectedDevice.max_height_cm, parsedHeight))
    : 0;
  const previewPercent = computeCapacity(previewHeight, selectedDevice.max_height_cm);
  const previewLidOpen =
    previewPercent <= 8 && selectedDevice.source_type === 'tempat_penampungan';
  const previewStatus = deriveCapacityStatus(
    previewPercent,
    previewLidOpen,
    selectedDevice.source_type
  );

  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return activityLogs;
    return activityLogs.filter((entry) => entry.input_source === logFilter);
  }, [activityLogs, logFilter]);

  const apiPayloadText = useMemo(() => {
    if (apiTab === 'manual') {
      return JSON.stringify(
        {
          device_code: selectedDevice.device_code,
          weight_kg: Number(previewWeight.toFixed(1)),
          height_cm: Number(previewHeight.toFixed(1)),
          notes: notesInput.trim() || 'Penimbangan manual oleh petugas lapangan'
        },
        null,
        2
      );
    }
    return JSON.stringify(buildElektroSamplePayload(selectedDevice), null, 2);
  }, [apiTab, selectedDevice, previewWeight, previewHeight, notesInput]);

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        state={{ from: activeStream === 'anorganik' ? '/petugas?tab=anorganik' : '/petugas' }}
        replace
      />
    );
  }

  const handleQuickAdjust = (deltaKg: number, deltaCm: number) => {
    const baseW = Number.isFinite(parsedWeight) ? parsedWeight : selectedDevice.weight_kg;
    const baseH = Number.isFinite(parsedHeight) ? parsedHeight : selectedDevice.height_cm;
    const nextW = Math.round(Math.max(0, Math.min(selectedDevice.max_weight_kg, baseW + deltaKg)) * 10) / 10;
    const nextH = Math.round(Math.max(0, Math.min(selectedDevice.max_height_cm, baseH + deltaCm)) * 10) / 10;
    setWeightInput(String(nextW));
    setHeightInput(String(nextH));
    setFieldErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { weight?: string; height?: string } = {};

    if (weightInput.trim() === '' || Number.isNaN(parsedWeight)) {
      errs.weight = 'Masukkan angka berat sampah dalam kilogram.';
    } else if (parsedWeight < 0) {
      errs.weight = 'Berat tidak boleh bernilai negatif.';
    } else if (parsedWeight > selectedDevice.max_weight_kg) {
      errs.weight = `Berat melebihi kapasitas maksimal titik ini (${selectedDevice.max_weight_kg} kg).`;
    }

    if (heightInput.trim() === '' || Number.isNaN(parsedHeight)) {
      errs.height = 'Masukkan angka ketinggian tumpukan dalam sentimeter.';
    } else if (parsedHeight < 0) {
      errs.height = 'Ketinggian tidak boleh bernilai negatif.';
    } else if (parsedHeight > selectedDevice.max_height_cm) {
      errs.height = `Ketinggian melebihi batas wadah (${selectedDevice.max_height_cm} cm).`;
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const updated = submitManualEntry({
      deviceCode: selectedDevice.device_code,
      weightKg: parsedWeight,
      heightCm: parsedHeight,
      notes: notesInput,
      recordedBy: user.name
    });

    if (updated) {
      if (updated.bay_number && updated.bay_number <= 6) {
        selectBay(updated.bay_number);
      }
      setFeedback({
        title: `Data ${updated.name} berhasil diperbarui`,
        detail: `${updated.weight_kg.toFixed(1)} kg · ${updated.height_cm.toFixed(1)} cm (${Math.round(
          updated.capacity_percent
        )}% — ${CAPACITY_STATUS_LABELS[updated.capacity_status]}) · ${formatTimeWib(
          updated.recorded_at
        )} WIB`,
        bayNumber: updated.bay_number && updated.bay_number <= 6 ? updated.bay_number : null
      });
      setNotesInput('');
      setConfirmEmpty(false);
    }
  };

  const handleConfirmEmpty = () => {
    const updated = emptyDevice(
      selectedDevice.device_code,
      user.name,
      notesInput.trim() || 'Pengosongan / panen dicatat melalui panel petugas'
    );
    if (updated) {
      if (updated.bay_number && updated.bay_number <= 6) {
        selectBay(updated.bay_number);
      }
      setWeightInput('0');
      setHeightInput('0');
      setNotesInput('');
      setConfirmEmpty(false);
      setFeedback({
        title: `${updated.name} tercatat dikosongkan`,
        detail: `Status diubah ke ${CAPACITY_STATUS_LABELS[updated.capacity_status]} (0 kg · 0 cm) oleh ${user.name}.`,
        bayNumber: updated.bay_number && updated.bay_number <= 6 ? updated.bay_number : null
      });
    }
  };

  const handleCopyApi = async () => {
    try {
      await navigator.clipboard.writeText(apiPayloadText);
      setCopiedApi(true);
      window.setTimeout(() => setCopiedApi(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const isAdmin = user.role === 'admin';

  return (
    <main className="min-h-screen bg-[#F2F6F2] pb-16 pt-24 text-ink sm:pt-28">
      <div className="mx-auto max-w-[1360px] space-y-6 px-4 sm:px-6 lg:px-10">
        {/* =============================================================== */}
        {/* 1. OFFICER IDENTITY & SESSION HEADER                            */}
        {/* =============================================================== */}
        <section
          aria-label="Informasi akun petugas"
          className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white">
                  {isAdmin ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <UserCheck className="h-3.5 w-3.5" />
                  )}
                  <span>{isAdmin ? 'ADMIN KKN' : 'PETUGAS LAPANGAN'}</span>
                </span>
                <span className="rounded-full border border-forest/20 bg-forest-mist px-2.5 py-1 font-mono text-[10px] font-medium text-forest">
                  PANEL INPUT MANUAL · 0 WEBGL
                </span>
              </div>

              <h1 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Panel Input Manual Petugas
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Masuk sebagai <strong className="font-semibold text-ink">{user.name}</strong> (
                <span className="font-mono text-xs">{user.email}</span>). Pilih jenis sampah di
                bawah untuk memperbarui Dashboard Organik atau Anorganik secara langsung.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex min-h-[42px] items-center gap-2 rounded-xl border border-blueprint bg-canvas px-3.5 py-2 font-mono text-xs tabular-nums text-ink">
                <Clock className="h-3.5 w-3.5 text-forest" />
                <span>{clockText} WIB</span>
              </div>

              <Link
                to={activeStream === 'anorganik' ? '/anorganik' : '/dashboard'}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-forest/25 bg-white px-3.5 py-2 font-mono text-xs font-medium text-forest transition-colors hover:bg-forest-mist"
              >
                <span>{activeStream === 'anorganik' ? 'Lihat Anorganik' : 'Dashboard Organik'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 font-mono text-xs font-medium text-red-800 transition-colors hover:bg-red-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {/* Primary Stream Switcher: Organik vs Anorganik */}
          <div
            role="tablist"
            aria-label="Pilih jenis sampah untuk input manual"
            className="mt-5 grid grid-cols-1 gap-2 rounded-2xl bg-[#F2F6F2] p-1.5 sm:grid-cols-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeStream === 'organik'}
              onClick={() => handleSelectStream('organik')}
              className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                activeStream === 'organik'
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-ink-muted hover:bg-white hover:text-ink'
              }`}
            >
              <Box className="h-4 w-4 shrink-0" />
              <span>Sampah Organik (12 Bilik + 3 RT · Berat &amp; Tinggi)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStream === 'anorganik'}
              onClick={() => handleSelectStream('anorganik')}
              className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                activeStream === 'anorganik'
                  ? 'bg-teal-800 text-white shadow-sm'
                  : 'text-ink-muted hover:bg-white hover:text-ink'
              }`}
            >
              <Recycle className="h-4 w-4 shrink-0" />
              <span>Sampah Anorganik (Total Berat Harian &amp; Bulanan)</span>
            </button>
          </div>
        </section>

        {activeStream === 'anorganik' ? (
          <InorganicInputSection user={user} />
        ) : (
          <>

        {/* Success confirmation banner */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold">{feedback.title}</p>
                <p className="mt-0.5 font-mono text-xs text-emerald-900">{feedback.detail}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/dashboard"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-1.5 font-mono text-[11px] font-medium text-white transition-colors hover:bg-emerald-900"
              >
                <span>Lihat di Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {feedback.bayNumber && (
                <Link
                  to="/"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-700/30 bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium text-emerald-900 transition-colors hover:bg-emerald-100"
                >
                  <span>Cek Bilik #{feedback.bayNumber} di 3D</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* 2. MAIN WORKSPACE: LEFT MANUAL FORM + RIGHT LOGS & API PANEL    */}
        {/* =============================================================== */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT COLUMN (7 cols): MANUAL INPUT FORM */}
          <section
            aria-labelledby="form-manual-heading"
            className="rounded-3xl border border-blueprint bg-white p-5 shadow-sm sm:p-7 lg:col-span-7"
          >
            <div className="flex items-center gap-2.5 border-b border-blueprint pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-mist text-forest">
                <ClipboardEdit className="h-5 w-5" />
              </div>
              <div>
                <h2 id="form-manual-heading" className="font-serif text-xl font-semibold text-ink">
                  Formulir Pencatatan Lapangan
                </h2>
                <p className="text-xs text-ink-muted">
                  Pilih titik lokasi, masukkan hasil timbangan &amp; tinggi tumpukan, lalu simpan.
                </p>
              </div>
            </div>

            {/* Step 1: Source Type Switcher */}
            <div className="mt-5">
              <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                1. PILIH SUMBER LOKASI
              </p>
              <div
                role="tablist"
                aria-label="Pilih sumber lokasi titik"
                className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F2F6F2] p-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceTab === 'tempat_penampungan'}
                  onClick={() => handleSwitchSource('tempat_penampungan')}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    sourceTab === 'tempat_penampungan'
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-ink-muted hover:bg-white hover:text-ink'
                  }`}
                >
                  <Box className="h-4 w-4 shrink-0" />
                  <span>Tempat Penampungan ({penampunganBays.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceTab === 'lingkungan_warga'}
                  onClick={() => handleSwitchSource('lingkungan_warga')}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    sourceTab === 'lingkungan_warga'
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-ink-muted hover:bg-white hover:text-ink'
                  }`}
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span>Lingkungan Warga ({wargaPoints.length})</span>
                </button>
              </div>
            </div>

            {/* Step 2: Device Picker Grid (with Blok A / Blok B tabs for 12 bays) */}
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  2. PILIH TITIK / BILIK ({SOURCE_LABELS[sourceTab].toUpperCase()}
                  {sourceTab === 'tempat_penampungan' ? ` · BLOK ${blockTab}` : ''})
                </p>

                {sourceTab === 'tempat_penampungan' && (
                  <div
                    role="tablist"
                    aria-label="Pilih blok penampungan"
                    className="inline-flex gap-1 rounded-xl bg-[#F2F6F2] p-1"
                  >
                    {(
                      [
                        { id: 'A', label: `Blok A (#1–#6)` },
                        { id: 'B', label: `Blok B (#7–#12)` }
                      ] as const
                    ).map((blk) => {
                      const active = blockTab === blk.id;
                      return (
                        <button
                          key={blk.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleSwitchBlock(blk.id)}
                          className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors ${
                            active
                              ? 'bg-forest font-semibold text-white shadow-sm'
                              : 'text-ink-muted hover:bg-white hover:text-ink'
                          }`}
                        >
                          {blk.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {visibleDevices.map((d) => {
                  const active = d.device_code === selectedDevice.device_code;
                  return (
                    <button
                      key={d.device_code}
                      type="button"
                      onClick={() => handleSelectDevice(d.device_code)}
                      className={`flex min-h-[74px] cursor-pointer flex-col justify-between rounded-2xl border p-3 text-left transition-all ${
                        active
                          ? 'border-forest bg-forest-mist/85 ring-2 ring-forest/20'
                          : 'border-blueprint bg-canvas/60 hover:border-forest/45 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[11px] font-semibold text-ink">
                          {d.bay_number ? `Bilik #${d.bay_number}` : d.name.replace('Titik Warga ', '')}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full ${getStatusDotClass(d.capacity_status)}`}
                        />
                      </div>
                      <p className="mt-1 truncate font-mono text-[10px] text-ink-muted">
                        {d.device_code}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] font-semibold tabular-nums text-forest">
                        {d.weight_kg.toFixed(1)} kg · {Math.round(d.capacity_percent)}%
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Measurement Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="rounded-2xl border border-blueprint bg-canvas/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg font-semibold text-ink">
                      {selectedDevice.name}
                    </p>
                    <p className="text-xs text-ink-muted">{selectedDevice.location_detail}</p>
                  </div>
                  <span className="rounded-lg border border-blueprint bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
                    {selectedDevice.device_code}
                  </span>
                </div>

                {/* Quick Field Buttons */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-blueprint/70 pt-3">
                  <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Pintasan:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickAdjust(5, 6)}
                    className="min-h-[34px] cursor-pointer rounded-lg border border-forest/25 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-forest transition-colors hover:bg-forest hover:text-white"
                  >
                    +5 kg / +6 cm
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdjust(10, 12)}
                    className="min-h-[34px] cursor-pointer rounded-lg border border-forest/25 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-forest transition-colors hover:bg-forest hover:text-white"
                  >
                    +10 kg / +12 cm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeightInput(String(selectedDevice.weight_kg));
                      setHeightInput(String(selectedDevice.height_cm));
                      setFieldErrors({});
                    }}
                    className="min-h-[34px] cursor-pointer rounded-lg border border-blueprint bg-white px-2.5 py-1 font-mono text-[11px] text-ink-muted transition-colors hover:text-ink"
                  >
                    Salin Nilai Saat Ini
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Weight Input */}
                <div>
                  <label
                    htmlFor="input-weight"
                    className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink"
                  >
                    <span className="flex items-center gap-1.5">
                      <Scale className="h-3.5 w-3.5 text-forest" />
                      Berat Sampah (kg)
                    </span>
                    <span className="font-mono text-[10px] font-normal text-ink-muted">
                      0 – {selectedDevice.max_weight_kg} kg
                    </span>
                  </label>
                  <input
                    id="input-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    max={selectedDevice.max_weight_kg}
                    value={weightInput}
                    onChange={(e) => {
                      setWeightInput(e.target.value);
                      if (fieldErrors.weight) setFieldErrors((p) => ({ ...p, weight: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.weight)}
                    aria-describedby={fieldErrors.weight ? 'input-weight-error' : undefined}
                    className={`min-h-[46px] w-full rounded-xl border bg-white px-3.5 font-mono text-base font-semibold tabular-nums text-ink transition-colors ${
                      fieldErrors.weight
                        ? 'border-red-400 focus:border-red-600'
                        : 'border-blueprint focus:border-forest'
                    }`}
                  />
                  {fieldErrors.weight && (
                    <p id="input-weight-error" className="mt-1.5 text-xs text-red-700">
                      {fieldErrors.weight}
                    </p>
                  )}
                </div>

                {/* Height Input */}
                <div>
                  <label
                    htmlFor="input-height"
                    className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink"
                  >
                    <span className="flex items-center gap-1.5">
                      <Ruler className="h-3.5 w-3.5 text-forest" />
                      Ketinggian Tumpukan (cm)
                    </span>
                    <span className="font-mono text-[10px] font-normal text-ink-muted">
                      0 – {selectedDevice.max_height_cm} cm
                    </span>
                  </label>
                  <input
                    id="input-height"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    max={selectedDevice.max_height_cm}
                    value={heightInput}
                    onChange={(e) => {
                      setHeightInput(e.target.value);
                      if (fieldErrors.height) setFieldErrors((p) => ({ ...p, height: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.height)}
                    aria-describedby={fieldErrors.height ? 'input-height-error' : undefined}
                    className={`min-h-[46px] w-full rounded-xl border bg-white px-3.5 font-mono text-base font-semibold tabular-nums text-ink transition-colors ${
                      fieldErrors.height
                        ? 'border-red-400 focus:border-red-600'
                        : 'border-blueprint focus:border-forest'
                    }`}
                  />
                  {fieldErrors.height && (
                    <p id="input-height-error" className="mt-1.5 text-xs text-red-700">
                      {fieldErrors.height}
                    </p>
                  )}
                </div>
              </div>

              {/* Notes Input */}
              <div>
                <label
                  htmlFor="input-notes"
                  className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink"
                >
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-forest" />
                    Catatan Lapangan (Opsional)
                  </span>
                  <span className="font-mono text-[10px] font-normal text-ink-muted">
                    {notesInput.length}/255
                  </span>
                </label>
                <input
                  id="input-notes"
                  type="text"
                  maxLength={255}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Contoh: Penimbangan pagi pasca pengumpulan warga RT 02"
                  className="min-h-[46px] w-full rounded-xl border border-blueprint bg-white px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-forest"
                />
              </div>

              {/* Live Capacity Preview before Submit */}
              <div className="rounded-2xl border border-forest/20 bg-ivory/80 p-4">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                  <div className="flex items-center gap-4">
                    <CapacityGauge
                      percent={previewPercent}
                      heightCm={previewHeight}
                      maxHeightCm={selectedDevice.max_height_cm}
                      status={previewStatus.capacity_status}
                      compact
                    />
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        PRATINJAU STATUS PUBLIK
                      </p>
                      <span
                        className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${getStatusBadgeClasses(
                          previewStatus.capacity_status
                        )}`}
                      >
                        {previewStatus.capacity_status === 'penuh' ||
                        previewStatus.capacity_status === 'hampir_penuh' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {CAPACITY_STATUS_LABELS[previewStatus.capacity_status]}
                      </span>
                      <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-ink-muted">
                        {previewStatus.status_note}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Primary Submit & Secondary Empty/Harvest Action */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="submit"
                  className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest-deep px-5 py-3 font-mono text-xs font-medium tracking-[0.14em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest active:translate-y-0"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>SIMPAN DATA MANUAL</span>
                </button>

                {!confirmEmpty ? (
                  <button
                    type="button"
                    onClick={() => setConfirmEmpty(true)}
                    className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 font-mono text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Catat Pengosongan</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                    <span className="font-mono text-[11px] font-medium text-red-900">
                      Kosongkan ke 0 kg?
                    </span>
                    <button
                      type="button"
                      onClick={handleConfirmEmpty}
                      className="min-h-[34px] cursor-pointer rounded-lg bg-red-700 px-3 py-1 font-mono text-[11px] font-semibold text-white hover:bg-red-800"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmEmpty(false)}
                      className="min-h-[34px] cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 font-mono text-[11px] text-red-900 hover:bg-red-100"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </form>
          </section>

          {/* RIGHT COLUMN (5 cols): ACTIVITY LOGS + API CONTRACT + ADMIN PANEL */}
          <div className="space-y-5 lg:col-span-5">
            {/* Activity History Feed */}
            <section
              aria-labelledby="riwayat-heading"
              className="rounded-3xl border border-blueprint bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blueprint pb-3.5">
                <div>
                  <h2 id="riwayat-heading" className="font-serif text-xl font-semibold text-ink">
                    Riwayat Input &amp; Sensor
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Log terbaru dengan pembeda sumber IoT dan petugas.
                  </p>
                </div>

                <div className="flex gap-1 rounded-xl bg-[#F2F6F2] p-1">
                  {(
                    [
                      { id: 'all', label: 'Semua' },
                      { id: 'manual', label: 'Petugas' },
                      { id: 'iot', label: 'IoT' }
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setLogFilter(f.id)}
                      className={`min-h-[32px] cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        logFilter === f.id
                          ? 'bg-forest font-semibold text-white'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                {filteredLogs.length === 0 ? (
                  <p className="rounded-2xl border border-blueprint bg-canvas p-5 text-center text-xs text-ink-muted">
                    Belum ada catatan untuk filter ini.
                  </p>
                ) : (
                  filteredLogs.map((log) => {
                    const isManual = log.input_source === 'manual';
                    return (
                      <article
                        key={log.id}
                        className="rounded-2xl border border-blueprint/80 bg-canvas/65 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                              isManual
                                ? 'bg-forest-mist text-forest'
                                : 'bg-sky-50 text-sky-800'
                            }`}
                          >
                            {isManual ? (
                              <UserCheck className="h-3 w-3" />
                            ) : (
                              <Cpu className="h-3 w-3" />
                            )}
                            {INPUT_SOURCE_LABELS[log.input_source]}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                            {formatTimeWib(log.recorded_at)} WIB
                          </span>
                        </div>

                        <div className="mt-2 flex items-baseline justify-between gap-2">
                          <h3 className="text-sm font-semibold text-ink">{log.device_name}</h3>
                          <span className="font-mono text-xs font-semibold tabular-nums text-forest">
                            {log.weight_kg.toFixed(1)} kg · {log.height_cm.toFixed(0)} cm (
                            {Math.round(log.capacity_percent)}%)
                          </span>
                        </div>

                        {log.recorded_by && (
                          <p className="mt-1 font-mono text-[11px] text-ink-muted">
                            Dicatat oleh: <span className="font-semibold text-ink">{log.recorded_by}</span>
                          </p>
                        )}
                        {log.notes && (
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                            “{log.notes}”
                          </p>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            {/* Collapsible Laravel & Elektro JSON API Inspector */}
            <section className="rounded-3xl border border-blueprint bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-forest">
                    KONTRAK API LARAVEL &amp; ELEKTRO
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Format JSON siap pakai untuk tim Backend &amp; ESP32 (Job 1.02).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowApiPanel((v) => !v)}
                  aria-expanded={showApiPanel}
                  className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-forest-deep px-3 py-1.5 font-mono text-[11px] font-medium text-white transition-colors hover:bg-forest"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>{showApiPanel ? 'Tutup' : 'Lihat JSON'}</span>
                </button>
              </div>

              {showApiPanel && (
                <div className="mt-4 rounded-2xl border border-blueprint bg-[#18221D] p-4 text-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setApiTab('manual')}
                        className={`min-h-[30px] cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold ${
                          apiTab === 'manual'
                            ? 'bg-forest text-white'
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        POST /api/organic/manual
                      </button>
                      <button
                        type="button"
                        onClick={() => setApiTab('iot')}
                        className={`min-h-[30px] cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold ${
                          apiTab === 'iot'
                            ? 'bg-forest text-white'
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        POST /api/iot/organic
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyApi}
                      className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[10px] text-white hover:bg-white/20"
                    >
                      {copiedApi ? (
                        <Check className="h-3.5 w-3.5 text-forest-leaf" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedApi ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>

                  <p className="mt-2 font-mono text-[10px] text-forest-sage">
                    {apiTab === 'manual'
                      ? 'Auth: Bearer Sanctum Token (Role: admin / petugas)'
                      : 'Auth: Header X-API-Key (Perangkat ESP32 Tim Elektro)'}
                  </p>
                  <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed text-emerald-100">
                    {apiPayloadText}
                  </pre>
                </div>
              )}
            </section>

            {/* Admin-Only Tools (RBAC visibility) */}
            {isAdmin && (
              <section className="rounded-3xl border border-forest/20 bg-ivory/95 p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-forest" />
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-forest">
                    KONTROL KHUSUS ADMIN
                  </h2>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  Terdaftar {DEMO_ACCOUNTS.length} akun demo (1 Admin, 1 Petugas). Gunakan kontrol
                  di bawah saat presentasi KKN untuk menguji notifikasi penuh atau mengembalikan
                  data simulasi.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => triggerScenario('warga_penuh', 'WRG-TITIK-02')}
                    className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 font-mono text-[11px] font-medium text-amber-900 transition-colors hover:bg-amber-100"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Uji RT 02 Penuh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      resetAllSimulation();
                      setFeedback({
                        title: 'Data simulasi dikembalikan ke kondisi awal',
                        detail: `Seluruh ${devices.length} titik (12 bilik + 3 titik warga) kembali ke nilai dasar simulasi.`,
                        bayNumber: null
                      });
                    }}
                    className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-blueprint bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:border-forest"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Simulasi</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </main>
  );
};
