import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { extractApiError, resolveStorageUrl } from '../../api/axios';
import { foodBatchService, type FoodBatch } from '../../api/foodBatchService';
import { claimService, type FoodClaim } from '../../api/claimService';
import { fetchCurrentUser, getSession } from '../../services/auth';

export interface SurplusItem {
  id: string;
  code: string;
  batchId: string;
  partnerType: 'Hotel Mitra' | 'Restoran' | 'Supermarket' | 'Katering' | 'Toko Roti';
  title: string;
  distance: number;
  distanceText: string;
  provider: string;
  providerFullName: string;
  area: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  deadline: string;
  temperatureInfo: string;
  category: 'Makanan Matang' | 'Bahan Mentah';
  image: string;
  status: 'Terverifikasi';


  estPrice: string;
  totalWeight: string;
  hygieneGrade: string;
  storage: string;
  cookTime: string;
  allergens: string[];
  certifications: string[];
  pic: string;
}

export type ClaimStatus = 'siap-ambil' | 'pending' | 'selesai' | 'dibatalkan';

export interface ClaimItem {
  id: string;
  batchId: string;
  timeAgo?: string;
  distributedBadge?: string;
  status: ClaimStatus;
  statusLabel: string;
  title: string;
  provider: string;
  portion: number;
  deadline?: string;
  temperature?: string;
  hygiene?: string;
  distance?: string;
  pickupPoint?: string;
  volunteer?: string;
  co2Saved?: string;
  receivedTime?: string;
  receiptNo?: string;
  cancelType?: string;
  reason?: string;
  closedTime?: string;
  note?: string;
  image: string;
  proofUrl?: string;
  canCancel?: boolean;
  date: string;
  isToday: boolean;
}

export interface SelectedCartItem {
  surplus: SurplusItem;
}

export interface PengelolaAccount {
  institutionName: string;
  picName: string;
  officialEmail: string;
  phone: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  dailyCapacity: string;
  description: string;
  institutionId: string;
  lastUpdated: string;
}

export interface PengelolaContextType {
  surplusList: SurplusItem[];
  loadingSurplus: boolean;
  selectedCartItem: SelectedCartItem | null;
  setSelectedCartItem: (item: SelectedCartItem | null) => void;
  claimsList: ClaimItem[];
  loadingClaims: boolean;
  accountData: PengelolaAccount;
  updateAccount: (data: Partial<PengelolaAccount>) => void;
  refreshData: () => Promise<void>;
  createClaim: (
    surplus: SurplusItem,
    notes?: string
  ) => Promise<{ success: boolean; message?: string }>;
  completeClaim: (id: string, file: File) => Promise<{ success: boolean; message?: string }>;
  cancelClaim: (id: string) => Promise<{ success: boolean; message?: string }>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  isChatModalOpen: boolean;
  setIsChatModalOpen: (open: boolean) => void;
  isHotlineModalOpen: boolean;
  setIsHotlineModalOpen: (open: boolean) => void;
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

function mapFoodToSurplus(batch: FoodBatch): SurplusItem {
  const isMatang = batch.kategori === 'makanan_matang';
  const providerName = batch.penyedia?.name || 'Mitra Penyedia';
  const providerAddress = batch.penyedia?.address?.trim() || '';

  return {
    id: String(batch.id),
    code: `FRS-${String(batch.id).padStart(5, '0')}`,
    batchId: `#FB-${String(batch.id).padStart(4, '0')}`,
    partnerType: 'Restoran',
    title: batch.nama,
    distance: 0,
    distanceText: providerAddress.split(',')[0] || 'Area Mitra',
    provider: providerName,
    providerFullName: providerName,
    area: providerAddress.split(',')[0] || 'Lokasi Mitra',
    address: providerAddress,
    latitude: batch.penyedia?.latitude ?? null,
    longitude: batch.penyedia?.longitude ?? null,
    deadline: formatDeadline(batch.pickup_deadline),
    temperatureInfo: batch.description,
    category: isMatang ? 'Makanan Matang' : 'Bahan Mentah',
    image: resolveStorageUrl(batch.foto_url || batch.foto_makanan),
    status: 'Terverifikasi',
    estPrice: 'Gratis (Donasi)',
    totalWeight: `${Number(batch.berat)} kg`,
    hygieneGrade: 'Terverifikasi',
    storage: isMatang ? 'Makanan Matang' : 'Bahan Mentah',
    cookTime: batch.source_waste,
    allergens: [],
    certifications: ['Layak Konsumsi'],
    pic: batch.penyedia?.phone_number || '',
  };
}

function mapClaimStatus(status: FoodClaim['status']): {
  status: ClaimStatus;
  label: string;
} {
  switch (status) {
    case 'COMPLETED':
      return { status: 'selesai', label: 'Selesai Diterima' };
    case 'CANCELLED':
    case 'REJECTED':
      return { status: 'dibatalkan', label: 'Dibatalkan' };
    case 'PENDING':
      return { status: 'pending', label: 'Menunggu Konfirmasi' };
    case 'APPROVED':
    default:
      return { status: 'siap-ambil', label: 'Siap Diambil' };
  }
}

function mapBackendClaim(claim: FoodClaim): ClaimItem {
  const mapped = mapClaimStatus(claim.status);
  const batch = claim.food_batch;
  const created = new Date(claim.created_at);
  const now = new Date();
  const isToday =
    !Number.isNaN(created.getTime()) &&
    created.toDateString() === now.toDateString();

  const proofSource = claim.bukti_url || claim.bukti_foto_penerimaan;

  return {
    id: String(claim.id),
    batchId: `#FB-${String(claim.food_batch_id).padStart(4, '0')}`,
    timeAgo: Number.isNaN(created.getTime())
      ? undefined
      : created.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
    status: mapped.status,
    statusLabel: mapped.label,
    title: batch?.nama || `Batch Makanan #${claim.food_batch_id}`,
    provider: batch?.penyedia?.name || 'Mitra Penyedia',
    portion: Number(batch?.berat) || 0,
    deadline: formatDeadline(batch?.pickup_deadline),
    temperature: batch?.kategori === 'makanan_matang' ? 'Makanan Matang' : 'Bahan Mentah',
    pickupPoint: batch?.penyedia?.address ? `Lokasi: ${batch.penyedia.address}` : undefined,
    receivedTime: claim.waktu_pengambilan ? formatDeadline(claim.waktu_pengambilan) : undefined,
    note: claim.notes || undefined,
    image: resolveStorageUrl(batch?.foto_url || batch?.foto_makanan),
    proofUrl: proofSource ? resolveStorageUrl(proofSource) : undefined,
    canCancel: claim.status !== 'COMPLETED' && claim.status !== 'CANCELLED',
    date: isToday ? 'Hari Ini' : created.toLocaleDateString('id-ID'),
    isToday,
  };
}

const PengelolaContext = createContext<PengelolaContextType | null>(null);

export function PengelolaProvider({ children }: { children: ReactNode }) {
  const initialSession = getSession();
  const [surplusList, setSurplusList] = useState<SurplusItem[]>([]);
  const [loadingSurplus, setLoadingSurplus] = useState<boolean>(true);
  const [claimsList, setClaimsList] = useState<ClaimItem[]>([]);
  const [loadingClaims, setLoadingClaims] = useState<boolean>(true);
  const [selectedCartItem, setSelectedCartItem] = useState<SelectedCartItem | null>(null);

  const [accountData, setAccountData] = useState<PengelolaAccount>({
    institutionName: initialSession?.name || 'Pengelola Pangan',
    picName: initialSession?.name || 'Koordinator',
    officialEmail: initialSession?.email || '',
    phone: initialSession?.phone_number || '',
    address: initialSession?.address || '',
    latitude: initialSession?.latitude ?? null,
    longitude: initialSession?.longitude ?? null,
    dailyCapacity: '150',
    description: initialSession?.description || '',
    institutionId: initialSession ? `PGL-${initialSession.id}` : 'PGL-001',
    lastUpdated: new Date().toLocaleDateString('id-ID'),
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [isHotlineModalOpen, setIsHotlineModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const refreshData = useCallback(async () => {
    setLoadingSurplus(true);
    setLoadingClaims(true);

    const [foodsRes, claimsRes] = await Promise.allSettled([
      foodBatchService.getAvailableFoods(),
      claimService.getMyClaims(),
    ]);

    if (foodsRes.status === 'fulfilled') {
      const mappedFoods = foodsRes.value.map(mapFoodToSurplus);
      setSurplusList(mappedFoods);
      setSelectedCartItem((prev) => {
        if (!prev) return null;
        const stillAvailable = mappedFoods.find((f) => f.id === prev.surplus.id);
        return stillAvailable ? { surplus: stillAvailable } : null;
      });
    }
    setLoadingSurplus(false);

    if (claimsRes.status === 'fulfilled') {
      setClaimsList(claimsRes.value.map(mapBackendClaim));
    }
    setLoadingClaims(false);
  }, []);

  useEffect(() => {
    refreshData();
    fetchCurrentUser().then((session) => {
      if (session) {
        setAccountData((prev) => ({
          ...prev,
          institutionName: session.name,
          picName: session.name,
          officialEmail: session.email,
          phone: session.phone_number || prev.phone,
          address: session.address || prev.address,
          latitude: session.latitude ?? prev.latitude,
          longitude: session.longitude ?? prev.longitude,
          description: session.description || prev.description,
          institutionId: `PGL-${session.id}`,
        }));
      }
    });
  }, [refreshData]);


  const updateAccount = (data: Partial<PengelolaAccount>) => {
    setAccountData((prev) => ({ ...prev, ...data }));
  };

  const createClaim = async (
    surplus: SurplusItem,
    notes?: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await claimService.claimFood({
        food_batch_id: Number(surplus.id),
        notes,
      });

      setSelectedCartItem(null);
      await refreshData();
      showToast(response.message || 'Klaim berhasil dibuat');
      return { success: true };
    } catch (err) {
      const msg = extractApiError(err, 'Gagal mengajukan klaim makanan.');
      return { success: false, message: msg };
    }
  };

  const completeClaim = async (
    id: string,
    file: File
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const formData = new FormData();
      formData.append('bukti_foto', file);

      const response = await claimService.completeClaim(id, formData);
      await refreshData();
      showToast(response.message || 'Pengambilan makanan berhasil diselesaikan!');
      return { success: true };
    } catch (err) {
      const msg = extractApiError(err, 'Gagal mengunggah bukti pengambilan.');
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const cancelClaim = async (
    id: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await claimService.cancelClaim(id);
      await refreshData();
      showToast(response.message || `Klaim #${id} berhasil dibatalkan`);
      return { success: true };
    } catch (err) {
      const msg = extractApiError(err, 'Gagal membatalkan klaim.');
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  return (
    <PengelolaContext.Provider
      value={{
        surplusList,
        loadingSurplus,
        selectedCartItem,
        setSelectedCartItem,
        claimsList,
        loadingClaims,
        accountData,
        updateAccount,
        refreshData,
        createClaim,
        completeClaim,
        cancelClaim,
        toastMessage,
        showToast,
        isChatModalOpen,
        setIsChatModalOpen,
        isHotlineModalOpen,
        setIsHotlineModalOpen,
      }}
    >
      {children}
    </PengelolaContext.Provider>
  );
}

export function usePengelola() {
  const ctx = useContext(PengelolaContext);
  if (!ctx) throw new Error('usePengelola must be used within PengelolaProvider');
  return ctx;
}
