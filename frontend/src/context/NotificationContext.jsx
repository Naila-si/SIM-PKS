import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { pksService } from '../services/pksService';
import { adendumService } from '../services/adendumService';
import { Clock, AlertTriangle, XCircle, FileText } from 'lucide-react';
import { formatTanggalIndonesia, hitungSelisihHari } from '../utils/dateHelper';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState(() => {
    try {
      const stored = localStorage.getItem('pks_read_notif_ids');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const saveReadIds = (newIds) => {
    setReadNotifIds(newIds);
    try {
      localStorage.setItem('pks_read_notif_ids', JSON.stringify(newIds));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAndGenerateNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      const [pksRes, adendumRes] = await Promise.all([
        pksService.getPksList(),
        adendumService.getAllAdendums()
      ]);

      const pksList = (pksRes?.success && Array.isArray(pksRes.data)) ? pksRes.data : [];
      const adendumList = (adendumRes?.success && Array.isArray(adendumRes.data)) ? adendumRes.data : [];

      const notifs = [];
      const now = new Date();
      const userRole = (user?.role || '').toLowerCase();
      const userBidang = user?.bidang || '';
      const isPetugas = ['petugas_jr', 'petugas'].includes(userRole);
      const currentUserId = user?.pengguna_id || user?.penggunaId || user?.id;

      const isBidangMatch = (targetBidang) => {
        if (isPetugas || !userBidang || ['admin_utama', 'admin', 'kabag', 'pimpinan'].includes(userRole)) {
          return true;
        }
        const u = userBidang.toLowerCase();
        const t = (targetBidang || '').toLowerCase();
        if (u === t) return true;
        if ((u.includes('pelayanan') && t.includes('pelayanan')) ||
            ((u.includes('sw') || u.includes('sumbangan')) && (t.includes('sw') || t.includes('sumbangan'))) ||
            ((u.includes('iw') || u.includes('iuran')) && (t.includes('iw') || t.includes('iuran')))) {
          return true;
        }
        return false;
      };

      const buatNotifMasaBerlaku = ({
        idPrefix,
        targetId,
        tipeDokumen,
        nomor,
        mitraNama,
        tglBerakhir,
        timestamp,
      }) => {
        const diffDays = hitungSelisihHari(tglBerakhir);
        if (diffDays === null) return;

        const tglFormatted = formatTanggalIndonesia(tglBerakhir);

        if (diffDays >= 0 && diffDays <= 30) {
          const isToday = diffDays === 0;
          notifs.push({
            id: `${idPrefix}-expiring-${targetId}`,
            targetId,
            tipeDokumen,
            title: `${tipeDokumen} Segera Berakhir: ${nomor}`,
            description: isToday
              ? `Masa berlaku ${tipeDokumen} bersama ${mitraNama} berakhir hari ini (${tglFormatted}). Harap persiapkan perpanjangan atau pembuatan Adendum.`
              : `Masa berlaku ${tipeDokumen} bersama ${mitraNama} tersisa ${diffDays} hari lagi (berakhir pada ${tglFormatted}). Harap persiapkan perpanjangan atau pembuatan Adendum.`,
            type: 'Masa Berlaku',
            category: 'Segera Berakhir',
            status: isToday ? 'Berakhir hari ini' : `${diffDays} hari lagi`,
            timestamp,
            color: 'amber',
            icon: AlertTriangle,
            actionUrl: `/notifications`,
          });
        } else if (diffDays < 0) {
          notifs.push({
            id: `${idPrefix}-expired-${targetId}`,
            targetId,
            tipeDokumen,
            title: `${tipeDokumen} Telah Berakhir: ${nomor}`,
            description: `Masa berlaku ${tipeDokumen} bersama ${mitraNama} telah berakhir sejak ${Math.abs(diffDays)} hari yang lalu (${tglFormatted}).`,
            type: 'Masa Berlaku',
            category: 'Telah Berakhir',
            status: 'Telah Berakhir',
            timestamp,
            color: 'rose',
            icon: XCircle,
            actionUrl: `/notifications`,
          });
        }
      };

      // 1. Process PKS Documents: Fokus 100% pada Status Masa Berlaku (Segera Berakhir H-30 & Telah Berakhir)
      pksList.forEach(pks => {
        const id = pks.pksId || pks.id;
        const nomor = pks.nomorPKS || pks.nomor_pks || 'Draf PKS';
        const mitraNama = pks.perusahaan || pks.mitra?.nama_perusahaan || pks.mitra?.nama_mitra || 'Mitra Rekanan';
        const bidang = pks.bidang || '';
        const status = pks.statusPersetujuan || pks.status_persetujuan || '';
        const statusPks = pks.statusPks || pks.status_pks || '';
        const tglBerakhir = pks.tanggalBerakhir || pks.tanggal_berakhir;

        // Filter pembuat untuk Petugas (hanya PKS buatannya sendiri, lintas bidang)
        if (isPetugas && currentUserId) {
          const pksCreatorId = pks.pengguna_id || pks.penggunaId || pks.pengguna?.pengguna_id || pks.pengguna?.penggunaId || pks.pengguna?.id;
          if (String(pksCreatorId) !== String(currentUserId)) return;
        }

        // Filter bidang untuk Pengelola (jika memiliki bidang khusus). Admin, Pimpinan, Kabag melihat semua.
        if (!isBidangMatch(bidang)) return;

        // Abaikan PKS yang dihentikan / tidak dilanjutkan
        if (statusPks === 'Tidak Dilanjutkan') return;

        // Hanya dokumen yang aktif atau disetujui yang diperiksa masa berlakunya
        const isDocActive = status === 'Disetujui' || statusPks === 'Aktif' || statusPks === 'Segera Berakhir' || statusPks === 'Telah Berakhir' || statusPks === 'Berakhir';

        if (tglBerakhir && isDocActive) {
          buatNotifMasaBerlaku({
            idPrefix: 'pks',
            targetId: id,
            tipeDokumen: 'PKS',
            nomor,
            mitraNama,
            tglBerakhir,
            timestamp: pks.updatedAt || pks.updated_at || pks.created_at || new Date().toISOString(),
          });
        }
      });

      // 2. Process Adendum Documents: Fokus 100% pada Status Masa Berlaku
      adendumList.forEach(ad => {
        const id = ad.adendumId || ad.id;
        const nomor = ad.nomorAdendum || ad.nomor_adendum || `Adendum #${id}`;
        const pksDoc = ad.pks_document || ad.pksDocument || ad.pks;
        const mitraNama = pksDoc?.mitra?.nama_mitra || pksDoc?.mitra?.nama_perusahaan || 'Mitra Rekanan';
        const docBidang = pksDoc?.bidang || '';
        const tglBerakhir = ad.tanggal_berakhir_baru || ad.tanggalBerakhirBaru || ad.tanggalBerakhir || ad.tanggal_berakhir;
        const status = ad.statusPersetujuan || ad.status_persetujuan || '';
        const statusAdendum = ad.statusAdendum || ad.status_adendum || '';

        if (isPetugas && currentUserId) {
          const adCreatorId = ad.pembuat_id || ad.pengguna_id || ad.penggunaId || ad.pembuat?.pengguna_id || ad.pembuat?.penggunaId || pksDoc?.pengguna_id || pksDoc?.penggunaId;
          if (String(adCreatorId) !== String(currentUserId)) return;
        }

        if (!isBidangMatch(docBidang)) return;
        if (statusAdendum === 'Tidak Dilanjutkan') return;

        const isApproved = status === 'Disetujui' || status === 'Selesai' || status === 'Draf Adendum Disetujui';

        if (tglBerakhir && isApproved) {
          buatNotifMasaBerlaku({
            idPrefix: 'ad',
            targetId: id,
            tipeDokumen: 'Adendum',
            nomor,
            mitraNama,
            tglBerakhir,
            timestamp: ad.updatedAt || ad.updated_at || ad.created_at || new Date().toISOString(),
          });
        }
      });

      // Sort notifications latest first
      notifs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setNotifications(notifs);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAndGenerateNotifications();
    const interval = setInterval(fetchAndGenerateNotifications, 20000); // Poll every 20s
    return () => clearInterval(interval);
  }, [fetchAndGenerateNotifications]);

  const markAsRead = (id) => {
    if (!readNotifIds.includes(id)) {
      saveReadIds([...readNotifIds, id]);
    }
  };

  const markAllAsRead = () => {
    const allIds = notifications.map(n => n.id);
    saveReadIds(Array.from(new Set([...readNotifIds, ...allIds])));
  };

  const clearRead = () => {
    const unreadNotifications = notifications.filter(n => !readNotifIds.includes(n.id));
    setNotifications(unreadNotifications);
  };

  const unreadCount = notifications.filter(n => !readNotifIds.includes(n.id)).length;
  const segeraBerakhirCount = notifications.filter(n => n.category === 'Segera Berakhir' || (n.type === 'Masa Berlaku' && n.status?.includes('hari'))).length;
  const berakhirCount = notifications.filter(n => n.category === 'Telah Berakhir' || (n.type === 'Masa Berlaku' && n.status === 'Telah Berakhir')).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        readNotifIds,
        unreadCount,
        segeraBerakhirCount,
        berakhirCount,
        loading,
        markAsRead,
        markAllAsRead,
        clearRead,
        refreshNotifications: fetchAndGenerateNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
};
