import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { extractApiError, resolveStorageUrl } from '../../api/axios';
import { foodBatchService, type FoodBatch } from '../../api/foodBatchService';
import { fetchCurrentUser, getSession } from '../../services/auth';

export type SurplusStatus =
  | 'siap-jemput'
  | 'menunggu-kurir'
  | 'dalam-penjemputan'
  | 'tersalurkan'
  | 'menunggu-verifikasi'
  | 'ditolak';

export interface SurplusItem {
  id: string;
  batchId: string;
  name: string;
  category: string;
  categoryFilter:
    | 'bakery-roti'
    | 'makanan-berat'
    | 'segar-buah'
    | 'makanan-hangat'
    | 'snack-roti'
    | 'minuman'
    | 'bahan-mentah';
  quantity: number;
  unit: string;
  status: SurplusStatus;
  hasActiveClaim: boolean;
  reviewNote?: string;
  deadline: string;
  pickupDeadlineRaw?: string;
  temperature: string;
  source: string;
  description: string;
  photo: string;
  createdAt: string;
  recipient?: string;
  recipientTime?: string;
}

export interface CreateSurplusPayload {
  nama: string;
  description: string;
  kategori: 'makanan_matang' | 'bahan_mentah';
  source_waste: string;
  berat: number;
  pickup_deadline: string;
  foto_makanan: File;
}

export interface AccountData {
  name: string;
  email: string;
  phone: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
}

interface ProviderContextType {
  surplusList: SurplusItem[];
  loading: boolean;
  error: string | null;
  refreshSurplus: () => Promise<void>;
  addSurplus: (payload: CreateSurplusPayload) => Promise<{ success: boolean; message?: string }>;
  updateSurplus: (
    id: string,
    updates: Partial<SurplusItem>
  ) => Promise<{ success: boolean; message?: string }>;
  deleteSurplus: (id: string) => Promise<{ success: boolean; message?: string }>;
  accountData: AccountData;
  updateAccount: (data: Partial<AccountData>) => void;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
}

function formatDeadline(dateStr: string): string {
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return (
    dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB'
  );
}

function resolveBatchStatus(batch: FoodBatch): SurplusStatus {
  if (batch.is_picked) return 'tersalurkan';
  if (batch.has_active_claim) return 'menunggu-kurir';
  const decision = batch.latest_review?.decision;
  if (decision === 'DECLINED') return 'ditolak';
  if (decision === 'APPROVED' && batch.status === 'tersedia') return 'siap-jemput';
  if (batch.status === 'tidak tersedia') return 'menunggu-kurir';
  return 'menunggu-verifikasi';
}

function mapBatchToSurplusItem(batch: FoodBatch): SurplusItem {
  const isMatang = batch.kategori === 'makanan_matang';
  return {
    id: String(batch.id),
    batchId: `#FB-${String(batch.id).padStart(4, '0')}`,
    name: batch.nama,
    category: isMatang ? 'Makanan Matang' : 'Bahan Mentah',
    categoryFilter: isMatang ? 'makanan-hangat' : 'bahan-mentah',
    quantity: Number(batch.berat) || 0,
    unit: 'Kg',
    status: resolveBatchStatus(batch),
    hasActiveClaim: Boolean(batch.has_active_claim),
    reviewNote: batch.latest_review?.review,
    deadline: formatDeadline(batch.pickup_deadline),
    pickupDeadlineRaw: batch.pickup_deadline,
    temperature: isMatang ? 'Makanan Matang' : 'Bahan Mentah',
    source: batch.source_waste,
    description: batch.description,
    photo: resolveStorageUrl(batch.foto_url || batch.foto_makanan),
    createdAt: batch.created_at || '',
  };
}

const ProviderContext = createContext<ProviderContextType | null>(null);

export function ProviderProvider({ children }: { children: ReactNode }) {
  const initialSession = getSession();
  const [surplusList, setSurplusList] = useState<SurplusItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

  const [accountData, setAccountData] = useState<AccountData>({
    name: initialSession?.name || 'Mitra Penyedia',
    email: initialSession?.email || '',
    phone: initialSession?.phone_number || '',
    address: initialSession?.address || '',
    latitude: initialSession?.latitude ?? null,
    longitude: initialSession?.longitude ?? null,
    description: initialSession?.description || '',
  });

  const refreshSurplus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const batches = await foodBatchService.getMyBatches();
      setSurplusList(batches.map(mapBatchToSurplusItem));
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat daftar donasi makanan.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSurplus();
    fetchCurrentUser().then((session) => {
      if (session) {
        setAccountData({
          name: session.name,
          email: session.email,
          phone: session.phone_number || '',
          address: session.address || '',
          latitude: session.latitude ?? null,
          longitude: session.longitude ?? null,
          description: session.description || '',
        });
      }
    });
  }, [refreshSurplus]);

  async function addSurplus(
    payload: CreateSurplusPayload
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const formData = new FormData();
      formData.append('nama', payload.nama);
      formData.append('description', payload.description);
      formData.append('kategori', payload.kategori);
      formData.append('source_waste', payload.source_waste);
      formData.append('berat', String(payload.berat));
      formData.append('pickup_deadline', payload.pickup_deadline);
      formData.append('foto_makanan', payload.foto_makanan);

      const created = await foodBatchService.createFoodBatch(formData);
      if (created) {
        setSurplusList((prev) => [mapBatchToSurplusItem(created), ...prev]);
      } else {
        await refreshSurplus();
      }
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: extractApiError(err, 'Gagal menambahkan donasi makanan.'),
      };
    }
  }

  async function updateSurplus(
    id: string,
    updates: Partial<SurplusItem>
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const body: Record<string, unknown> = {};
      if (updates.quantity !== undefined) body.berat = updates.quantity;
      if (updates.name !== undefined) body.nama = updates.name;
      if (updates.description !== undefined) body.description = updates.description;
      if (updates.source !== undefined) body.source_waste = updates.source;

      const updated = await foodBatchService.updateFoodBatch(id, body);
      if (updated) {
        const mapped = mapBatchToSurplusItem(updated);
        setSurplusList((prev) => prev.map((item) => (item.id === id ? mapped : item)));
      } else {
        await refreshSurplus();
      }
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: extractApiError(err, 'Gagal memperbarui donasi makanan.'),
      };
    }
  }

  async function deleteSurplus(id: string): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await foodBatchService.deleteFoodBatch(id);
      setSurplusList((prev) => prev.filter((item) => item.id !== id));
      return { success: true, message: response.message };
    } catch (err) {
      return {
        success: false,
        message: extractApiError(err, 'Gagal menghapus donasi makanan.'),
      };
    }
  }

  function updateAccount(data: Partial<AccountData>) {
    setAccountData((prev) => ({ ...prev, ...data }));
  }

  return (
    <ProviderContext.Provider
      value={{
        surplusList,
        loading,
        error,
        refreshSurplus,
        addSurplus,
        updateSurplus,
        deleteSurplus,
        accountData,
        updateAccount,
        isChatOpen,
        setIsChatOpen,
      }}
    >
      {children}
    </ProviderContext.Provider>
  );
}

export function useProvider() {
  const ctx = useContext(ProviderContext);
  if (!ctx) throw new Error('useProvider must be used within ProviderProvider');
  return ctx;
}
