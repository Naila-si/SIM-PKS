import React, { useState, useEffect } from 'react';
import { pksService } from '../services/pksService';
import { mitraService } from '../services/mitraService';
import { X, Search, Plus, Info, FileText, Check, AlertCircle } from 'lucide-react';

export const ModalTambahPks = ({ isOpen, onClose, onSuccess, renewFromPks = null }) => {
  const isRenewal = Boolean(renewFromPks);

  // Form State - Section 1: Informasi PKS
  const [bidang, setBidang] = useState('');
  const [jenisPKS, setJenisPKS] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalBerakhir, setTanggalBerakhir] = useState('');
  const [judulPKS, setJudulPKS] = useState('');

  // Form State - Section 2: Data Untuk Dokumen PKS (Mitra)
  const [mitraList, setMitraList] = useState([]);
  const [selectedMitraId, setSelectedMitraId] = useState('');
  const [namaPerusahaan, setNamaPerusahaan] = useState('');
  const [alamat, setAlamat] = useState('');
  const [penanggungJawab, setPenanggungJawab] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [telepon, setTelepon] = useState('');
  const [email, setEmail] = useState('');

  // Mode Tambah Perusahaan Manual
  const [isManualMitra, setIsManualMitra] = useState(false);

  // Status & Error
  const [loadingMitra, setLoadingMitra] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch Mitra List saat modal dibuka & prefill otomatis jika mode Perpanjang PKS
  useEffect(() => {
    if (isOpen) {
      if (renewFromPks) {
        const rawBidang = (renewFromPks.bidang || '').toLowerCase();
        const normalizedBidang = (rawBidang.includes('iw') || rawBidang.includes('iuran'))
          ? 'IW'
          : (rawBidang.includes('sw') || rawBidang.includes('sumbangan'))
            ? 'SW'
            : rawBidang.includes('pelayanan')
              ? 'Pelayanan'
              : (renewFromPks.bidang || '');

        const m = renewFromPks.mitra || {};
        const mId = renewFromPks.mitra_id || renewFromPks.mitraId || m.mitra_id || m.mitraId || m.id || '';

        setBidang(normalizedBidang);
        setJenisPKS(renewFromPks.jenis_pks || renewFromPks.jenisPKS || '');
        setJudulPKS(renewFromPks.ringkasan_pks || renewFromPks.ringkasanPks || renewFromPks.judul_pks || '');
        setTanggalMulai('');
        setTanggalBerakhir('');
        setSelectedMitraId(mId ? String(mId) : '');
        setNamaPerusahaan(m.nama_mitra || m.namaPerusahaan || renewFromPks.perusahaan || '');
        setAlamat(m.alamat_mitra || m.alamat || '');
        setPenanggungJawab(m.nama_pengelola || m.penanggungJawab || '');
        setJabatan(m.jabatan || '');
        setTelepon(m.no_hp_pengelola || m.kontak || m.telepon || '');
        setEmail(m.email_pengelola || m.email || '');
        setIsManualMitra(false);
        setErrorMsg('');
      }

      const fetchMitra = async () => {
        setLoadingMitra(true);
        try {
          const res = await mitraService.getMitraList({ per_page: 100 });
          if (res.success) {
            const rawMitra = res.data;
            const mitraArray = Array.isArray(rawMitra)
              ? rawMitra
              : (Array.isArray(rawMitra?.data) ? rawMitra.data : []);
            setMitraList(mitraArray);
          }
        } catch (err) {
          console.error('Gagal memuat mitra:', err);
        } finally {
          setLoadingMitra(false);
        }
      };
      fetchMitra();
    }
  }, [isOpen, renewFromPks]);

  // Handler Perubahan Bidang -> Otomatis atur Jenis PKS
  const handleBidangChange = (newBidang) => {
    setBidang(newBidang);
    if (newBidang === 'IW') {
      setJenisPKS('IWKL Borongan'); // Default jenis PKS untuk IW
    } else if (newBidang === 'SW' || newBidang === 'Pelayanan') {
      setJenisPKS('Kerja Sama Operasional'); // Single jenis PKS untuk SW & Pelayanan
    } else {
      setJenisPKS('');
    }
  };

  // Handler Pilihan Mitra Dari Dropdown
  const handleSelectMitra = (mitraId) => {
    setSelectedMitraId(mitraId);
    if (!mitraId) {
      setNamaPerusahaan('');
      setAlamat('');
      setPenanggungJawab('');
      setJabatan('');
      setTelepon('');
      setEmail('');
      return;
    }

    const found = mitraList.find((m) => String(m.mitra_id || m.mitraId || m.perusahaanId || m.id) === String(mitraId));
    if (found) {
      setNamaPerusahaan(found.nama_mitra || found.namaPerusahaan || found.nama || '');
      setAlamat(found.alamat_mitra || found.alamat || '');
      setPenanggungJawab(found.nama_pengelola || found.penanggungJawab || found.namaPenanggungJawab || '');
      setJabatan(found.jabatan || 'Direktur Utama');
      setTelepon(found.no_hp_pengelola || found.kontak || found.telepon || found.nomorTelepon || '');
      setEmail(found.email_pengelola || found.email || '');
    }
  };

  // Handler Reset Form & Close
  const handleResetAndClose = () => {
    setBidang('');
    setJenisPKS('');
    setTanggalMulai('');
    setTanggalBerakhir('');
    setJudulPKS('');
    setSelectedMitraId('');
    setNamaPerusahaan('');
    setAlamat('');
    setPenanggungJawab('');
    setJabatan('');
    setTelepon('');
    setEmail('');
    setIsManualMitra(false);
    setErrorMsg('');
    onClose();
  };

  // Handler Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!bidang) {
      setErrorMsg('Silakan pilih Bidang terlebih dahulu.');
      return;
    }

    if (!namaPerusahaan && !selectedMitraId) {
      setErrorMsg('Pilih atau masukkan Nama Mitra / Instansi.');
      return;
    }

    if (tanggalMulai && tanggalBerakhir && new Date(tanggalBerakhir) <= new Date(tanggalMulai)) {
      setErrorMsg('Tanggal Berakhir harus lebih besar dari Tanggal Mulai.');
      return;
    }

    setIsSubmitting(true);

    try {
      let finalMitraId = selectedMitraId ? parseInt(selectedMitraId) : null;

      // Jika mitra diketik manual dan belum ada ID, buat mitra terlebih dahulu
      if (!finalMitraId && namaPerusahaan) {
        const createMitraRes = await mitraService.createMitra({
          namaPerusahaan,
          alamat,
          kontak: telepon,
          penanggungJawab,
        });

        if (createMitraRes.success && createMitraRes.data) {
          finalMitraId = createMitraRes.data.mitra_id || createMitraRes.data.mitraId || createMitraRes.data.perusahaanId || createMitraRes.data.id;
        }
      }

      if (!finalMitraId) {
        setErrorMsg('Mitra tidak ditemukan. Silakan pilih atau buat data mitra.');
        setIsSubmitting(false);
        return;
      }

      const payload = {
        mitra_id: finalMitraId,
        mitraId: finalMitraId,
        bidang,
        jenis_pks: jenisPKS || 'Kerja Sama Operasional',
        jenisPKS: jenisPKS || 'Kerja Sama Operasional',
        ringkasan_pks: judulPKS || `PKS ${bidang} - ${namaPerusahaan}`,
        ruangLingkup: judulPKS || `PKS ${bidang} - ${namaPerusahaan}`,
        judulPKS: judulPKS || `PKS ${bidang} - ${namaPerusahaan}`,
        tanggal_mulai: tanggalMulai,
        tanggalMulai,
        tanggal_berakhir: tanggalBerakhir,
        tanggalBerakhir,
        alamatMitra: alamat,
        penanggungJawabMitra: penanggungJawab,
        jabatanMitra: jabatan,
        teleponMitra: telepon,
        emailMitra: email,
      };

      const res = await pksService.createPks(payload);
      if (res.success) {
        if (onSuccess) onSuccess(res.data);
        handleResetAndClose();
      } else {
        setErrorMsg(res.message || 'Gagal menyimpan draft PKS.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isIwActive = bidang === 'IW';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* STICKY HEADER MODAL */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between shrink-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              {isRenewal ? 'Perpanjang PKS (Buat Draf Baru)' : 'Tambah PKS'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isRenewal
                ? 'Data PKS sebelumnya telah terisi otomatis. Silakan tentukan periode berlaku yang baru.'
                : 'Lengkapi informasi PKS untuk membuat draft dokumen secara otomatis.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SCROLLABLE FORM BODY */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isRenewal && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start space-x-2.5 leading-relaxed">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Memperpanjang PKS <strong>{renewFromPks.nomor_pks || renewFromPks.nomorPKS || `#${renewFromPks.pks_id || renewFromPks.pksId}`}</strong>. Data PKS lama tetap tersimpan dan tidak akan diubah.
                </span>
              </div>
            )}

            {/* ================= SECTION 1: INFORMASI PKS ================= */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="w-1 h-4 bg-[#00529C] rounded-full" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Informasi PKS
                </h3>
              </div>

              {/* Grid Input Bidang & Jenis PKS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Bidang */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bidang *</label>
                  <select
                    required
                    disabled={isRenewal}
                    value={bidang}
                    onChange={(e) => handleBidangChange(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 font-medium outline-none ${
                      isRenewal
                        ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                        : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                    }`}
                  >
                    <option value="">Pilih Bidang</option>
                    <option value="IW">IW (Iuran Wajib)</option>
                    <option value="Pelayanan">Pelayanan</option>
                    <option value="SW">SW (Sumbangan Wajib)</option>
                  </select>
                </div>

                {/* Jenis PKS (Aktif hanya untuk IW saat tambah baru; terkunci saat perpanjangan) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis PKS {(isIwActive || isRenewal) && '*'}
                  </label>
                  {isRenewal ? (
                    <select
                      disabled
                      value={jenisPKS}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-100 text-slate-600 font-medium cursor-not-allowed outline-none"
                    >
                      <option value={jenisPKS}>{jenisPKS || 'Kerja Sama Operasional'}</option>
                    </select>
                  ) : isIwActive ? (
                    <select
                      required
                      value={jenisPKS}
                      onChange={(e) => setJenisPKS(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-blue-300 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    >
                      <option value="">Pilih Jenis PKS</option>
                      <option value="Angkutan Sewa Khusus">Angkutan Sewa Khusus</option>
                      <option value="IWKBU">IWKBU</option>
                      <option value="IWKL Borongan">IWKL Borongan</option>
                      <option value="IWKL Kupon">IWKL Kupon</option>
                      <option value="IWKL Manifest">IWKL Manifest</option>
                    </select>
                  ) : (
                    <select
                      disabled
                      value={jenisPKS}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-100 text-slate-400 font-medium cursor-not-allowed outline-none"
                    >
                      <option value="">
                        {bidang ? 'Kerja Sama Operasional' : 'Pilih Jenis PKS'}
                      </option>
                    </select>
                  )}
                </div>
              </div>

              {/* Judul PKS */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul PKS
                </label>
                <input
                  type="text"
                  disabled={isRenewal}
                  placeholder="Contoh: Kerja Sama Layanan Perawatan Korban Laka RS Medika..."
                  value={judulPKS}
                  onChange={(e) => setJudulPKS(e.target.value)}
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none ${
                    isRenewal
                      ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                      : 'bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                  }`}
                />
              </div>

              {/* Grid Tanggal Mulai & Tanggal Berakhir */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Mulai *
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalMulai}
                    onChange={(e) => setTanggalMulai(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Berakhir *
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalBerakhir}
                    onChange={(e) => setTanggalBerakhir(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* ================= SECTION 2: DATA UNTUK DOKUMEN PKS ================= */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center space-x-2">
                <div className="w-1 h-4 bg-[#00529C] rounded-full" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Data Untuk Dokumen PKS
                </h3>
              </div>

              {/* Info Banner Alert */}
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs flex items-start space-x-2.5 leading-relaxed">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Informasi pada bagian ini akan digunakan untuk menghasilkan draft dokumen PKS secara otomatis berdasarkan template yang dipilih.
                </span>
              </div>

              {/* Nama Perusahaan / Instansi Search & Button */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Mitra / Instansi *
                </label>
                <div className="flex flex-col sm:flex-row items-stretch gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      disabled={isRenewal}
                      value={selectedMitraId}
                      onChange={(e) => {
                        setIsManualMitra(false);
                        handleSelectMitra(e.target.value);
                      }}
                      className={`w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 font-medium outline-none ${
                        isRenewal
                          ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                          : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                      }`}
                    >
                      <option value="">Cari mitra dari database...</option>
                      {mitraList.map((m) => {
                        const mId = m.mitra_id || m.mitraId || m.perusahaanId || m.id;
                        return (
                          <option key={mId} value={mId}>
                            {m.nama_mitra || m.namaPerusahaan || m.nama}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {!isRenewal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualMitra(true);
                        setSelectedMitraId('');
                        setNamaPerusahaan('');
                        setAlamat('');
                        setPenanggungJawab('');
                        setJabatan('');
                        setTelepon('');
                        setEmail('');
                      }}
                      className="inline-flex items-center justify-center px-4 py-2.5 border border-blue-300 text-blue-700 hover:bg-blue-50 text-xs font-semibold rounded-xl transition-all shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Tambah Data Mitra
                    </button>
                  )}
                </div>

                {/* Input Manual Nama Perusahaan (jika mode manual aktif atau nama belum terisi) */}
                {(isManualMitra || (!selectedMitraId && namaPerusahaan)) && (
                  <input
                    type="text"
                    required
                    placeholder="Masukkan nama mitra / instansi..."
                    value={namaPerusahaan}
                    onChange={(e) => setNamaPerusahaan(e.target.value)}
                    className="w-full mt-2 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                )}
              </div>

              {/* Alamat */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
                <textarea
                  rows="2"
                  disabled={isRenewal}
                  placeholder="Masukkan alamat lengkap sesuai domisili mitra..."
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 outline-none ${
                    isRenewal
                      ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                      : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                  }`}
                />
              </div>

              {/* Grid Penanggung Jawab & Jabatan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    disabled={isRenewal}
                    placeholder="Nama Lengkap"
                    value={penanggungJawab}
                    onChange={(e) => setPenanggungJawab(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none ${
                      isRenewal
                        ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                        : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan</label>
                  <input
                    type="text"
                    disabled={isRenewal}
                    placeholder="Contoh: Direktur Utama"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none ${
                      isRenewal
                        ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                        : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                    }`}
                  />
                </div>
              </div>

              {/* Grid Nomor Telepon & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Telepon
                  </label>
                  <input
                    type="text"
                    disabled={isRenewal}
                    placeholder="0812xxxx"
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none ${
                      isRenewal
                        ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                        : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    disabled={isRenewal}
                    placeholder="example@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none ${
                      isRenewal
                        ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                        : 'bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* STICKY FOOTER ACTIONS */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end space-x-3 shrink-0 bg-white z-10">
            <button
              type="button"
              onClick={handleResetAndClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-[#00529C] hover:bg-[#003E75] text-white text-xs font-semibold rounded-xl shadow-md flex items-center transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Memproses...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
