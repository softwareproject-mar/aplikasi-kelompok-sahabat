/** Selaras dengan backend `TargetRealisasiFieldCatalog` fase 1 */
export const TargetRealisasiFieldCatalog = [
  "JLH_AGT_BR",
  "STR_SP",
  "STR_SW",
  "STR_SHR",
  "STR_SMD",
  "STR_SPD",
  "STR_SBJ",
  "STR_SRY",
  "STR_SKA",
] as const;

export type TargetRealisasiFieldKey = (typeof TargetRealisasiFieldCatalog)[number];

export const TargetRealisasiSetoranFieldCatalog = [
  "STR_SP",
  "STR_SW",
  "STR_SHR",
  "STR_SMD",
  "STR_SPD",
  "STR_SBJ",
  "STR_SRY",
  "STR_SKA",
] as const;

export type TargetRealisasiSetoranFieldKey =
  (typeof TargetRealisasiSetoranFieldCatalog)[number];

export const TargetRealisasiFieldTableTitles: Record<TargetRealisasiFieldKey, string> = {
  JLH_AGT_BR: "Jumlah anggota baru",
  STR_SP: "Setoran Simpanan Pokok",
  STR_SW: "Setoran Simpanan Wajib",
  STR_SHR: "Setoran Simpanan Hari Raya",
  STR_SMD: "Setoran Simpanan Masa Depan",
  STR_SPD: "Setoran Simpanan Pendidikan",
  STR_SBJ: "Setoran Simpanan Berjangka",
  STR_SRY: "Setoran Simpanan Raya",
  STR_SKA: "Setoran Simpanan Khusus Anggota",
};

/** Singkatan header kolom tabel mobile (horizontal) */
export const TargetRealisasiSetoranShortLabel: Record<
  TargetRealisasiSetoranFieldKey,
  string
> = {
  STR_SP: "SP",
  STR_SW: "SW",
  STR_SHR: "SHR",
  STR_SMD: "SMD",
  STR_SPD: "SPD",
  STR_SBJ: "SBJ",
  STR_SRY: "SRY",
  STR_SKA: "SKA",
};
