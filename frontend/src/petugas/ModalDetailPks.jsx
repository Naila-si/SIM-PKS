import React, { useState, useEffect } from 'react';
import { pksService } from '../services/pksService';
import { adendumService } from '../services/adendumService';
import { ModalTambahAdendum } from './ModalTambahAdendum';
import { ModalDetailAdendum } from './ModalDetailAdendum';
import { ModalHapusAdendum } from './ModalHapusAdendum';
import { ModalUbahAdendum } from './ModalUbahAdendum';
import { ModalTambahPks } from './ModalTambahPks';
import { DocumentUploadModal } from '../components/DocumentUploadModal';
import {
  X, FileText, Building2, Calendar, Clock, User, CheckCircle2,
  AlertTriangle, Plus, ShieldCheck, Info, Download, Edit3, Eye, Ban, Upload, RefreshCw
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { formatTanggalIndonesia, formatTanggalWaktuIndonesia } from '../utils/dateHelper';

export const ModalDetailPks = ({ isOpen, pksId, onClose, onEditClick, onSuccess }) => {
  const { user } = useAuth();
  
  const isPetugas = ['petugas', 'petugas_jr'].includes(user?.role);
  const isAdmin = ['admin_utama', 'admin'].includes(user?.role);
  const isPengelolaOrAdmin = ['pengelola_pks', 'admin_utama', 'admin', 'pengelola'].includes(user?.role);
  const isKabag = user?.role === 'kabag';
  const isPimpinan = user?.role === 'pimpinan';

  const [loading, setLoading] = useState(false);
  const [downloadingAction, setDownloadingAction] = useState(null);
  const [pks, setPks] = useState(null);
  const [adendumList, setAdendumList] = useState([]);

  // Modal State Adendum Interaktif
  const [isAddendumModalOpen, setIsAddendumModalOpen] = useState(false);
  const [viewingAdendum, setViewingAdendum] = useState(null);
  const [editingAdendum, setEditingAdendum] = useState(null);
  const [deletingAdendum, setDeletingAdendum] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [renewingPks, setRenewingPks] = useState(null);

  // Custom Professional Dialog State
  const [dialog, setDialog] = useState({
    isOpen: false,
    type: 'info', // 'info' | 'confirm' | 'prompt'
    title: '',
    message: '',
    onConfirm: null,
  });
  const [promptValue, setPromptValue] = useState('');

  const showDialog = (type, title, message, onConfirm = null) => {
    setDialog({ isOpen: true, type, title, message, onConfirm });
  };
  const closeDialog = () => setDialog({ ...dialog, isOpen: false });

  const roleSuffix = isPengelolaOrAdmin ? 'Pengelola' : isKabag ? 'Kabag' : isPimpinan ? 'Pimpinan' : '';

  const processApprovalAction = async (statusAksi, catatan = null) => {
    try {
      setLoading(true);
      await pksService.addApproval({
        pks_id: pksId,
        user_id: user?.penggunaId || user?.id || null,
        status_aksi: statusAksi,
        catatan: catatan
      });
      if (onSuccess) {
        onSuccess();
      } else {
        window.location.reload();
      }
    } catch (error) {
      showDialog('info', 'Gagal', 'Terjadi kesalahan saat memproses permintaan.');
    } finally {
      setLoading(false);
    }
  };

  const handleTandaiSiap = () => {
    showDialog('confirm', 'Konfirmasi Penyerahan', 'Apakah Anda yakin dokumen fisik sudah siap diserahkan?', 
      () => processApprovalAction('Tandai Siap Diserahkan')
    );
  };

  const handleSudahDiterima = () => {
    showDialog('confirm', 'Terima Berkas', 'Apakah Anda yakin ingin mengambil alih pemeriksaan dokumen ini?', 
      () => processApprovalAction('Sudah Diterima')
    );
  };

  const handleSetuju = () => {
    showDialog('confirm', 'Konfirmasi Persetujuan', 'Apakah Anda yakin ingin menyetujui PKS ini?', 
      () => processApprovalAction(`Disetujui ${roleSuffix}`)
    );
  };

  const handleRevisi = () => {
    setPromptValue('');
    showDialog('prompt', 'Catatan Revisi', 'Masukkan catatan perbaikan dokumen:', 
      (catatan) => {
        if (!catatan || catatan.trim() === '') return;
        processApprovalAction(`Revisi ${roleSuffix}`, catatan);
      }
    );
  };

  const handleDrafDisetujui = () => {
    showDialog('confirm', 'Selesai Persetujuan', 'Tandai dokumen ini sebagai Draf PKS Disetujui final?', 
      () => processApprovalAction('Draf PKS Disetujui')
    );
  };

  const handleDownloadDraft = async () => {
    setDownloadingAction('draft');
    try {
      await pksService.downloadDraftFile(pksId, `Draf_PKS_${pksId}.docx`);
    } catch (err) {
      showDialog('info', 'Gagal', 'Gagal mengunduh dokumen draf.');
    } finally {
      setDownloadingAction(null);
    }
  };

  const handleDownloadSuratPenghentian = async () => {
    setDownloadingAction('surat');
    try {
      await pksService.downloadSuratPenghentian(pksId, `Surat_Penghentian_PKS_${pksId}.pdf`);
    } catch (err) {
      showDialog('info', 'Gagal', err.message || 'Gagal mengunduh surat pernyataan penghentian.');
    } finally {
      setDownloadingAction(null);
    }
  };

  const handlePreviewSuratPenghentian = async () => {
    setDownloadingAction('preview-surat');
    try {
      await pksService.previewSuratPenghentian(pksId);
    } catch (err) {
      showDialog('info', 'Gagal', err.message || 'Gagal membuka pratinjau surat pernyataan penghentian.');
    } finally {
      setDownloadingAction(null);
    }
  };

  const handleUploadFinalSubmit = async (file) => {
    setLoading(true);
    try {
      const res = await pksService.uploadDokumenFinal(pksId, file);
      if (res?.success) {
        if (res.data) {
          setPks(res.data);
        }
        if (onSuccess) onSuccess();
        showDialog('info', 'Berhasil', 'Dokumen final PKS berhasil diunggah.');
      } else {
        showDialog('info', 'Gagal', res?.message || 'Gagal mengunggah dokumen final PKS.');
      }
    } catch (err) {
      showDialog('info', 'Gagal', err.message || 'Terjadi kesalahan saat mengunggah dokumen final.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFinal = async () => {
    setDownloadingAction('final');
    try {
      await pksService.downloadFinalFile(pksId, `Dokumen_Final_PKS_${pksId}.pdf`);
    } catch (err) {
      showDialog('info', 'Gagal', err.message || 'Gagal mengunduh dokumen final PKS.');
    } finally {
      setDownloadingAction(null);
    }
  };

  useEffect(() => {
    if (isOpen && pksId) {
      const loadDetail = async () => {
        setLoading(true);
        try {
          const [pksRes, adendumRes] = await Promise.all([
            pksService.getPksById(pksId).catch(() => null),
            adendumService.getAdendumListByPks(pksId).catch(() => null),
          ]);

          if (pksRes?.success && pksRes?.data) {
            setPks(pksRes.data);
          } else {
            setPks(null);
          }

          if (adendumRes?.success && adendumRes?.data) {
            const aArray = Array.isArray(adendumRes.data) ? adendumRes.data : (Array.isArray(adendumRes.data?.data) ? adendumRes.data.data : []);
            setAdendumList(aArray);
          }
        } catch (err) {
          // Fallback
        } finally {
          setLoading(false);
        }
      };
      loadDetail();
    }
  }, [isOpen, pksId]);

  if (!isOpen) return null;

  const data = pks || {};
  const displayAdendum = adendumList;

  // RBAC & Ownership Logic
  const creatorName = data.pengguna?.nama || data.pengguna?.nama_pengguna || data.pembuat?.nama || data.pengelola || '';
  const currentUserId = user?.pengguna_id || user?.penggunaId || user?.id;
  const docCreatorId = data?.pengguna_id || data?.penggunaId || data?.pengguna?.pengguna_id || data?.pengguna?.penggunaId || data?.pembuat?.pengguna_id || data?.pembuat_id;

  const isCreator = (currentUserId && docCreatorId && String(currentUserId) === String(docCreatorId)) ||
    (user?.nama && creatorName && user.nama.trim().toLowerCase() === creatorName.trim().toLowerCase()) ||
    (user?.nama_pengguna && creatorName && user.nama_pengguna.trim().toLowerCase() === creatorName.trim().toLowerCase()) ||
    isAdmin;

  const statusPksLower = (data.status_pks || data.statusPks || 'Draf').toLowerCase();
  const isDihentikan = ['tidak dilanjutkan', 'dihentikan'].includes(statusPksLower);
  const isDraft = ['draft', 'draf'].includes(statusPksLower);
  const isPemeriksaanPengelola = ['pemeriksaan pengelola', 'menunggu penyerahan'].includes((data.status_persetujuan || data.statusPersetujuan || '').toLowerCase());
  const isDisetujui = ['disetujui', 'aktif'].includes(statusPksLower);
  const isDraftPersetujuan = ['draft', 'draf'].includes((data.status_persetujuan || data.statusPersetujuan || 'Draf').toLowerCase());
  
  const statusPers = data.status_persetujuan || data.statusPersetujuan || 'Draf';
  
  // 1. Petugas Actions (Hanya Petugas Pembuat atau Admin, dan bukan PKS yang dihentikan)
  const canShowSiapDiserahkan = !isDihentikan && isPetugas && isCreator && (isDraftPersetujuan || statusPers.includes('Revisi'));
  const canShowEditDraf = !isDihentikan && isPetugas && isCreator && (isDraftPersetujuan || statusPers.includes('Revisi'));
  const canShowTambahAdendum = !isDihentikan && isPetugas && (isCreator || isPengelolaOrAdmin);
  
  // 2. Accept Document Action (Sudah Diterima)
  const isUnlocked = !data.locked_by;
  const isMyTurnToAccept = !isDihentikan && isUnlocked && (
    (isPengelolaOrAdmin && statusPers === 'Menunggu Penyerahan') ||
    (isKabag && statusPers === 'Disetujui Pengelola') ||
    (isPimpinan && statusPers === 'Disetujui Kabag')
  );

  // 3. Decide Action (Setuju / Revisi)
  const isLockedByMe = data.locked_by === user?.penggunaId;
  const isMyTurnToDecide = !isDihentikan && isLockedByMe && (
    (isPengelolaOrAdmin && statusPers === 'Pemeriksaan Pengelola') ||
    (isKabag && statusPers === 'Pemeriksaan Kabag') ||
    (isPimpinan && statusPers === 'Pemeriksaan Pimpinan')
  );

  // 4. Final Action
  const canShowDrafDisetujui = !isDihentikan && isPengelolaOrAdmin && statusPers === 'Disetujui Pimpinan';

  const canShowUploadFinal = !isDihentikan && isPengelolaOrAdmin && isDisetujui;
  const canShowPerpanjang = isPetugas && !isDihentikan && (
    isDisetujui || ['Aktif', 'Segera Berakhir', 'Berakhir'].includes(data.status_pks || data.statusPks)
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* ================= HEADER MODAL (Matching Image 4) ================= */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white z-10">
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-extrabold text-[#001D38] tracking-tight">Detail PKS</h2>
            <div className="flex items-center space-x-2">
              <span className={`inline-flex px-3 py-0.5 rounded-full text-[11px] font-extrabold items-center ${
                (data.status_pks || data.statusPks || 'Draft') === 'Aktif'
                  ? 'bg-emerald-100 text-emerald-700'
                  : (data.status_pks || data.statusPks || 'Draft') === 'Segera Berakhir'
                  ? 'bg-amber-100 text-amber-700'
                  : ((data.status_pks || data.statusPks || 'Draft') === 'Draft' || (data.status_pks || data.statusPks || 'Draft') === 'Draf')
                  ? 'bg-slate-100 text-slate-700'
                  : 'bg-rose-100 text-rose-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  (data.status_pks || data.statusPks || 'Draft') === 'Aktif'
                    ? 'bg-emerald-500'
                    : (data.status_pks || data.statusPks || 'Draft') === 'Segera Berakhir'
                    ? 'bg-amber-500'
                    : ((data.status_pks || data.statusPks || 'Draft') === 'Draft' || (data.status_pks || data.statusPks || 'Draft') === 'Draf')
                    ? 'bg-slate-500'
                    : 'bg-rose-500'
                }`} />
                {data.status_pks || data.statusPks || 'Draf'}
              </span>
              <span className={`inline-flex px-3 py-0.5 rounded-full text-[11px] font-extrabold items-center ${
                (data.status_persetujuan || data.statusPersetujuan || 'Draft') === 'Disetujui'
                  ? 'bg-emerald-100 text-emerald-700'
                  : ((data.status_persetujuan || data.statusPersetujuan || '').includes('Disetujui'))
                  ? 'bg-teal-100 text-teal-700'
                  : ((data.status_persetujuan || data.statusPersetujuan || '').includes('Revisi'))
                  ? 'bg-rose-100 text-rose-700'
                  : ((data.status_persetujuan || data.statusPersetujuan || '').includes('Pemeriksaan'))
                  ? 'bg-amber-100 text-amber-700'
                  : ((data.status_persetujuan || data.statusPersetujuan || '') === 'Menunggu Penyerahan')
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-slate-100 text-slate-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  (data.status_persetujuan || data.statusPersetujuan || 'Draft') === 'Disetujui'
                    ? 'bg-emerald-500'
                    : ((data.status_persetujuan || data.statusPersetujuan || '').includes('Disetujui'))
                    ? 'bg-teal-500'
                    : ((data.status_persetujuan || data.statusPersetujuan || '').includes('Revisi'))
                    ? 'bg-rose-500'
                    : ((data.status_persetujuan || data.statusPersetujuan || '').includes('Pemeriksaan'))
                    ? 'bg-amber-500'
                    : ((data.status_persetujuan || data.statusPersetujuan || '') === 'Menunggu Penyerahan')
                    ? 'bg-blue-500'
                    : 'bg-slate-500'
                }`} />
                {data.status_persetujuan || data.statusPersetujuan || 'Draf'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Action Perpanjang PKS untuk Petugas JR */}
            {canShowPerpanjang && (
              <button
                type="button"
                onClick={() => setRenewingPks(data)}
                className="px-4 py-2 bg-[#00529C] hover:bg-[#003E75] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Perpanjang PKS
              </button>
            )}

            {/* Action Edit untuk Petugas jika Revisi atau Draft */}
            {canShowEditDraf && onEditClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditClick(data);
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                Ubah Data PKS
              </button>
            )}

            {/* Action untuk Petugas Pembuat */}
            {canShowSiapDiserahkan && (
              <button
                type="button"
                disabled={loading}
                onClick={handleTandaiSiap}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                {loading ? 'Memproses...' : 'Tandai Siap Diserahkan'}
              </button>
            )}

            {/* Action untuk Pengelola/Kabag/Pimpinan: Menerima Berkas */}
            {isMyTurnToAccept && (
              <button
                type="button"
                onClick={handleSudahDiterima}
                className="px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer"
              >
                Sudah Diterima
              </button>
            )}

            {/* Action untuk Pengelola/Kabag/Pimpinan: Memutuskan */}
            {isMyTurnToDecide && (
              <>
                <button
                  type="button"
                  onClick={handleRevisi}
                  className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer"
                >
                  Revisi
                </button>
                <button
                  type="button"
                  onClick={handleSetuju}
                  className="px-4 py-2 bg-[#00529C] hover:bg-[#003E75] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                  Setujui
                </button>
              </>
            )}

            {/* Action Final untuk Pengelola */}
            {canShowDrafDisetujui && (
              <button
                type="button"
                onClick={handleDrafDisetujui}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Draf PKS Disetujui
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= SCROLLABLE BODY CONTENT ================= */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* ================= LEFT COLUMN (2 COLS MATCHING IMAGE 4) ================= */}
            <div className="lg:col-span-2 space-y-6">
              
                            {/* KOTAK STATUS PENGHENTIAN KERJA SAMA (JIKA TIDAK DILANJUTKAN) */}
              {(data.status_pks === 'Tidak Dilanjutkan' || data.statusPks === 'Tidak Dilanjutkan') && (
                <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3 shadow-md border border-slate-700">
                  <div className="flex items-center space-x-2 text-rose-400 font-extrabold text-xs uppercase tracking-wider">
                    <Ban className="w-4 h-4" />
                    <span>Status: Kerja Sama Tidak Dilanjutkan</span>
                  </div>
                  <div className="space-y-1 text-xs text-slate-300">
                    <p><strong className="text-white">Alasan:</strong> {data.alasan_penghentian || data.alasanPenghentian || '-'}</p>
                    <p><strong className="text-white">Tanggal Penghentian:</strong> {data.tanggal_penghentian || data.tanggalPenghentian || '-'}</p>
                  </div>
                  {(data.url_surat_penghentian || data.urlSuratPenghentian) && (
                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        type="button"
                        onClick={handlePreviewSuratPenghentian}
                        disabled={downloadingAction === 'preview-surat'}
                        className="inline-flex items-center px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1.5" />
                        {downloadingAction === 'preview-surat' ? 'Membuka...' : 'Pratinjau Surat'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSuratPenghentian}
                        disabled={downloadingAction === 'surat'}
                        className="inline-flex items-center px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                        {downloadingAction === 'surat' ? 'Mengunduh...' : 'Unduh Surat (.pdf)'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 1. INFORMASI PKS */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                  <FileText className="w-4 h-4 text-[#00529C]" />
                  <h3 className="text-xs font-extrabold text-slate-800">
                    Informasi PKS
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-y-3.5 gap-x-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">NOMOR PKS</p>
                    <p className="font-bold text-slate-900 text-xs mt-0.5">
                      {data.nomor_pks || data.nomorPKS || '-'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">BIDANG</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{data.bidang || '-'}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">JENIS PKS</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{data.jenis_pks || data.jenisPKS || '-'}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TGL MULAI</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{data.tanggal_mulai || data.tanggalMulai || '-'}</p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TGL BERAKHIR</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{data.tanggal_berakhir || data.tanggalBerakhir || '-'}</p>
                  </div>
                  
                  <div className="col-span-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RINGKASAN PKS</p>
                    <p className="font-semibold text-slate-800 mt-0.5 whitespace-pre-wrap">{data.ringkasan_pks || '-'}</p>
                  </div>
                </div>
              </div>

              {/* 2. DATA DOKUMEN PKS (MITRA) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                  <Building2 className="w-4 h-4 text-[#00529C]" />
                  <h3 className="text-xs font-extrabold text-slate-800">
                    Data Mitra
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-y-3.5 gap-x-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">NAMA MITRA / INSTANSI</p>
                    <p className="font-extrabold text-slate-900 text-xs mt-0.5">
                      {data.mitra?.nama_mitra || '-'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">NOMOR TELEPON</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {data.mitra?.no_hp_pengelola || data.nomorTelepon || data.mitra?.kontak || '-'}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ALAMAT INSTANSI</p>
                    <p className="font-medium text-slate-700 mt-0.5 leading-relaxed">
                      {data.mitra?.alamat_mitra || data.alamat || data.mitra?.alamat || '-'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">PENANGGUNG JAWAB</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {data.mitra?.nama_pengelola || data.penanggungJawab || '-'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">EMAIL</p>
                    <p className="font-semibold text-blue-600 mt-0.5">
                      {data.mitra?.email_pengelola || data.email || '-'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. DOKUMEN DRAFT & FINAL */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Left Card: Dokumen Draf */}
                <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
                    <FileText className="w-4 h-4 text-[#00529C]" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Dokumen Draf</h4>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#00529C] flex items-center justify-center font-bold shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-xs truncate">Draf_PKS.docx</p>
                      <p className="text-[10px] text-slate-400">Dokumen sistem</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingAction === 'draft'}
                    onClick={handleDownloadDraft}
                    className="w-full px-3 py-1.5 border border-blue-200 text-blue-700 font-bold rounded-xl hover:bg-blue-50 text-xs flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" /> {downloadingAction === 'draft' ? 'Mengunduh...' : 'Unduh Draf (.docx)'}
                  </button>
                </div>

                {/* Right Card: Dokumen PKS Final */}
                {(data.url_berkas || '').startsWith('pks_finals/') ? (
                  <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-5 flex flex-col justify-between space-y-4">
                    <div className="flex items-center space-x-2 border-b border-emerald-200/70 pb-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">Dokumen PKS Final</h4>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-emerald-950 text-xs truncate">Dokumen_Final_PKS.pdf</p>
                        <p className="text-[10px] text-emerald-700">Dokumen bertanda tangan basah</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={downloadingAction === 'final'}
                        onClick={handleDownloadFinal}
                        className="w-full px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5 mr-1" /> {downloadingAction === 'final' ? 'Mengunduh...' : 'Unduh Dokumen Final'}
                      </button>
                      {canShowUploadFinal && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => setIsUploadModalOpen(true)}
                          className="w-full px-3 py-1.5 border border-emerald-300 text-emerald-800 font-semibold rounded-xl hover:bg-emerald-100/70 text-[11px] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5 mr-1" /> Unggah Ulang Berkas Final
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#FFF9EE] rounded-2xl border border-[#FDE68A] p-5 flex flex-col items-center justify-center text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <h4 className="text-xs font-bold text-amber-900">Dokumen PKS Final</h4>
                    <p className="text-[11px] text-amber-700 font-medium max-w-xs leading-snug">
                      Dokumen PKS final yang ditandatangani belum diunggah.
                    </p>
                    {canShowUploadFinal ? (
                      <button
                        type="button"
                        onClick={() => setIsUploadModalOpen(true)}
                        className="mt-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center"
                      >
                        <Upload className="w-4 h-4 mr-1.5" />
                        Unggah Dokumen Final
                      </button>
                    ) : (
                      <p className="text-[10px] text-amber-800/80 pt-1 italic">
                        Menunggu Pengelola PKS mengunggah dokumen akhir.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 4. RIWAYAT ADENDUM (MATCHING IMAGE 4) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-[#00529C]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Riwayat Adendum
                    </h3>
                    <span className="text-[10px] font-extrabold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      TOTAL <span className="font-extrabold">{displayAdendum.length} Adendum</span>
                    </span>
                  </div>

                  {canShowTambahAdendum && (
                    <button
                      type="button"
                      onClick={() => {
                        if (data?.status_pks === 'Aktif' || data?.statusPks === 'Aktif') {
                          setIsAddendumModalOpen(true);
                        } else {
                          showDialog('info', 'Akses Ditolak', 'Adendum hanya dapat dibuat untuk PKS yang berstatus Aktif.');
                        }
                      }}
                      disabled={data?.status_pks !== 'Aktif' && data?.statusPks !== 'Aktif'}
                      className={`inline-flex items-center px-3.5 py-2 text-xs font-bold rounded-xl shadow-xs ${
                        (data?.status_pks === 'Aktif' || data?.statusPks === 'Aktif')
                          ? 'bg-[#0F2238] hover:bg-[#0A1828] text-white cursor-pointer'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Tambah Adendum
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-[#EBF3FA] border-b border-slate-100 text-slate-700 uppercase font-extrabold text-[10px]">
                      <tr>
                        <th className="px-3 py-2.5">NOMOR</th>
                        <th className="px-3 py-2.5">TANGGAL</th>
                        <th className="px-3 py-2.5">RUANG LINGKUP PERUBAHAN</th>
                        <th className="px-3 py-2.5">STATUS</th>
                        <th className="px-3 py-2.5 text-center">AKSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayAdendum && displayAdendum.length > 0 ? (
                        displayAdendum.map((ad, idx) => {
                          const statusP = (ad.statusPersetujuan || ad.status_persetujuan || '').toLowerCase();
                          const statusA = (ad.status_adendum || ad.statusAdendum || ad.status || '').toLowerCase();
                          const isApprovedOrActive = (statusP.includes('disetujui') || statusA === 'aktif') && !statusP.includes('draft') && !statusP.includes('draf');
                          const displayNomor = isApprovedOrActive && ad.nomorAdendum ? ad.nomorAdendum : '-';

                          return (
                            <tr key={ad.adendumId || ad.id || idx} className="hover:bg-slate-50/70 font-medium">
                              <td className="px-3 py-3 font-bold text-slate-900">
                                {displayNomor}
                              </td>
                              <td className="px-3 py-3 text-[11px] whitespace-nowrap text-slate-600 font-semibold">
                                {formatTanggalIndonesia(ad.tanggal_mulai || ad.tanggalMulai)}
                              </td>
                              <td className="px-3 py-3 max-w-xs text-slate-800 font-semibold">
                                {ad.ruang_lingkup || ad.ruangLingkupPerubahan || '-'}
                              </td>
                              <td className="px-3 py-3 whitespace-nowrap">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                  (ad.statusPersetujuan || ad.status || 'Draft') === 'Selesai'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : ((ad.statusPersetujuan || ad.status || '').includes('Disetujui'))
                                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                                    : ((ad.statusPersetujuan || ad.status || '').includes('Revisi'))
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : ((ad.statusPersetujuan || ad.status || '').includes('Pemeriksaan'))
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : ((ad.statusPersetujuan || ad.status || '') === 'Menunggu Penyerahan')
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}>
                                  {(ad.statusPersetujuan || ad.status || 'Draft') === 'Draft' ? 'Draf' : (ad.statusPersetujuan || ad.status || 'Draf')}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setViewingAdendum(ad)}
                                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                                >
                                  Detail
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="5" className="px-3 py-6 text-center text-slate-400 font-medium">
                            Belum ada adendum.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* ================= RIGHT COLUMN (1 COL MATCHING IMAGE 4) ================= */}
            <div className="space-y-6">
              
              {/* INFORMASI SISTEM */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                  <Info className="w-4 h-4 text-[#00529C]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Informasi Sistem
                  </h3>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dibuat Oleh</p>
                      <p className="font-bold text-slate-900 mt-0.5">{creatorName}</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tanggal Dibuat</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {formatTanggalWaktuIndonesia(data.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Terakhir Diperbarui</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {data.updated_at && data.created_at && Math.abs(new Date(data.updated_at) - new Date(data.created_at)) > 5000
                          ? formatTanggalWaktuIndonesia(data.updated_at)
                          : '-'}
                      </p>
                    </div>
                  </div>

                  {/* Inner Callout Box for Catatan Internal / Revisi */}
                  {(data.catatan_revisi || data.catatan_internal || data.catatanInternal) ? (
                    <div className={`p-3.5 rounded-xl border text-xs space-y-1 ${data.catatan_revisi ? 'bg-rose-50 border-rose-200' : 'bg-[#EEF4FF] border-blue-100/80'}`}>
                      <p className={`text-[10px] font-bold ${data.catatan_revisi ? 'text-rose-600' : 'text-slate-500'}`}>
                        {data.catatan_revisi ? 'Catatan Revisi:' : 'Catatan Internal:'}
                      </p>
                      <p className={`font-medium italic ${data.catatan_revisi ? 'text-rose-800' : 'text-slate-800'}`}>
                        "{data.catatan_revisi || data.catatan_internal || data.catatanInternal}"
                      </p>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-[#EEF4FF] border border-blue-100/80 text-xs space-y-1">
                      <p className="text-[10px] font-bold text-slate-500">Catatan Internal:</p>
                      <p className="text-slate-800 font-medium italic">
                        "Tidak ada catatan"
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* RIWAYAT PERSETUJUAN (MATCHING IMAGE 4 TIMELINE) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                  <ShieldCheck className="w-4 h-4 text-[#00529C]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Riwayat Persetujuan
                  </h3>
                </div>

                <div className="relative border-l-2 border-slate-200 ml-3.5 space-y-5 py-1 text-xs max-h-[280px] overflow-y-auto pr-2">
                  {/* 1. Draf Dibuat */}
                  <div className="ml-5 relative bg-white p-3.5 rounded-xl border border-slate-200">
                    <span className="absolute -left-[27px] top-4 w-3.5 h-3.5 rounded-full bg-[#00529C] ring-4 ring-blue-100" />
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-slate-900">Draf Dibuat</p>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {formatTanggalWaktuIndonesia(data.created_at)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">Oleh: {creatorName}</p>
                  </div>

                  {/* 2. Dynamic Riwayat */}
                  {data.riwayat_persetujuan && data.riwayat_persetujuan.length > 0 && (
                    data.riwayat_persetujuan.map((riwayat, idx) => (
                      <div key={idx} className="ml-5 relative bg-white p-3.5 rounded-xl border border-slate-200">
                        <span className={`absolute -left-[27px] top-4 w-3.5 h-3.5 rounded-full ring-4 ${
                          (riwayat.status_aksi || '').includes('Revisi') ? 'bg-rose-500 ring-rose-100' : 'bg-[#00529C] ring-blue-100'
                        }`} />
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-slate-900">{riwayat.status_aksi || riwayat.judul || '-'}</p>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {riwayat.created_at ? formatTanggalWaktuIndonesia(riwayat.created_at) : (riwayat.tanggal || '-')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">Oleh: {riwayat.user?.nama || riwayat.aktor || '-'}</p>
                        {riwayat.catatan && (
                          <p className="text-[11px] text-slate-500 italic mt-1 font-mono">"{riwayat.catatan}"</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= FOOTER ACTIONS (MATCHING IMAGE 4) ================= */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end shrink-0 bg-white z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            Tutup
          </button>
        </div>

        {/* ================= MODAL ADENDUM INTERAKTIF ================= */}
        {isAddendumModalOpen && (
          <ModalTambahAdendum
            isOpen={isAddendumModalOpen}
            pksId={pksId}
            pksInitialData={data}
            onClose={() => setIsAddendumModalOpen(false)}
            onSuccess={(newAd) => {
              setAdendumList((prev) => [newAd, ...prev]);
            }}
          />
        )}

        {viewingAdendum && (
          <ModalDetailAdendum
            isOpen={!!viewingAdendum}
            adendumData={viewingAdendum}
            onClose={() => setViewingAdendum(null)}
            onEditClick={(adData) => setEditingAdendum(adData)}
            onDeleteClick={(adData) => setDeletingAdendum(adData)}
            onSuccess={(updatedAd) => {
              const targetId = updatedAd?.adendum_id || updatedAd?.adendumId || updatedAd?.id;
              if (targetId) {
                setAdendumList((prev) =>
                  prev.map((a) => {
                    const aId = a?.adendum_id || a?.adendumId || a?.id;
                    return (aId && String(aId) === String(targetId)) ? { ...a, ...updatedAd } : a;
                  })
                );
              }
            }}
          />
        )}

        {editingAdendum && (
          <ModalUbahAdendum
            isOpen={!!editingAdendum}
            adendumId={typeof editingAdendum === 'object' ? (editingAdendum.adendumId || editingAdendum.id) : editingAdendum}
            adendumData={typeof editingAdendum === 'object' ? editingAdendum : null}
            pksData={data}
            onClose={() => setEditingAdendum(null)}
            onSuccess={(updatedAd) => {
              const targetId = updatedAd?.adendum_id || updatedAd?.adendumId || updatedAd?.id;
              if (targetId) {
                setAdendumList((prev) =>
                  prev.map((a) => {
                    const aId = a?.adendum_id || a?.adendumId || a?.id;
                    return (aId && String(aId) === String(targetId)) ? { ...a, ...updatedAd } : a;
                  })
                );
              }
            }}
          />
        )}

        {deletingAdendum && (
          <ModalHapusAdendum
            isOpen={!!deletingAdendum}
            adendumData={deletingAdendum}
            onClose={() => setDeletingAdendum(null)}
            onSuccess={(deletedId) => {
              setAdendumList((prev) => prev.filter((a) => a.adendumId !== deletedId));
            }}
          />
        )}
      </div>

      {/* ================= PROFESSIONAL CUSTOM DIALOG ================= */}
      {dialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-full mb-4 mx-auto bg-slate-50 text-slate-600">
                {dialog.type === 'confirm' ? (
                  <AlertTriangle className="w-6 h-6 text-amber-500" />
                ) : (
                  <Info className="w-6 h-6 text-blue-500" />
                )}
              </div>
              <h3 className="text-center text-base font-extrabold text-slate-900 mb-2">
                {dialog.title}
              </h3>
              <p className="text-center text-sm text-slate-600 font-medium leading-relaxed mb-4">
                {dialog.message}
              </p>
              
              {dialog.type === 'prompt' && (
                <textarea
                  autoFocus
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00529C] focus:border-transparent transition-all shadow-xs min-h-[100px]"
                  placeholder="Ketik catatan di sini..."
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                />
              )}
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              {(dialog.type === 'confirm' || dialog.type === 'prompt') && (
                <button
                  type="button"
                  onClick={closeDialog}
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (dialog.onConfirm) {
                    if (dialog.type === 'prompt' && (!promptValue || promptValue.trim() === '')) {
                      // Jangan lanjut jika kosong
                      return;
                    }
                    dialog.onConfirm(promptValue);
                  } else {
                    closeDialog();
                  }
                }}
                disabled={dialog.type === 'prompt' && (!promptValue || promptValue.trim() === '')}
                className={`px-5 py-2 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  (dialog.type === 'confirm' || dialog.type === 'prompt') ? 'bg-[#00529C] hover:bg-[#003E75]' : 'bg-[#00529C] hover:bg-[#003E75] w-full'
                }`}
              >
                {(dialog.type === 'confirm' || dialog.type === 'prompt') ? 'Ya, Lanjutkan' : 'Mengerti'}
              </button>
            </div>
          </div>
        </div>
      )}
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSubmit={handleUploadFinalSubmit}
        title="Unggah Dokumen Final PKS (PDF)"
        description="Unggah dokumen scan hasil tanda tangan basah (format PDF maks. 10MB) untuk melengkapi berkas PKS."
        accept=".pdf"
        maxMB={10}
      />
      <ModalTambahPks
        isOpen={Boolean(renewingPks)}
        renewFromPks={renewingPks}
        onClose={() => setRenewingPks(null)}
        onSuccess={() => {
          setRenewingPks(null);
          if (onSuccess) onSuccess();
          onClose();
        }}
      />
    </div>
  );
};

export default ModalDetailPks;
