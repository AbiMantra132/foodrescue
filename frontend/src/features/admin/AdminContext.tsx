import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { extractApiError, resolveStorageUrl } from '../../api/axios';
import { reviewService } from '../../api/reviewService';
import { fetchCurrentUser, getSession } from '../../services/auth';

export type AdminBatchStatus =
  | 'belum_diperiksa'
  | 'sedang_ditinjau'
  | 'revisi_foto'
  | 'disetujui'
  | 'ditolak';

export interface AdminQueueItem {
  id: string;
  code: string;
  title: string;
  partner: string;
  partnerTier: string;
  partnerInitial: string;
  distance: string;
  latitude: number | null;
  longitude: number | null;
  portionInfo: string;
  portion: number;
  weight: string;
  priceInfo: string;
  isRedPrice?: boolean;
  timeRemaining: string;
  remainingHours: number;
  isUrgent: boolean;
  isRevision?: boolean;
  status: AdminBatchStatus;
  footerStatus: string;
  footerColor?: string;
  actionBtnText: string;
  photoTime: string;
  image: string;
  consumptionDeadline: string;
  storage: string;
  category?: string;
  rejectionReason?: string;
  revisionNote?: string;
  submittedAt?: string;
  checklist: {
    packaging: boolean;
    visualAroma: boolean;
    timeRemaining: boolean;
  };
}

export interface AdminHistoryItem {
  id: string;
  code: string;
  category: string;
  title: string;
  detail: string;
  partner: string;
  partnerCity: string;
  timeString: string;
  responseTimeSLA: string;
  status: 'disetujui' | 'ditolak';
  statusLabel: string;
  image: string;
  notes?: string;
  isRedDetail?: boolean;
}

export interface AdminProfile {
  name: string;
  nip: string;
  email: string;
  phone: string;
  shift: string;
  authority: string;
  avatarUrl?: string;
  nodeStatus: string;
}

export interface AdminContextType {
  queueList: AdminQueueItem[];
  historyList: AdminHistoryItem[];
  loading: boolean;
  selectedItem: AdminQueueItem | null;
  setSelectedItem: (item: AdminQueueItem | null) => void;
  selectForInspection: (item: AdminQueueItem) => void;
  toggleChecklist: (key: 'packaging' | 'visualAroma' | 'timeRemaining') => void;
  approveBatch: (item: AdminQueueItem) => Promise<void>;
  rejectBatch: (item: AdminQueueItem, reason: string, notes: string) => Promise<void>;
  requestRevision: (item: AdminQueueItem, notes: string) => Promise<void>;
  refreshQueue: () => Promise<void>;
  profile: AdminProfile;
  updateProfile: (data: Partial<AdminProfile>) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  searchFilter: string;
  setSearchFilter: (query: string) => void;
}

function formatDeadline(dateStr?: string): string {
  if (!dateStr) return '-';
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return (
    dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    })
  );
}

function getRemainingHours(deadlineStr: string): number {
  const diffMs = new Date(deadlineStr).getTime() - Date.now();
  return Math.max(0, Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10);
}

const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const initialSession = getSession();
  const [queueList, setQueueList] = useState<AdminQueueItem[]>([]);
  const [historyList, setHistoryList] = useState<AdminHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedItem, setSelectedItem] = useState<AdminQueueItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');

  const [profile, setProfile] = useState<AdminProfile>({
    name: initialSession?.name || 'Admin Verifikator',
    nip: initialSession ? `ADM-${initialSession.id}` : 'ADM-001',
    email: initialSession?.email || '',
    phone: initialSession?.phone_number || '',
    shift: 'Siaga Penuh',
    authority: 'Verifikator Higienitas Pangan',
    nodeStatus: 'Aktif & Tersambung',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const refreshQueue = useCallback(async () => {
    setLoading(true);
    try {
      const batches = await reviewService.getReviewQueue();

      const nextQueue: AdminQueueItem[] = [];
      const nextHistory: AdminHistoryItem[] = [];

      for (const batch of batches) {
        const reviews = batch.reviews ?? [];
        const latestReview = reviews.length > 0 ? reviews[reviews.length - 1] : null;
        const partnerName = batch.penyedia?.name || 'Mitra Penyedia';
        const weightNum = Number(batch.berat) || 0;
        const imageUrl = resolveStorageUrl(batch.foto_url || batch.foto_makanan);
        const categoryLabel =
          batch.kategori === 'makanan_matang' ? 'Makanan Matang' : 'Bahan Mentah';
        const code = `#FB-${String(batch.id).padStart(4, '0')}`;

        if (latestReview && (latestReview.decision === 'APPROVED' || latestReview.decision === 'DECLINED')) {
          const isApproved = latestReview.decision === 'APPROVED';
          nextHistory.push({
            id: String(latestReview.id),
            code,
            category: categoryLabel,
            title: batch.nama,
            detail: `${weightNum} Kg · ${batch.source_waste}`,
            partner: partnerName,
            partnerCity: batch.penyedia?.address || 'Wilayah Mitra',
            timeString: formatDeadline(latestReview.created_at),
            responseTimeSLA: 'Selesai Ditinjau',
            status: isApproved ? 'disetujui' : 'ditolak',
            statusLabel: isApproved ? 'Disetujui & Tayang' : 'Ditolak',
            image: imageUrl,
            notes: latestReview.review,
            isRedDetail: !isApproved,
          });
        } else {
          const remainingHours = getRemainingHours(batch.pickup_deadline);
          const isRevision = latestReview?.decision === 'PENDING';
          const isUrgent = remainingHours <= 5;

          nextQueue.push({
            id: String(batch.id),
            code,
            title: batch.nama,
            partner: partnerName,
            partnerTier: 'Mitra Terdaftar',
            partnerInitial: partnerName.charAt(0).toUpperCase() || 'M',
            distance: batch.penyedia?.address || 'Area Mitra',
            latitude: batch.penyedia?.latitude ?? null,
            longitude: batch.penyedia?.longitude ?? null,
            portionInfo: `${weightNum} Kg`,
            portion: Math.max(1, Math.round(weightNum)),
            weight: `${weightNum} Kg`,
            priceInfo: isRevision ? latestReview?.review || 'Perlu Revisi' : 'Gratis',
            isRedPrice: isRevision,
            timeRemaining: isRevision ? 'Revisi / Pending' : `Sisa ${remainingHours} Jam`,
            remainingHours,
            isUrgent,
            isRevision,
            status: isRevision ? 'revisi_foto' : 'belum_diperiksa',
            footerStatus: isRevision ? 'Menunggu Revisi' : 'Belum Diperiksa',
            actionBtnText: isRevision ? 'Detail' : 'Tinjau',
            photoTime: `Dibuat: ${formatDeadline(batch.created_at)}`,
            image: imageUrl,
            consumptionDeadline: formatDeadline(batch.pickup_deadline),
            storage: batch.description,
            category: categoryLabel,
            revisionNote: isRevision ? latestReview?.review : undefined,
            checklist: {
              packaging: false,
              visualAroma: false,
              timeRemaining: false,
            },
          });
        }
      }

      setQueueList(nextQueue);
      setHistoryList(nextHistory);
      setSelectedItem((prev) => {
        if (!prev) return nextQueue[0] || null;
        return nextQueue.find((q) => q.id === prev.id) || nextQueue[0] || null;
      });
    } catch (err) {
      showToast(extractApiError(err, 'Gagal memuat antrean verifikasi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshQueue();
    fetchCurrentUser().then((session) => {
      if (session) {
        setProfile((prev) => ({
          ...prev,
          name: session.name,
          nip: `ADM-${session.id}`,
          email: session.email,
          phone: session.phone_number || prev.phone,
        }));
      }
    });
  }, [refreshQueue]);

  const selectForInspection = (item: AdminQueueItem) => {
    const updated = queueList.map((q) => {
      if (q.id === item.id) {
        return {
          ...q,
          status: q.status === 'belum_diperiksa' ? ('sedang_ditinjau' as const) : q.status,
          footerStatus: q.status === 'belum_diperiksa' ? 'Sedang Ditinjau' : q.footerStatus,
          footerColor: 'text-amber-800',
        };
      }
      return q;
    });

    setQueueList(updated);
    const curr = updated.find((q) => q.id === item.id) || item;
    setSelectedItem(curr);
  };

  const toggleChecklist = (key: 'packaging' | 'visualAroma' | 'timeRemaining') => {
    if (!selectedItem) return;
    const newChecklist = {
      ...selectedItem.checklist,
      [key]: !selectedItem.checklist[key],
    };
    const updatedItem = {
      ...selectedItem,
      checklist: newChecklist,
    };
    setSelectedItem(updatedItem);
    setQueueList((prev) => prev.map((q) => (q.id === updatedItem.id ? updatedItem : q)));
  };

  const approveBatch = async (item: AdminQueueItem) => {
    try {
      await reviewService.submitReview(item.id, {
        decision: 'APPROVED',
        review: 'Lolos seluruh 3 kriteria kurasi higienitas pangan FoodRescue.',
      });
      await refreshQueue();
      showToast(`Batch ${item.code} disetujui dan diterbitkan ke pengelola`);
    } catch (err) {
      showToast(extractApiError(err, 'Gagal menyetujui batch makanan.'));
    }
  };

  const rejectBatch = async (item: AdminQueueItem, reason: string, notes: string) => {
    try {
      await reviewService.submitReview(item.id, {
        decision: 'DECLINED',
        review: `${reason}: ${notes}`,
      });
      await refreshQueue();
      showToast(`Batch ${item.code} ditolak (${reason})`);
    } catch (err) {
      showToast(extractApiError(err, 'Gagal menolak batch makanan.'));
    }
  };

  const requestRevision = async (item: AdminQueueItem, notes: string) => {
    try {
      await reviewService.submitReview(item.id, {
        decision: 'PENDING',
        review: notes,
      });
      await refreshQueue();
      showToast(`Permintaan revisi dikirim ke ${item.partner}`);
    } catch (err) {
      showToast(extractApiError(err, 'Gagal mengirim permintaan revisi.'));
    }
  };

  const updateProfile = (data: Partial<AdminProfile>) => {
    setProfile((prev) => ({ ...prev, ...data }));
  };

  return (
    <AdminContext.Provider
      value={{
        queueList,
        historyList,
        loading,
        selectedItem,
        setSelectedItem,
        selectForInspection,
        toggleChecklist,
        approveBatch,
        rejectBatch,
        requestRevision,
        refreshQueue,
        profile,
        updateProfile,
        toastMessage,
        showToast,
        searchFilter,
        setSearchFilter,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
