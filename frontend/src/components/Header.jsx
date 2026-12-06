import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Search, Bell, FileText, Building2, CheckCheck, ArrowRight, X, Clock, UserCheck, AlertTriangle, KeyRound, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ModalProfile } from './ModalProfile';
import { pksService } from '../services/pksService';
import { mitraService } from '../services/mitraService';
import { formatTanggalIndonesia } from '../utils/dateHelper';

export const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  // Search & Dropdown States
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPasswordReminderDismissed, setIsPasswordReminderDismissed] = useState(false);
  const [pksPool, setPksPool] = useState([]);
  const [mitraPool, setMitraPool] = useState([]);

  const searchRef = useRef(null);
  const notifRef = useRef(null);

  const roleLabels = {
    petugas_jr: 'PETUGAS JR',
    pengelola_pks: 'PENGELOLA PKS',
    kabag: 'KEPALA BAGIAN (KABAG)',
    pimpinan: 'PIMPINAN KANWIL',
    admin_utama: 'ADMINISTRATOR UTAMA',
  };

  // Click Outside Listener
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setIsSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load searchable PKS & Mitra pool
  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      pksService.getPksList({ per_page: 200 }).catch(() => null),
      mitraService.getMitraList().catch(() => null),
    ]).then(([pksRes, mitraRes]) => {
      if (!active) return;
      if (pksRes?.success) {
        const list = Array.isArray(pksRes.data) ? pksRes.data : (Array.isArray(pksRes.data?.data) ? pksRes.data.data : []);
        setPksPool(list.map(p => ({
          id: p.pksId || p.pks_id || p.id,
          nomor: p.nomor_pks || p.nomorPKS || 'Draf PKS',
          mitra: p.mitra?.nama_mitra || p.mitra?.namaPerusahaan || p.perusahaan || '-',
          bidang: p.bidang || '-',
        })));
      }
      if (mitraRes?.success && Array.isArray(mitraRes.data)) {
        setMitraPool(mitraRes.data.map(m => ({
          id: m.mitraId || m.mitra_id || m.id,
          nama: m.nama_mitra || m.namaPerusahaan || '-',
          jenis: m.bidang || m.jenisMitra || 'Mitra',
          status: m.status_mitra || m.status || 'Aktif',
        })));
      }
    });
    return () => { active = false; };
  }, [user]);

  // Filter Search Items
  const filteredPks = searchQuery.trim()
    ? pksPool.filter(
        (item) =>
          item.nomor.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.mitra.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 6)
    : [];

  const filteredMitra = searchQuery.trim()
    ? mitraPool.filter((item) =>
        item.nama.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 6)
    : [];

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setIsSearchOpen(false);
      navigate(`/pks?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleMarkAllRead = () => {
    markAllAsRead();
  };

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between font-sans sticky top-0 z-40 shadow-2xs">
      
      {/* 1. Global Quick Search Input Bar */}
      <div ref={searchRef} className="relative w-80 max-w-full">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsSearchOpen(true);
          }}
          onFocus={() => setIsSearchOpen(true)}
          onKeyDown={handleSearchSubmit}
          placeholder="Cari nomor PKS atau instansi..."
          className="w-full bg-[#F1F5F9] text-xs text-slate-700 pl-9 pr-8 py-2 rounded-xl border border-transparent focus:bg-white focus:border-blue-500/40 outline-none focus:ring-2 focus:ring-blue-500/10 transition-all font-medium placeholder:text-slate-400"
        />

        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Dropdown Floating Quick Search Results */}
        {isSearchOpen && searchQuery.trim() && (
          <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-50 animate-in fade-in duration-150 text-xs">
            <div className="p-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                Hasil Pencarian
              </span>
              <span className="text-[10px] text-slate-400 font-medium">Tekan Enter untuk cari</span>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              
              {/* PKS Matches */}
              {filteredPks.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-extrabold text-blue-600 uppercase tracking-wider">
                    Dokumen PKS
                  </p>
                  {filteredPks.map((pks) => (
                    <div
                      key={pks.id}
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchQuery('');
                        navigate('/pks');
                      }}
                      className="p-2 rounded-xl hover:bg-blue-50/60 cursor-pointer transition-colors flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2.5">
                        <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        <div>
                          <p className="font-extrabold text-slate-900 text-xs">{pks.nomor}</p>
                          <p className="text-[11px] text-slate-500 font-medium">{pks.mitra}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                        {pks.bidang}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Mitra Matches */}
              {filteredMitra.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider">
                    Data Mitra
                  </p>
                  {filteredMitra.map((mitra) => (
                    <div
                      key={mitra.id}
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchQuery('');
                        navigate('/mitra');
                      }}
                      className="p-2 rounded-xl hover:bg-emerald-50/60 cursor-pointer transition-colors flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2.5">
                        <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-extrabold text-slate-900 text-xs">{mitra.nama}</p>
                          <p className="text-[11px] text-slate-500 font-medium">{mitra.jenis}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {mitra.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty Results Case */}
              {filteredPks.length === 0 && filteredMitra.length === 0 && (
                <div className="p-6 text-center text-slate-400 space-y-1">
                  <Search className="w-6 h-6 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-600 text-xs">Tidak ada hasil untuk "{searchQuery}"</p>
                  <p className="text-[11px]">Coba cari dengan nomor PKS atau kata kunci lain.</p>
                </div>
              )}
            </div>

            {/* Footer Direct Action */}
            <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(false);
                  navigate(`/pks?search=${encodeURIComponent(searchQuery)}`);
                }}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center justify-center mx-auto cursor-pointer"
              >
                Lihat Semua Hasil Pencarian <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Right User Control Bar & Notification Popover */}
      <div className="flex items-center space-x-4">
        
        {/* Notification Bell Icon & Popover Container */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setIsNotifOpen((prev) => !prev)}
            className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            title="Notifikasi"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full bg-rose-500 text-white font-extrabold text-[9px] shadow-xs border-2 border-white animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notification Quick Popover Dropdown */}
          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden z-50 animate-in fade-in duration-150 text-xs">
              
              {/* Header Popover */}
              <div className="p-4 bg-[#001D38] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-blue-300" />
                  <h3 className="font-extrabold text-xs">Notifikasi Terbaru</h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500 text-white">
                      {unreadCount} Baru
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-semibold text-blue-200 hover:text-white flex items-center cursor-pointer transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5 mr-1" /> Tandai Dibaca
                </button>
              </div>

              {/* List Notifications */}
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Tidak ada notifikasi baru
                  </div>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markAsRead(n.id);
                        setIsNotifOpen(false);
                        navigate(n.actionUrl || '/notifications');
                      }}
                      className="p-3.5 hover:bg-blue-50/50 cursor-pointer transition-colors flex items-start space-x-3"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold shrink-0 mt-0.5 ${
                        n.color === 'rose'
                          ? 'bg-rose-100 text-rose-600'
                          : n.color === 'amber'
                          ? 'bg-amber-100 text-amber-600'
                          : n.color === 'emerald'
                          ? 'bg-emerald-100 text-emerald-600'
                          : 'bg-blue-100 text-blue-600'
                      }`}>
                        <Bell className="w-4 h-4" />
                      </div>

                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            {n.type}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {formatTanggalIndonesia(n.timestamp)}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">{n.title}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer View All Notifications Link */}
              <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
                <Link
                  to="/notifications"
                  onClick={() => setIsNotifOpen(false)}
                  className="text-xs font-bold text-[#00529C] hover:text-blue-800 flex items-center justify-center cursor-pointer"
                >
                  Lihat Semua Notifikasi <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-slate-200" />

        {/* User Profile Card (Clickable to open Edit Profile & Ganti Sandi) */}
        <button
          type="button"
          onClick={() => setIsProfileModalOpen(true)}
          title="Klik untuk Pengaturan Akun / Ganti Kata Sandi"
          className="flex items-center space-x-3 p-1.5 -mr-1.5 rounded-2xl hover:bg-slate-50 transition-all cursor-pointer group text-left"
        >
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-900 group-hover:text-[#00529C] transition-colors leading-tight">
              {user?.nama || 'Pengguna'}
            </p>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
              {roleLabels[user?.role] || user?.role?.replace('_', ' ') || 'PETUGAS JR'}
            </p>
          </div>
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-[#0F2238] group-hover:bg-[#00529C] text-white flex items-center justify-center font-bold text-xs ring-2 ring-slate-100 shrink-0 uppercase shadow-2xs transition-colors">
              {user?.nama ? user.nama.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white flex items-center justify-center shadow-xs">
              <KeyRound className="w-2 h-2 text-white" />
            </div>
          </div>
        </button>
      </div>

      {/* Modal Pengingat Ganti Kata Sandi (Setelah Reset oleh Admin Utama) */}
      {user?.wajib_ganti_password && !isPasswordReminderDismissed && !isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs font-sans">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold tracking-wide">Pengingat Ganti Kata Sandi</h3>
                  <p className="text-[11px] text-amber-100 font-medium">Keamanan Akun SIM-PKS</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordReminderDismissed(true)}
                className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-start space-x-3 bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  Kata sandi Anda baru saja direset oleh <span className="font-bold text-slate-900">Administrator Utama</span>. Demi keamanan akun, segera ganti dengan kata sandi pribadi Anda sendiri.
                </p>
              </div>

              <div className="flex items-center justify-end space-x-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPasswordReminderDismissed(true)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Nanti Saja
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPasswordReminderDismissed(true);
                    setIsProfileModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00529C] hover:bg-blue-800 shadow-sm transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Ganti Kata Sandi Sekarang</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Profile & Ganti Kata Sandi */}
      {isProfileModalOpen && (
        <ModalProfile
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
        />
      )}

    </header>
  );
};

export default Header;
