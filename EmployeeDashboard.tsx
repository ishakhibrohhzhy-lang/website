export interface Coords {
  latitude: number;
  longitude: number;
}

export interface User {
  id: string;
  nip: string;
  nama: string;
  email: string;
  password?: string;
  jabatan: string;
  divisi: string;
  foto: string;
  no_hp: string;
  role: "admin" | "hr" | "karyawan";
  status: "aktif" | "nonaktif";
  joinedAt?: string;
  // Payroll Master Configs (Optional, default values applied if omitted)
  gajiPokok?: number;
  tunjTransport?: number;
  tunjMakan?: number;
  tunjJabatan?: number;
  tunjKesehatan?: number;
}

export interface Penggajian {
  id: string;
  userId: string;
  nip: string;
  nama: string;
  jabatan: string;
  divisi: string;
  periodeBulan: string; // e.g. "06" or "Juni"
  periodeTahun: string; // e.g. "2026"
  totalHadir: number;
  totalAlpha: number;
  totalTerlambat: number;
  totalLemburJam: number;
  gajiPokok: number;
  tunjTransport: number;
  tunjMakan: number;
  tunjJabatan: number;
  tunjKesehatan: number;
  totalTunjangan: number;
  totalLembur: number;
  potonganAlpha: number;
  potonganTerlambat: number;
  bpjsKes: number;
  pph21: number;
  totalPotongan: number;
  gajiBersih: number;
  tanggalBayar: string; // YYYY-MM-DD
  status: "draft" | "approved" | "dibayar";
}

export interface Kehadiran {
  id: string;
  userId: string;
  nip: string;
  nama: string;
  divisi: string;
  tanggal: string; // YYYY-MM-DD
  jamMasuk: string | null; // HH:MM:SS
  jamKeluar: string | null; // HH:MM:SS
  status: "hadir" | "terlambat" | "izin" | "sakit" | "alpa";
  lokasiMasuk?: Coords | null;
  lokasiKeluar?: Coords | null;
  fotoMasuk?: string | null; // base64
  fotoKeluar?: string | null; // base64
  catatan?: string;
  verifiedByGemini?: boolean;
  selfieFeedback?: string;
}

export interface Izin {
  id: string;
  userId: string;
  user_id?: string; // snake_case as requested by user
  nip: string;
  nama: string;
  divisi: string;
  tanggalMulai: string;
  tanggal_mulai?: string; // snake_case as requested by user
  tanggalSelesai: string;
  tanggal_selesai?: string; // snake_case as requested by user
  jenisIzin: "izin" | "sakit" | "cuti";
  jenis_izin?: "izin" | "sakit" | "cuti"; // snake_case as requested by user
  alasan: string;
  statusApproval: "pending" | "approved" | "rejected";
  approvedBy?: string;
  createdAt: string;
}

export interface OfficeSettings {
  officeName: string;
  latitude: number;
  longitude: number;
  radius: number; // in meters
  shiftStart: string; // HH:MM
  shiftEnd: string; // HH:MM
  shiftTolerance: number; // in minutes
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}
