import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Upload, FileText, Plus, Trash2, CheckCircle2, Clock, Edit3, Power } from 'lucide-react';
import { ModalPerbaruiTemplate } from './ModalPerbaruiTemplate';
import { useToast } from '../../context/ToastContext';
import { formatTanggalIndonesia } from '../../utils/dateHelper';

export const TemplateListPage = () => {
  const { user } = useAuth();
  const { showToast, confirm } = useToast();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const userRole = user?.role?.toLowerCase() || '';
  const isPengelola = userRole === 'pengelola_pks' || userRole === 'pengelola';
  const myBidang = user?.bidang || 'Pelayanan';

  const normalizeBidangKey = (bidangName) => {
    const b = (bidangName || '').toLowerCase();
    if (b.includes('sw') || b.includes('sumbangan')) return 'SW';
    if (b.includes('iw') || b.includes('iuran')) return 'IW';
    return 'Pelayanan';
  };

  const defaultJenisPks = (bidangName) => {
    const key = normalizeBidangKey(bidangName);
    if (key === 'SW') return 'Sumbangan Wajib Dana Kecelakaan Lalu Lintas Jalan (SWDKLLJ)';
    if (key === 'IW') return 'Angkutan Sewa Khusus';
    return 'Pelayanan Kesehatan';
  };

  const [formData, setFormData] = useState({
    nama_template: '',
    kategori_template: 'PKS',
    bidang: isPengelola ? myBidang : 'Pelayanan',
    jenis_pks: defaultJenisPks(isPengelola ? myBidang : 'Pelayanan'),
    file: null
  });

  // Sinkronkan bidang form jika user berubah/dimuat
  useEffect(() => {
    if (isPengelola && myBidang) {
      setFormData(prev => ({
        ...prev,
        bidang: myBidang,
        jenis_pks: defaultJenisPks(myBidang)
      }));
    }
  }, [user]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('pks_token');
      const res = await fetch('/api/pks-templates', {
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        setTemplates([]);
        return;
      }
      const data = await res.json();
      let validData = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
      
      if (userRole === 'pengelola_pks' || userRole === 'pengelola') {
        validData = validData.filter(item => {
          const docBidang = (item.bidang || '').toLowerCase();
          const currentBidang = (user?.bidang || '').toLowerCase();
          return !currentBidang || docBidang === currentBidang;
        });
      }
      
      setTemplates(validData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.file) {
      return showToast('warning', 'Silakan pilih berkas dokumen template (.docx)', 'Berkas Diperlukan');
    }

    const form = new FormData();
    form.append('nama_template', formData.nama_template);
    form.append('kategori_template', formData.kategori_template);
    form.append('bidang', formData.bidang);
    form.append('jenis_pks', formData.jenis_pks);
    form.append('file_template', formData.file);
    const userId = user?.pengguna_id || user?.penggunaId;
    if (userId) {
      form.append('pengguna_id', userId);
      form.append('penggunaId', userId);
    }

    try {
      let token = localStorage.getItem('pks_token');
      const res = await fetch('/api/pks-templates', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: form
      });
      if (res.ok) {
        setShowModal(false);
        setFormData({
          nama_template: '',
          kategori_template: 'PKS',
          bidang: isPengelola ? myBidang : 'Pelayanan',
          jenis_pks: defaultJenisPks(isPengelola ? myBidang : 'Pelayanan'),
          file: null
        });
        showToast('success', 'Template dokumen baru berhasil diunggah.', 'Berhasil');
        fetchTemplates();
      } else {
        showToast('error', 'Gagal mengunggah template.', 'Gagal');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Terjadi kesalahan jaringan saat mengunggah template.', 'Kesalahan Jaringan');
    }
  };

  const handleToggleStatus = async (template) => {
    const newStatus = template.status_template === 'Aktif' ? 'Tidak Aktif' : 'Aktif';
    const isOk = await confirm({
      title: 'Ubah Status Template',
      message: `Apakah Anda yakin ingin mengubah status template "${template.nama_template}" menjadi ${newStatus}?`,
      confirmText: 'Ya, Ubah Status',
      cancelText: 'Batal',
      type: newStatus === 'Aktif' ? 'confirm' : 'warning',
    });
    if (!isOk) return;
    
    try {
      const form = new FormData();
      form.append('_method', 'PUT');
      form.append('status_template', newStatus);

      let token = localStorage.getItem('pks_token');
      const templateId = template.template_id || template.templateId;
      const res = await fetch(`/api/pks-templates/${templateId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: form
      });
      if (res.ok) {
        showToast('success', `Status template berhasil diubah menjadi ${newStatus}.`, 'Status Diperbarui');
        fetchTemplates();
      } else {
        showToast('error', 'Gagal mengubah status template.', 'Gagal');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Terjadi kesalahan jaringan.', 'Kesalahan Jaringan');
    }
  };
  
  const canManage = ['pengelola_pks', 'pengelola', 'admin_utama', 'admin'].includes(user?.role?.toLowerCase());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-xl font-bold text-slate-900">Master Template PKS</h1>
            {isPengelola && (
              <span className="px-2.5 py-0.5 text-xs font-bold bg-blue-50 text-[#00529C] border border-blue-200 rounded-full">
                Bidang {myBidang}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isPengelola 
              ? `Kelola format dokumen .docx standar khusus bidang ${myBidang} untuk pembuatan draf otomatis.` 
              : 'Kelola format dokumen .docx standar untuk seluruh bidang dalam pembuatan draf otomatis.'}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2.5 bg-[#00529C] hover:bg-[#003E75] text-white text-xs font-semibold rounded-xl"
        >
          <Upload className="w-4 h-4 mr-1.5" />
          Unggah Template Baru
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-xs text-slate-500 p-8 col-span-full text-center">Memuat data template...</p>
        ) : templates.filter(t => t.kategori_template === 'PKS').length === 0 ? (
          <p className="text-xs text-slate-400 p-8 col-span-full text-center">Belum ada template PKS yang diunggah.</p>
        ) : (
          templates.filter(t => t.kategori_template === 'PKS').map(t => (
            <div key={t.template_id || t.templateId} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#00529C] flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${t.status_template === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {t.status_template}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900">{t.nama_template}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Bidang: <strong>{t.bidang}</strong> • Jenis: <strong>{t.jenis_pks}</strong><br />
                  Versi: <strong>{t.versi_template || '1.0'}</strong>
                </p>
                <div className="flex flex-col space-y-1 mt-3">
                  <div className="flex items-center text-[10px] text-slate-400">
                    <Clock className="w-3 h-3 mr-1" />
                    Dibuat: {formatTanggalIndonesia(t.created_at)}
                  </div>
                  <div className="flex items-center text-[10px] text-slate-400">
                    <Clock className="w-3 h-3 mr-1 text-blue-400" />
                    Diperbarui: {t.updated_at === t.created_at ? '-' : formatTanggalIndonesia(t.updated_at)}
                  </div>
                </div>
              </div>
              
              {canManage && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end space-x-2">
                  <button 
                    onClick={() => setEditingTemplate(t)} 
                    className="text-amber-500 hover:text-amber-700 p-1.5 rounded-lg hover:bg-amber-50 cursor-pointer transition-colors"
                    title="Ubah/Perbarui Template"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleToggleStatus(t)} 
                    className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                      t.status_template === 'Aktif'
                        ? 'text-rose-500 hover:text-rose-700 hover:bg-rose-50'
                        : 'text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50'
                    }`}
                    title={t.status_template === 'Aktif' ? 'Nonaktifkan Template' : 'Aktifkan Template'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center mt-10 mb-6">
        <span className="text-xs font-semibold text-slate-400 mr-4">Adendum PKS</span>
        <div className="flex-1 h-px bg-slate-200"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-xs text-slate-500 p-8 col-span-full text-center">Memuat data template...</p>
        ) : templates.filter(t => t.kategori_template === 'Adendum').length === 0 ? (
          <p className="text-xs text-slate-400 p-8 col-span-full text-center">Belum ada template Adendum yang diunggah.</p>
        ) : (
          templates.filter(t => t.kategori_template === 'Adendum').map(t => (
            <div key={t.template_id || t.templateId} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#00529C] flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${t.status_template === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {t.status_template}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900">{t.nama_template}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Bidang: <strong>{t.bidang}</strong> • Jenis: <strong>{t.jenis_pks}</strong><br />
                  Versi: <strong>{t.versi_template || '1.0'}</strong>
                </p>
                <div className="flex flex-col space-y-1 mt-3">
                  <div className="flex items-center text-[10px] text-slate-400">
                    <Clock className="w-3 h-3 mr-1" />
                    Dibuat: {formatTanggalIndonesia(t.created_at)}
                  </div>
                  <div className="flex items-center text-[10px] text-slate-400">
                    <Clock className="w-3 h-3 mr-1 text-blue-400" />
                    Diperbarui: {t.updated_at === t.created_at ? '-' : formatTanggalIndonesia(t.updated_at)}
                  </div>
                </div>
              </div>
              
              {canManage && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end space-x-2">
                  <button 
                    onClick={() => setEditingTemplate(t)} 
                    className="text-amber-500 hover:text-amber-700 p-1.5 rounded-lg hover:bg-amber-50 cursor-pointer transition-colors"
                    title="Ubah/Perbarui Template"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleToggleStatus(t)} 
                    className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                      t.status_template === 'Aktif'
                        ? 'text-rose-500 hover:text-rose-700 hover:bg-rose-50'
                        : 'text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50'
                    }`}
                    title={t.status_template === 'Aktif' ? 'Nonaktifkan Template' : 'Aktifkan Template'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-800">Unggah Template PKS</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 text-xl font-medium leading-none cursor-pointer">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kategori Template</label>
                <div className="flex items-center space-x-4 mb-2">
                  <label className="flex items-center cursor-pointer">
                    <input type="radio" name="kategori_template" value="PKS" checked={formData.kategori_template === 'PKS'} onChange={e => setFormData({...formData, kategori_template: e.target.value})} className="mr-2 cursor-pointer w-4 h-4 text-blue-600 focus:ring-blue-500" />
                    <span className="text-xs font-medium text-slate-700">PKS Utama</span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input type="radio" name="kategori_template" value="Adendum" checked={formData.kategori_template === 'Adendum'} onChange={e => setFormData({...formData, kategori_template: e.target.value})} className="mr-2 cursor-pointer w-4 h-4 text-blue-600 focus:ring-blue-500" />
                    <span className="text-xs font-medium text-slate-700">Adendum PKS</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Template</label>
                <input required type="text" value={formData.nama_template} onChange={e => setFormData({...formData, nama_template: e.target.value})} placeholder="Contoh: Template PKS Pelayanan RS v2" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Bidang PKS {isPengelola && <span className="text-[10px] text-blue-600 font-normal">(Sesuai Hak Akses)</span>}
                  </label>
                  {isPengelola ? (
                    <div className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold cursor-not-allowed flex items-center justify-between">
                      <span>{formData.bidang}</span>
                      <span className="text-[10px] bg-blue-100 text-[#00529C] px-2 py-0.5 rounded-full font-bold">Terkunci</span>
                    </div>
                  ) : (
                    <select 
                      value={formData.bidang} 
                      onChange={e => setFormData({
                        ...formData, 
                        bidang: e.target.value, 
                        jenis_pks: defaultJenisPks(e.target.value)
                      })} 
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Pelayanan">Pelayanan</option>
                      <option value="SW">Sumbangan Wajib (SW)</option>
                      <option value="IW">Iuran Wajib (IW)</option>
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jenis PKS</label>
                  <select value={formData.jenis_pks} onChange={e => setFormData({...formData, jenis_pks: e.target.value})} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {normalizeBidangKey(formData.bidang) === 'SW' && (
                      <option value="Sumbangan Wajib Dana Kecelakaan Lalu Lintas Jalan (SWDKLLJ)">Sumbangan Wajib Dana Kecelakaan Lalu Lintas Jalan (SWDKLLJ)</option>
                    )}
                    {normalizeBidangKey(formData.bidang) === 'IW' && (
                      <>
                        <option value="Angkutan Sewa Khusus">Angkutan Sewa Khusus</option>
                        <option value="IWKBU">IWKBU</option>
                        <option value="IWKL Borongan">IWKL Borongan</option>
                        <option value="IWKL Kupon">IWKL Kupon</option>
                        <option value="IWKL Manifest">IWKL Manifest</option>
                      </>
                    )}
                    {normalizeBidangKey(formData.bidang) === 'Pelayanan' && (
                      <option value="Pelayanan Kesehatan">Pelayanan Kesehatan</option>
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">File Template (.docx)</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-xl hover:border-blue-500 bg-slate-50 transition-colors">
                  <div className="space-y-1 text-center">
                    <FileText className="mx-auto h-8 w-8 text-slate-400" />
                    <div className="flex text-xs text-slate-600 mt-2">
                      <label className="relative cursor-pointer rounded-md font-medium text-[#00529C] hover:text-blue-700 focus-within:outline-none">
                        <span>Pilih file .docx</span>
                        <input required type="file" className="sr-only" accept=".docx,.doc" onChange={e => setFormData({...formData, file: e.target.files[0]})} />
                      </label>
                    </div>
                    {formData.file && <p className="text-[10px] text-emerald-600 font-medium">{formData.file.name}</p>}
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <button type="submit" className="w-full py-2.5 bg-[#00529C] text-white text-xs font-bold rounded-xl shadow-md hover:bg-[#003E75] transition-colors cursor-pointer">
                  Unggah & Aktifkan Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Modal Perbarui Template */}
      {editingTemplate && (
        <ModalPerbaruiTemplate
          isOpen={!!editingTemplate}
          templateData={editingTemplate}
          onClose={() => setEditingTemplate(null)}
          onSuccess={() => {
            setEditingTemplate(null);
            fetchTemplates();
          }}
        />
      )}

    </div>
  );
};
