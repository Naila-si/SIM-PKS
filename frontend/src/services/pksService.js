// Standalone Mock PKS Service (Pure Frontend Focus)

const getInitialMockData = () => [
  {
    pksId: 1,
    nomorPKS: 'PKS/2026/08/001',
    judulPKS: 'Kerjasama Pelayanan Kesehatan & Klaim Rumah Sakit',
    bidang: 'Pelayanan',
    jenisPKS: 'IWKL Borongan',
    tanggalMulai: '2026-08-05',
    tanggalBerakhir: '2029-08-05',
    statusPks: 'Aktif',
    statusPersetujuan: 'Disetujui',
    statusDokumen: 'Sudah Diunggah',
    ruangLingkup: 'Pelayanan kesehatan dan penjaminan korban kecelakaan di rumah sakit.',
    mitra: {
      namaPerusahaan: 'RSUD Dr. Soetomo',
      kontak: '031-5501234',
      alamat: 'Jl. Mayjen Prof. Dr. Moestopo No. 6-8, Surabaya',
      penanggungJawab: 'dr. Ahmad Santoso, Sp.OT',
      jabatan: 'Direktur Operasional',
      email: 'kerjasama@rsud-soetomo.go.id',
    },
    pembuat: { nama: 'Budi Santoso' },
    createdAt: '2026-08-05T09:00:00Z',
    updatedAt: '2026-08-05T13:25:00Z',
  },
  {
    pksId: 2,
    nomorPKS: 'PKS/2026/08/052',
    judulPKS: 'Digitalisasi Iuran Wajib Pelabuhan Gilimanuk',
    bidang: 'IW',
    jenisPKS: 'IWKL Manifest',
    tanggalMulai: '2026-08-10',
    tanggalBerakhir: '2027-08-10',
    statusPks: 'Draft',
    statusPersetujuan: 'Pemeriksaan Pimpinan',
    statusDokumen: 'Belum Diunggah',
    ruangLingkup: 'Integrasi sistem iuran wajib manifest armada kapal feri.',
    mitra: {
      namaPerusahaan: 'PT ASDP Indonesia Ferry',
      kontak: '021-4208911',
      alamat: 'Jl. Jend. Ahmad Yani No. 52, Jakarta Pusat',
      penanggungJawab: 'Budi Santoso',
      jabatan: 'Head of Partnerships',
      email: 'kerjasama@indonesiaferry.co.id',
    },
    pembuat: { nama: 'Petugas JR' },
    createdAt: '2026-08-10T10:00:00Z',
    updatedAt: '2026-08-10T10:00:00Z',
  },
  {
    pksId: 3,
    nomorPKS: 'PKS/2025/09/118',
    judulPKS: 'Penetapan Fasilitas Pembayaran Sumbangan Wajib',
    bidang: 'SW',
    jenisPKS: 'Kerja Sama Operasional',
    tanggalMulai: '2025-09-01',
    tanggalBerakhir: '2026-10-01',
    statusPks: 'Segera Berakhir',
    statusPersetujuan: 'Disetujui',
    statusDokumen: 'Sudah Diunggah',
    ruangLingkup: 'Fasilitas pembayaran Sumbangan Wajib Dana Kecelakaan Lalu Lintas Jalan.',
    mitra: {
      namaPerusahaan: 'Bank Mandiri (Persero) Tbk.',
      kontak: '021-5265000',
      alamat: 'Jl. Jend. Gatot Subroto Plaza Mandiri, Jakarta',
      penanggungJawab: 'Dedi Kurniawan',
      jabatan: 'AVP Institutional Banking',
      email: 'institutional@bankmandiri.co.id',
    },
    pembuat: { nama: 'Andi Wijaya' },
    createdAt: '2025-09-01T08:30:00Z',
    updatedAt: '2025-09-01T14:00:00Z',
  }
];

const loadStorage = () => {
  const data = localStorage.getItem('mock_pks_list');
  if (data) return JSON.parse(data);
  const initial = getInitialMockData();
  localStorage.setItem('mock_pks_list', JSON.stringify(initial));
  return initial;
};

const saveStorage = (list) => {
  localStorage.setItem('mock_pks_list', JSON.stringify(list));
};

export const pksService = {
  getPksList: async () => {
    localStorage.removeItem('mock_pks_list');
    try {
      let token = localStorage.getItem('pks_token');
      const res = await fetch('/api/pks-documents', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      return { success: true, data: data };
    } catch (err) {
      return { success: true, data: [] };
    }
  },

  getPksById: async (id) => {
    try {
      const token = localStorage.getItem('pks_token') || localStorage.getItem('pks_auth_token');
      const res = await fetch(`/api/pks-documents/${id}`, {
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      return { success: true, data: data };
    } catch (err) {
      return { success: false, message: 'Gagal' };
    }
  },
  createPks: async (data) => {
    try {
      let token = localStorage.getItem('pks_token');
      const res = await fetch('/api/pks-documents', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      const newPks = await res.json();
      if (!res.ok) {
        return {
          success: false,
          message: newPks?.message || 'Gagal menyimpan draf PKS.',
          errors: newPks?.errors,
        };
      }
      return { success: true, data: newPks };
    } catch (err) {
      return { success: false, message: 'Gagal' };
    }
  },

  updatePks: async (id, data) => {
    try {
      let token = localStorage.getItem('pks_token');
      const res = await fetch(`/api/pks-documents/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      const updatedItem = await res.json();
      return { success: true, data: updatedItem };
    } catch (err) {
      return { success: false, message: 'Gagal update' };
    }
  },

  deletePks: async (id) => {
    try {
      let token = localStorage.getItem('pks_token');
      const res = await fetch(`/api/pks-documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return { success: true };
    } catch (err) {
      return { success: false };
    }
  },

  addApproval: async (payload) => {
    try {
      let token = localStorage.getItem('pks_token');
      const res = await fetch('/api/pks-approvals', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      return { success: true, data: data };
    } catch (err) {
      return { success: false, message: 'Gagal' };
    }
  },

  getSystemLogs: async (params = {}) => {
    try {
      let token = localStorage.getItem('pks_token');
      const q = new URLSearchParams(params).toString();
      const res = await fetch(`/api/system-logs?${q}`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      return { success: true, data: data.data || [] };
    } catch (err) {
      return { success: false, data: [] };
    }
  },

  pengakhiranPks: async (id, payload) => {
    const list = loadStorage();
    const updated = list.map((p) => {
      if (String(p.pksId) === String(id)) {
        return {
          ...p,
          statusPks: 'Dibatalkan',
          alasanPengakhiran: payload.alasan,
          updatedAt: new Date().toISOString(),
        };
      }
      return p;
    });
    saveStorage(updated);
    return { success: true };
  },

    hentikanPks: async (id, formData) => {
    try {
      const token = localStorage.getItem('pks_token');
      const res = await fetch(`/api/pks/${id}/hentikan`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menghentikan PKS');
      }
      return data;
    } catch (err) {
      console.error('Error in hentikanPks:', err);
      throw err;
    }
  },

  downloadDraft: async (id) => {
    try {
      const token = localStorage.getItem('pks_token') || localStorage.getItem('pks_auth_token');
      // Coba unduh berkas yang sudah digenerate sebelumnya
      let res = await fetch(`/api/pks-documents/${id}/download-draft`, {
        method: 'GET',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      // Fallback: jika belum ada draf fisik (404), generate baru
      if (!res.ok && res.status === 404) {
        res = await fetch(`/api/pks-documents/${id}/generate-docx`, {
          method: 'GET',
          headers: {
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          }
        });
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Gagal mengunduh berkas draf PKS');
      }
      const contentType = res.headers.get('content-type') || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const blob = await res.blob();
      return { data: blob, contentType };
    } catch (err) {
      throw err;
    }
  },

  downloadDraftFile: async (id, fallbackFileName = 'Draf_PKS.docx') => {
    const { data } = await pksService.downloadDraft(id);
    const blobUrl = window.URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fallbackFileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    return true;
  },

  previewDraftFile: async (id) => {
    const { data, contentType } = await pksService.downloadDraft(id);
    const fileBlob = contentType ? new Blob([data], { type: contentType }) : data;
    const blobUrl = window.URL.createObjectURL(fileBlob);
    window.open(blobUrl, '_blank');
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    return true;
  },

  downloadSuratPenghentian: async (id, fallbackFileName = 'Surat_Penghentian_PKS.pdf') => {
    try {
      const token = localStorage.getItem('pks_token') || localStorage.getItem('pks_auth_token');
      const res = await fetch(`/api/pks-documents/${id}/download-surat-penghentian`, {
        method: 'GET',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Gagal mengunduh surat penghentian PKS');
      }
      const blob = await res.blob();
      const fileBlob = new Blob([blob], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(fileBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fallbackFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
      return { success: true };
    } catch (err) {
      throw err;
    }
  },

  previewSuratPenghentian: async (id) => {
    try {
      const token = localStorage.getItem('pks_token') || localStorage.getItem('pks_auth_token');
      const res = await fetch(`/api/pks-documents/${id}/download-surat-penghentian`, {
        method: 'GET',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Gagal membuka pratinjau surat penghentian');
      }
      const blob = await res.blob();
      const fileBlob = new Blob([blob], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(fileBlob);
      window.open(blobUrl, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
      return { success: true };
    } catch (err) {
      throw err;
    }
  },
  konfirmasiPenyerahan: async (id) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Pemeriksaan Pengelola' });
  },

  setujuiPengelola: async (id) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Pemeriksaan Kabag' });
  },

  tolakPengelola: async (id, catatan) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Revisi Pengelola', catatanRevisi: catatan });
  },

  uploadDokumenFinal: async (id, file) => {
    try {
      const token = localStorage.getItem('pks_token') || localStorage.getItem('pks_auth_token');
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/pks-documents/${id}/upload-final`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, message: data.message || 'Gagal mengunggah dokumen final PKS' };
      }
      return data;
    } catch (err) {
      console.error('Error in uploadDokumenFinal:', err);
      return { success: false, message: 'Gagal mengunggah dokumen final PKS' };
    }
  },

  downloadFinalFile: async (id, fallbackFileName = 'Dokumen_Final_PKS.pdf') => {
    const token = localStorage.getItem('pks_token') || localStorage.getItem('pks_auth_token');
    const res = await fetch(`/api/pks-documents/${id}/download-final`, {
      method: 'GET',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Gagal mengunduh dokumen final PKS');
    }
    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fallbackFileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    return true;
  },

  setujuiKabag: async (id) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Pemeriksaan Pimpinan' });
  },

  tolakKabag: async (id, catatan) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Revisi Kabag', catatanRevisi: catatan });
  },

  setujuiPimpinan: async (id) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Disetujui Pimpinan' });
  },

  tolakPimpinan: async (id, catatan) => {
    return pksService.updatePks(id, { statusPersetujuan: 'Revisi Pimpinan', catatanRevisi: catatan });
  },

  exportPks: async () => {
    const blob = new Blob(['Mock Excel Content'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    return { data: blob };
  },

  getPksRiwayat: async (id) => {
    return {
      success: true,
      data: [
        { riwayatId: 1, aksi: 'Drafting PKS', namaAktor: 'Petugas JR', tanggal: new Date().toISOString(), catatan: 'Draft diajukan.' },
        { riwayatId: 2, aksi: 'Persetujuan Pengelola', namaAktor: 'Pengelola PKS', tanggal: new Date().toISOString(), catatan: 'Memenuhi syarat.' },
      ],
    };
  },

  getApprovalPendingCount: async (userId) => {
    try {
      const token = localStorage.getItem('pks_token');
      const res = await fetch(`/api/approvals/count?user_id=${userId || ''}`, {
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      return await res.json();
    } catch (err) {
      console.error(err);
      return { success: false, totalCount: 0 };
    }
  },
};
