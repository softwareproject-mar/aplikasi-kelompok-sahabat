export interface ExportConfig {
  moduleName: string;
  headers: string[];
}

export const EXPORT_CONFIGS = {
  anggota: {
    moduleName: "Anggota",
    headers: [
      "No Anggota",
      "Nama",
      "ID Kelompok",
      "ID LO",
      "ID AO",
      "ID KS Asal",
      "Tanggal MTS",
      "Tanggal Aktif",
      "Tanggal JA",
    ],
  },
  ketuaKS: {
    moduleName: "Ketua KS",
    headers: [
      "ID Ketua",
      "Nomor Anggota",
      "Nama",
      "Status",
      "Tanggal Status",
      "Nomor SK",
    ],
  },
  sekretarisKS: {
    moduleName: "Sekretaris KS",
    headers: [
      "ID Sekretaris",
      "Nomor Anggota",
      "Nama",
      "Status",
      "Tanggal Status",
      "Nomor SK",
    ],
  },
  kelompokSahabat: {
    moduleName: "Kelompok Sahabat",
    headers: [
      "ID Kelompok",
      "Nama Kelompok Sahabat",
      "ID Ketua",
      "ID Sekretaris",
      "ID LO",
      "ID AO",
      "Alamat",
      "Status",
      "Tanggal Status",
      "ID Pengelola",
    ],
  },
  dataAO: {
    moduleName: "Data AO",
    headers: ["ID AO", "Nomor Anggota", "Nama", "Status", "Tanggal Status"],
  },
  dataLO: {
    moduleName: "Data LO",
    headers: [
      "ID LO",
      "Nomor Anggota",
      "ID TP",
      "Nama",
      "Status",
      "Tanggal Status",
    ],
  },
  dataPengelola: {
    moduleName: "Data Pengelola",
    headers: ["ID Pengelola", "Nomor Anggota", "Nomor SK"],
  },
} as const;
