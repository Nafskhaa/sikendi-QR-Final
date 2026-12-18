import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Crown,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import type { UserRole } from '../types/qr';
import { unlockNotifAudio } from '../utils/notificationSound';
import { sendFirebasePasswordReset } from '../firebase';

interface RoleOption {
  role: UserRole;
  label: string;
  description: string;
  placeholderEmail: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    role: 'admin_qr',
    label: 'Admin QR',
    description:
      'Review regulasi, penetapan nomor & riwayat perubahan resmi, verifikasi TTD manual, rilis Control Copy, Master Data Unit, & Audit Log.',
    placeholderEmail: 'admin.qr@mayapadahospital.com',
    icon: ShieldCheck,
  },
  {
    role: 'kanit',
    label: 'Kanit',
    description:
      'Kepala Unit untuk menyusun, mengunggah, dan merevisi dokumen regulasi unit sebelum diajukan ke tahap persetujuan Kadep.',
    placeholderEmail: 'kanit.igd@mayapadahospital.com',
    icon: Users,
  },
  {
    role: 'kadep',
    label: 'Kadep',
    description:
      'Kepala Departemen untuk mereview dokumen dari Kanit, menyetujui ke Kadiv, mengembalikan revisi, atau menginput dokumen langsung ke Kadiv.',
    placeholderEmail: 'kadept.keperawatan@mayapadahospital.com',
    icon: UserCheck,
  },
  {
    role: 'kadiv',
    label: 'Kadiv',
    description:
      'Kepala Divisi untuk mereview dokumen dari Kadep, meneruskan ke Review QR, mengembalikan revisi 1 tingkat, atau input langsung ke QR.',
    placeholderEmail: 'kadiv.penunjang@mayapadahospital.com',
    icon: Building2,
  },
  {
    role: 'direktur',
    label: 'Direktur',
    description:
      'Monitoring menyeluruh seluruh dokumen aktif & dalam proses lintas unit (read-only), serta input dokumen langsung ke Review QR.',
    placeholderEmail: 'direktur@mayapadahospital.com',
    icon: Crown,
  },
];

export const LoginScreen: React.FC = () => {
  const { loginWithCredentials, loginWithGoogle } = useAppStore();
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin_qr');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.role === selectedRole) ?? ROLE_OPTIONS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isGoogleSigningIn) return;
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Mohon masukkan email karyawan dan kata sandi resmi Anda.');
      return;
    }
    void unlockNotifAudio(false);
    setIsSubmitting(true);
    try {
      const res = await loginWithCredentials(email.trim(), password);
      if (!res.ok && res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (isResettingPassword) return;
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Masukkan email akun terlebih dahulu untuk menerima tautan reset kata sandi Firebase.');
      return;
    }
    setIsResettingPassword(true);
    try {
      const res = await sendFirebasePasswordReset(email.trim());
      if (!res.ok) {
        setErrorMsg(res.error || 'Gagal mengirim tautan reset kata sandi.');
      } else {
        setInfoMsg(
          `Tautan reset kata sandi Firebase Authentication telah dikirim ke ${email.trim().toLowerCase()}. Periksa kotak masuk atau folder spam Anda.`
        );
      }
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isSubmitting || isGoogleSigningIn) return;
    setErrorMsg('');
    void unlockNotifAudio(false);
    setIsGoogleSigningIn(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok && res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F6FC] relative overflow-hidden flex items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
      {/* iOS Luminous Mesh Wallpaper */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="animate-aurora-a absolute -top-28 -left-24 h-[36rem] w-[36rem] rounded-full blur-[105px]"
          style={{ backgroundColor: 'rgba(0, 101, 164, 0.24)' }}
        />
        <div
          className="animate-aurora-b absolute top-1/4 -right-24 h-[34rem] w-[34rem] rounded-full blur-[105px]"
          style={{ backgroundColor: 'rgba(0, 166, 62, 0.18)' }}
        />
        <div
          className="animate-aurora-c absolute -bottom-32 left-1/3 h-[34rem] w-[34rem] rounded-full blur-[105px]"
          style={{ backgroundColor: 'rgba(56, 189, 248, 0.20)' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Institutional Teal-Blue Gradient Hero Showcase with Blended Mayapada Building */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 rounded-[32px] bg-[linear-gradient(155deg,#009688_0%,#006875_36%,#06506F_72%,#0B3C68_100%)] text-white p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden shadow-[0_24px_60px_rgba(11,60,104,0.24)]"
        >
          {/* Blended Modern Mayapada Hospital Building (Top-Right) */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 right-0 z-[1] w-[62%] sm:w-[56%] max-w-[330px] h-[220px] sm:h-[255px] overflow-hidden opacity-90 [mask-image:radial-gradient(ellipse_92%_88%_at_74%_26%,black_42%,rgba(0,0,0,0.6)_68%,transparent_95%)]"
          >
            <img
              src="/assets/mayapada-building.png"
              alt="Gedung Mayapada Hospital Kuningan"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>

          {/* Contrast Scrim behind hero heading so text remains crisp over building blend */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(circle_at_88%_12%,rgba(0,150,136,0.08)_0%,rgba(0,104,117,0.45)_44%,rgba(11,60,104,0.82)_82%)]"
          />

          {/* Subtle Decorative Waves */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 260"
            className="pointer-events-none select-none absolute bottom-0 right-0 z-[2] w-72 sm:w-80 h-36 opacity-35"
            fill="none"
          >
            <path
              d="M40 260 C170 210, 290 250, 420 175 C500 130, 560 140, 600 105"
              stroke="#5EEAD4"
              strokeWidth="1.5"
            />
            <path
              d="M110 260 C235 215, 340 248, 470 185 C530 155, 575 162, 600 135"
              stroke="#FFFFFF"
              strokeOpacity="0.45"
              strokeWidth="1.1"
            />
          </svg>

          <div className="relative z-10">
            {/* White Mayapada Hospital Brand Lockup */}
            <div className="inline-flex items-center gap-3">
              <img
                src="/assets/mayapada-emblem.png"
                alt="Mayapada Hospital"
                referrerPolicy="no-referrer"
                className="h-9 sm:h-10 w-auto object-contain brightness-0 invert select-none"
              />
              <div className="leading-none">
                <p className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                  mayapada
                </p>
                <p className="text-lg sm:text-xl font-extrabold tracking-tight text-white -mt-1">
                  hospital
                </p>
                <p className="text-[10px] sm:text-[11px] font-semibold italic text-teal-100 mt-0.5">
                  Experience Better Care
                </p>
              </div>
            </div>

            <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1 text-xs font-semibold text-white shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-teal-200" />
              <span>SiKENDI — Mayapada Hospital Kuningan (MHKN)</span>
            </div>

            <h1 className="mt-4 text-3xl sm:text-[36px] font-extrabold tracking-tight text-white leading-[1.15] text-balance drop-shadow-[0_2px_12px_rgba(0,30,60,0.22)]">
              SiKENDI — Sistem Kendali Dokumen Terintegrasi
            </h1>

            <p className="mt-4 text-sm sm:text-[15px] text-sky-50/90 leading-relaxed max-w-xl">
              Pusat kendali regulasi resmi Mayapada Hospital Kuningan untuk penyusunan SPO,
              Kebijakan, Pedoman, Panduan, SK, Program Kerja, dan Laporan Evaluasi terstandar,
              proses persetujuan berjenjang berbasis tanda tangan manual terverifikasi, Portal UMAN,
              serta pratinjau PDF terkendali.
            </p>

            <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-[22px] bg-white/12 backdrop-blur-md border border-white/20 p-4 shadow-2xs">
                <dt className="text-xs font-bold text-white flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-teal-200 shrink-0" />
                  <span>Proses Persetujuan Berjenjang</span>
                </dt>
                <dd className="mt-1.5 text-xs text-sky-50/85 leading-relaxed">
                  Penyusunan KANIT, Persetujuan KADEP, Persetujuan KADIV, Review QR, Siap Dicetak
                  &amp; TTD Manual, hingga Verifikasi &amp; Rilis Control Copy.
                </dd>
              </div>
              <div className="rounded-[22px] bg-white/12 backdrop-blur-md border border-white/20 p-4 shadow-2xs">
                <dt className="text-xs font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-200 shrink-0" />
                  <span>Kontrol Akses 5 Peran &amp; Audit Trail</span>
                </dt>
                <dd className="mt-1.5 text-xs text-sky-50/85 leading-relaxed">
                  Autentikasi 5 peran resmi tervalidasi (Admin QR, Kanit, Kadep, Kadiv, Direktur),
                  pasangan berkas Word &amp; PDF wajib, serta sinkronisasi database terpusat.
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/20 text-xs text-sky-100/90 flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-white">
              Mayapada Hospital Kuningan ·{' '}
              <span className="font-semibold text-teal-200">Experience Better Care</span>
            </span>
            <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/12 border border-white/25 text-white">
              SiKENDI · Document Control
            </span>
          </div>
        </motion.div>

        {/* Right Clean 5-Role Authentication Panel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 rounded-[32px] bg-white border border-slate-200/80 shadow-[0_24px_60px_rgba(11,60,104,0.10)] p-6 sm:p-9 flex flex-col justify-between"
        >
          <div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Masuk ke SiKENDI
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Masuk menggunakan email dan kata sandi akun Firebase resmi MHKN. Jabatan &amp; dashboard
                diarahkan otomatis sesuai hak akses akun Anda.
              </p>
            </div>

            {/* 5 Separate Role Tabs: Admin QR | Kanit | Kadep | Kadiv | Direktur */}
            <div
              role="tablist"
              aria-label="Pilih Peran Login"
              className="mt-6 rounded-2xl bg-slate-100/80 border border-slate-200/70 p-1.5 grid grid-cols-2 sm:grid-cols-5 gap-1"
            >
              {ROLE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedRole(item.role);
                      setErrorMsg('');
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-2.5 text-xs font-semibold transition-all whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#00A3A6] to-[#007D8C] text-white shadow-[0_6px_16px_rgba(0,150,136,0.28)]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Role Scope Info */}
            <div className="mt-4 rounded-2xl border border-[#0065A4]/15 bg-[#F0F7FC] px-4 py-3">
              <p className="text-xs font-bold text-[#0B3C68] flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                <span>Peran Terpilih: {activeRoleMeta.label}</span>
              </p>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {activeRoleMeta.description}
              </p>
            </div>

            {/* Real Credential Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Karyawan MHKN
                </label>
                <div className="mt-1.5 relative">
                  <Mail className="w-4 h-4 text-[#0065A4]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={activeRoleMeta.placeholderEmail}
                    className="w-full rounded-2xl border border-white/90 bg-white/85 pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-[#0065A4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0065A4]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    disabled={isResettingPassword}
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-[#0065A4] hover:underline disabled:opacity-60"
                  >
                    {isResettingPassword ? 'Mengirim tautan...' : 'Lupa kata sandi?'}
                  </button>
                </div>
                <div className="mt-1.5 relative">
                  <Lock className="w-4 h-4 text-[#0065A4]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi akun"
                    className="w-full rounded-2xl border border-white/90 bg-white/85 pl-10 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-[#0065A4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0065A4]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-[#0065A4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0065A4]/40 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs font-medium text-rose-700"
                >
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs font-medium text-emerald-800"
                >
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || isGoogleSigningIn}
                className="btn-shimmer w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0073C0] via-[#0092B2] to-[#00B2A9] hover:from-[#005B9A] hover:to-[#008C85] disabled:opacity-70 px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(0,130,170,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A3A6] focus-visible:ring-offset-2 transition-all whitespace-nowrap"
              >
                <span>
                  {isSubmitting ? 'Memverifikasi akun Firebase...' : 'Masuk ke SiKENDI'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200/80" />
                <span className="mx-3 shrink-0 text-[11px] font-medium text-slate-400">
                  atau sinkronisasi cloud lintas perangkat
                </span>
                <div className="flex-grow border-t border-slate-200/80" />
              </div>

              <button
                type="button"
                disabled={isSubmitting || isGoogleSigningIn}
                onClick={handleGoogleLogin}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-slate-200/90 bg-white/95 hover:bg-white hover:border-[#0065A4]/40 disabled:opacity-70 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0065A4] transition-all"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.98h3.85c2.25-2.07 3.57-5.12 3.57-8.59z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.98c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.08C3.25 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.25 14.29A7.18 7.18 0 0 1 4.87 12c0-.79.14-1.56.38-2.29V6.63H1.28A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.97-3.08z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.63l3.97 3.08c.95-2.85 3.61-4.96 6.75-4.96z"
                  />
                </svg>
                <span>
                  {isGoogleSigningIn ? 'Menghubungkan Akun Google...' : 'Masuk dengan Google (Firebase Cloud)'}
                </span>
              </button>
            </form>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-200/75 space-y-2">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Akses sistem diverifikasi langsung terhadap akun resmi yang terdaftar oleh Departemen
              Quality &amp; Risk (QR). Tidak tersedia registrasi publik atau login simulasi.
            </p>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Hubungi <span className="font-semibold text-slate-700">Admin QR MHKN</span> apabila
              membutuhkan pembuatan akun, pembaruan jabatan (KANIT / KADEP / KADIV / DIREKTUR),
              atau reset kata sandi.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
