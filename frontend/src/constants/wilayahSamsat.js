export const WILAYAH_OPTIONS = ['Kanwil Riau', 'Kantor Cabang Dumai'];

export const DEFAULT_SAMSAT_DATA = {
  'Kanwil Riau': [
    'Samsat Air Molek',
    'Samsat Bangkinang',
    'Samsat Kandis',
    'Samsat Lipat Kain',
    'Samsat Panam (Tampan)',
    'Samsat Pangkalan Kerinci',
    'Samsat Pasir Pengaraian',
    'Samsat Pekanbaru Kota',
    'Samsat Pekanbaru Selatan',
    'Samsat Perawang',
    'Samsat Rengat',
    'Samsat Rumbai (Pekanbaru Utara)',
    'Samsat Selatpanjang',
    'Samsat Siak Hulu',
    'Samsat Siak Sri Indrapura',
    'Samsat Sorek',
    'Samsat Sungai Guntung',
    'Samsat Tambusai',
    'Samsat Tapung',
    'Samsat Teluk Kuantan',
    'Samsat Tembilahan',
    'Samsat Ujung Batu',
  ],
  'Kantor Cabang Dumai': [
    'Samsat Bagan Batu',
    'Samsat Bagansiapiapi',
    'Samsat Bengkalis',
    'Samsat Dumai',
    'Samsat Duri',
    'Samsat Sungai Pakning',
    'Samsat Ujung Tanjung',
  ],
};

/**
 * Gabungkan daftar Samsat bawaan dengan data dari API lalu urutkan A-Z.
 */
export function mergeSamsatOptions(apiData) {
  const merged = {};
  for (const wilayah of WILAYAH_OPTIONS) {
    const base = DEFAULT_SAMSAT_DATA[wilayah] || [];
    const extra = Array.isArray(apiData?.[wilayah]) ? apiData[wilayah] : [];
    const seen = new Map();

    for (const item of [...base, ...extra]) {
      const clean = String(item || '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, clean);
      }
    }

    merged[wilayah] = Array.from(seen.values()).sort((a, b) =>
      a.localeCompare(b, 'id', { sensitivity: 'base' })
    );
  }
  return merged;
}
