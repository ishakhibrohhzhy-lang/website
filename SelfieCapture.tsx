import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  getDoc,
  updateDoc, 
  addDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit 
} from "firebase/firestore";
import { User, Kehadiran, Izin, OfficeSettings } from "../types";

const firebaseConfig = {
  apiKey: "AIzaSyB5bs0w_uoWVO0xYM2_cgyWCc5ik_T3Zm4",
  authDomain: "emerald-canto-8tsmh.firebaseapp.com",
  projectId: "emerald-canto-8tsmh",
  storageBucket: "emerald-canto-8tsmh.firebasestorage.app",
  messagingSenderId: "391629729088",
  appId: "1:391629729088:web:fbf832b33faa11d6149ea5"
};

const app = initializeApp(firebaseConfig);

// Initialize Firestore with the specific custom database ID provided in config
export const db = getFirestore(app, "ai-studio-92db3ef2-5e3a-4fc9-a4f6-755617e5913f");

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Haversine Formula to calculate distance between two coordinates in meters
export function getDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

// Default settings
export const DEFAULT_OFFICE: OfficeSettings = {
  officeName: "Menara Thamrin Jakarta",
  latitude: -6.1822, // Near Monas, Central Jakarta
  longitude: 106.8229,
  radius: 150, // 150 meters
  shiftStart: "08:00",
  shiftEnd: "17:00",
  shiftTolerance: 15 // 15 minutes tolerance
};

// Auto Seeding Function
export async function seedDatabaseIfEmpty() {
  try {
    const usersRef = collection(db, "users");
    const snapshot = await getDocs(usersRef);

    if (snapshot.empty) {
      console.log("Database is empty. Seeding initial Indonesian employee data...");

      // 1. Seed Office Settings
      const settingsRef = doc(db, "settings", "office_config");
      await setDoc(settingsRef, DEFAULT_OFFICE);

      // 2. Seed Default Users
      const initialUsers: User[] = [
        {
          id: "user_admin",
          nip: "NIP-2026-001",
          nama: "Budi Santoso",
          email: "admin@absensi.com",
          password: "admin123", // For simple simulated login checking
          jabatan: "HR Director",
          divisi: "Human Resources",
          foto: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150",
          no_hp: "081122334455",
          role: "admin",
          status: "aktif",
          joinedAt: "2024-01-15"
        },
        {
          id: "user_hr",
          nip: "NIP-2026-002",
          nama: "Siti Aminah",
          email: "hr@absensi.com",
          password: "hr123",
          jabatan: "HR Operations Specialist",
          divisi: "Human Resources",
          foto: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150",
          no_hp: "081234567890",
          role: "hr",
          status: "aktif",
          joinedAt: "2024-06-10"
        },
        {
          id: "user_karyawan1",
          nip: "NIP-2026-003",
          nama: "Adit Pratama",
          email: "karyawan@absensi.com",
          password: "karyawan123",
          jabatan: "Senior Frontend Engineer",
          divisi: "Information Technology",
          foto: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150",
          no_hp: "085678901234",
          role: "karyawan",
          status: "aktif",
          joinedAt: "2025-02-01"
        },
        {
          id: "user_karyawan2",
          nip: "NIP-2026-004",
          nama: "Riska Amalia",
          email: "karyawan2@absensi.com",
          password: "karyawan123",
          jabatan: "UI/UX Designer",
          divisi: "Product Design",
          foto: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150",
          no_hp: "081987654321",
          role: "karyawan",
          status: "aktif",
          joinedAt: "2025-05-15"
        },
        {
          id: "user_karyawan3",
          nip: "NIP-2026-005",
          nama: "Farhan Wijaya",
          email: "karyawan3@absensi.com",
          password: "karyawan123",
          jabatan: "Backend Engineer",
          divisi: "Information Technology",
          foto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
          no_hp: "081233445566",
          role: "karyawan",
          status: "aktif",
          joinedAt: "2025-09-01"
        }
      ];

      for (const u of initialUsers) {
        await setDoc(doc(db, "users", u.id), u);
      }

      // 3. Seed Past Attendance Records (Generate past 7 days)
      const pastDays = 10;
      const today = new Date();
      
      const attendanceStatuses: ("hadir" | "terlambat" | "izin" | "sakit" | "alpa")[] = [
        "hadir", "hadir", "terlambat", "hadir", "hadir"
      ];

      for (let i = 1; i <= pastDays; i++) {
        const currentDate = new Date();
        currentDate.setDate(today.getDate() - i);
        
        // Skip weekends (Saturday: 6, Sunday: 0)
        const dayOfWeek = currentDate.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) continue;

        const dateStr = currentDate.toISOString().split("T")[0];

        // Seed attendance for Adit Pratama (NIP-2026-003)
        // Adit is mostly present, sometimes late
        const statusAdit = i % 8 === 0 ? "terlambat" : (i % 12 === 0 ? "sakit" : "hadir");
        const jamMasukAdit = statusAdit === "terlambat" ? "08:35:12" : "07:54:23";
        await setDoc(doc(db, "kehadiran", `adit_${dateStr}`), {
          id: `adit_${dateStr}`,
          userId: "user_karyawan1",
          nip: "NIP-2026-003",
          nama: "Adit Pratama",
          divisi: "Information Technology",
          tanggal: dateStr,
          jamMasuk: jamMasukAdit,
          jamKeluar: "17:02:45",
          status: statusAdit,
          lokasiMasuk: { latitude: -6.1823, longitude: 106.8228 },
          lokasiKeluar: { latitude: -6.1821, longitude: 106.8231 },
          fotoMasuk: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150",
          fotoKeluar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150",
          catatan: statusAdit === "terlambat" ? "Macet di tol Semanggi" : "Hadir tepat waktu",
          verifiedByGemini: true,
          selfieFeedback: "Foto wajah terverifikasi jelas."
        });

        // Seed attendance for Riska Amalia (NIP-2026-004)
        // Riska has some leaves
        const statusRiska = i === 3 ? "izin" : (i === 4 ? "izin" : "hadir");
        await setDoc(doc(db, "kehadiran", `riska_${dateStr}`), {
          id: `riska_${dateStr}`,
          userId: "user_karyawan2",
          nip: "NIP-2026-004",
          nama: "Riska Amalia",
          divisi: "Product Design",
          tanggal: dateStr,
          jamMasuk: statusRiska === "hadir" ? "07:48:10" : null,
          jamKeluar: statusRiska === "hadir" ? "17:10:05" : null,
          status: statusRiska,
          lokasiMasuk: statusRiska === "hadir" ? { latitude: -6.1822, longitude: 106.8229 } : null,
          lokasiKeluar: statusRiska === "hadir" ? { latitude: -6.1822, longitude: 106.8229 } : null,
          fotoMasuk: statusRiska === "hadir" ? "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150" : null,
          fotoKeluar: statusRiska === "hadir" ? "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150" : null,
          catatan: statusRiska === "izin" ? "Cuti keluarga disetujui" : "Presensi berhasil",
          verifiedByGemini: statusRiska === "hadir",
          selfieFeedback: statusRiska === "hadir" ? "Foto wajah terverifikasi jelas." : ""
        });

        // Seed attendance for Farhan Wijaya (NIP-2026-005)
        // Farhan has an alpa (absent)
        const statusFarhan = i === 5 ? "alpa" : "hadir";
        await setDoc(doc(db, "kehadiran", `farhan_${dateStr}`), {
          id: `farhan_${dateStr}`,
          userId: "user_karyawan3",
          nip: "NIP-2026-005",
          nama: "Farhan Wijaya",
          divisi: "Information Technology",
          tanggal: dateStr,
          jamMasuk: statusFarhan === "hadir" ? "07:58:34" : null,
          jamKeluar: statusFarhan === "hadir" ? "17:01:12" : null,
          status: statusFarhan,
          lokasiMasuk: statusFarhan === "hadir" ? { latitude: -6.1822, longitude: 106.8229 } : null,
          lokasiKeluar: statusFarhan === "hadir" ? { latitude: -6.1822, longitude: 106.8229 } : null,
          fotoMasuk: statusFarhan === "hadir" ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150" : null,
          fotoKeluar: statusFarhan === "hadir" ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150" : null,
          catatan: statusFarhan === "alpa" ? "Tidak ada keterangan" : "Hadir",
          verifiedByGemini: statusFarhan === "hadir"
        });
      }

      // 4. Seed Leave Requests (izin)
      const initialLeaves: Izin[] = [
        {
          id: "leave_1",
          userId: "user_karyawan2",
          nip: "NIP-2026-004",
          nama: "Riska Amalia",
          divisi: "Product Design",
          tanggalMulai: today.toISOString().split("T")[0],
          tanggalSelesai: today.toISOString().split("T")[0],
          jenisIzin: "izin",
          alasan: "Keperluan keluarga mendesak (pindah rumah)",
          statusApproval: "pending",
          createdAt: new Date().toISOString()
        },
        {
          id: "leave_2",
          userId: "user_karyawan3",
          nip: "NIP-2026-005",
          nama: "Farhan Wijaya",
          divisi: "Information Technology",
          tanggalMulai: new Date(today.getTime() + 86400000).toISOString().split("T")[0], // Tomorrow
          tanggalSelesai: new Date(today.getTime() + 86400000 * 3).toISOString().split("T")[0], // 3 days
          jenisIzin: "cuti",
          alasan: "Mudik tahunan ke Jogja bersama keluarga",
          statusApproval: "pending",
          createdAt: new Date().toISOString()
        },
        {
          id: "leave_3",
          userId: "user_karyawan1",
          nip: "NIP-2026-003",
          nama: "Adit Pratama",
          divisi: "Information Technology",
          tanggalMulai: "2026-06-25",
          tanggalSelesai: "2026-06-26",
          jenisIzin: "sakit",
          alasan: "Sakit demam berdarah (surat dokter dilampirkan)",
          statusApproval: "approved",
          approvedBy: "Siti Aminah",
          createdAt: "2026-06-24T10:00:00Z"
        }
      ];

      for (const l of initialLeaves) {
        await setDoc(doc(db, "izin", l.id), l);
      }

      console.log("Database seeded successfully!");
    } else {
      console.log("Database already contains records. Skipping seed routine.");
    }
  } catch (error) {
    console.error("Error checking or seeding database:", error);
    handleFirestoreError(error, OperationType.GET, "users");
  }
}
