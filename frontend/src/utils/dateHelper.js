/**
 * Format tanggal ke standar Indonesia lengkap: "01 Desember 2026"
 * @param {string|Date|null|undefined} value
 * @param {string} fallback
 * @returns {string}
 */
export function formatTanggalIndonesia(value, fallback = '-') {
  if (!value) return fallback;

  let dateObj;
  if (value instanceof Date) {
    dateObj = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    // Tangani string tanggal murni YYYY-MM-DD agar tidak bergeser zona waktu
    const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (isoDateOnly) {
      dateObj = new Date(
        Number(isoDateOnly[1]),
        Number(isoDateOnly[2]) - 1,
        Number(isoDateOnly[3])
      );
    } else {
      dateObj = new Date(trimmed);
    }
  } else {
    dateObj = new Date(value);
  }

  if (Number.isNaN(dateObj.getTime())) {
    return fallback;
  }

  return dateObj.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Format hari + tanggal lengkap Indonesia: "Senin, 01 Desember 2026"
 */
export function formatHariTanggalIndonesia(value = new Date(), fallback = '-') {
  const dateObj = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return fallback;

  return dateObj.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Format tanggal + waktu lengkap Indonesia: "01 Desember 2026, 20.01"
 */
export function formatTanggalWaktuIndonesia(value, fallback = '-') {
  if (!value) return fallback;
  const dateObj = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return fallback;

  return dateObj.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Hitung selisih hari dari hari ini (00:00:00 lokal) ke tanggal target (00:00:00 lokal).
 * Mengembalikan:
 *   >= 0 : masih berlaku / berakhir hari ini (0 = hari ini)
 *   < 0  : sudah melewati tanggal berakhir
 */
export function hitungSelisihHari(value) {
  if (!value) return null;

  let target;
  if (value instanceof Date) {
    target = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoDateOnly) {
      target = new Date(
        Number(isoDateOnly[1]),
        Number(isoDateOnly[2]) - 1,
        Number(isoDateOnly[3])
      );
    } else {
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) return null;
      target = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  } else {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    target = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}
