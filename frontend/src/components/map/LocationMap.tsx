import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, ExternalLink, MapPin, Search } from 'lucide-react';

interface LocationMapProps {
  latitude?: number | null;
  longitude?: number | null;
  address?: string;
  markerTitle?: string;
  editable?: boolean;
  heightClass?: string;
  onChange?: (coords: { latitude: number; longitude: number; resolvedAddress?: string }) => void;
}

const DEFAULT_CENTER: [number, number] = [-6.1944, 106.8229];

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:40px;transform:translate(-50%,-100%);">
    <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 6px rgba(15,23,42,0.35));">
      <path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 40 16 40C16 40 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="#15803d"/>
      <circle cx="16" cy="15.5" r="6" fill="#ffffff"/>
    </svg>
  </div>`,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
  popupAnchor: [0, -38],
});

function buildGoogleMapsUrl(
  latitude?: number | null,
  longitude?: number | null,
  address?: string,
  directions = false
): string | null {
  if (typeof latitude === 'number' && typeof longitude === 'number') {
    return directions
      ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  }
  const cleanAddress = address?.trim();
  if (!cleanAddress) return null;
  return directions
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cleanAddress)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddress)}`;
}

export function LocationMap({
  latitude,
  longitude,
  address,
  markerTitle,
  editable = false,
  heightClass = 'h-60',
  onChange,
}: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [mapNotice, setMapNotice] = useState<string | null>(null);

  const hasCoordinates = typeof latitude === 'number' && typeof longitude === 'number';
  const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude, address, !editable);

  const applySelection = useCallback((lat: number, lng: number, shouldResolveAddress: boolean) => {
    const roundedLat = Math.round(lat * 1_000_000) / 1_000_000;
    const roundedLng = Math.round(lng * 1_000_000) / 1_000_000;
    setMapNotice(null);
    onChangeRef.current?.({ latitude: roundedLat, longitude: roundedLng });

    if (shouldResolveAddress) {
      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${roundedLat}&lon=${roundedLng}&accept-language=id`
      )
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { display_name?: string } | null) => {
          if (data?.display_name) {
            onChangeRef.current?.({
              latitude: roundedLat,
              longitude: roundedLng,
              resolvedAddress: data.display_name,
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const map = L.map(element, {
      center: DEFAULT_CENTER,
      zoom: 12,
      scrollWheelZoom: editable,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(element);

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [editable]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (event: L.LeafletMouseEvent) => {
      if (!editable) return;
      applySelection(event.latlng.lat, event.latlng.lng, true);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [editable, applySelection]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasCoordinates) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const pos: [number, number] = [latitude as number, longitude as number];

    if (!markerRef.current) {
      const marker = L.marker(pos, {
        icon: pinIcon,
        draggable: editable,
      }).addTo(map);

      marker.on('dragend', () => {
        const next = marker.getLatLng();
        applySelection(next.lat, next.lng, true);
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(pos);
      if (markerRef.current.dragging) {
        if (editable) markerRef.current.dragging.enable();
        else markerRef.current.dragging.disable();
      }
    }

    if (markerTitle || address) {
      const safeTitle = (markerTitle || 'Lokasi Mitra')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const safeAddr = (address || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      markerRef.current.bindPopup(
        `<div style="font-size:12px;line-height:1.4"><strong>${safeTitle}</strong>${
          safeAddr ? `<br/><span>${safeAddr}</span>` : ''
        }</div>`
      );
    }

    map.setView(pos, Math.max(map.getZoom(), 15), { animate: true });
  }, [hasCoordinates, latitude, longitude, editable, markerTitle, address, applySelection]);

  async function handleSearch() {
    const q = (searchTerm || address || '').trim();
    if (!q || searching) return;

    setSearching(true);
    setMapNotice(null);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=id&accept-language=id&q=${encodeURIComponent(
          q
        )}`
      );
      if (!response.ok) throw new Error('Pencarian lokasi gagal.');
      const results = (await response.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
      }>;
      if (!results.length) {
        setMapNotice('Lokasi tidak ditemukan. Coba klik langsung titik lokasi pada peta.');
        return;
      }
      const first = results[0];
      const lat = Number(first.lat);
      const lng = Number(first.lon);
      onChangeRef.current?.({
        latitude: Math.round(lat * 1_000_000) / 1_000_000,
        longitude: Math.round(lng * 1_000_000) / 1_000_000,
        resolvedAddress: first.display_name,
      });
    } catch {
      setMapNotice('Pencarian peta sedang tidak terjangkau. Silakan klik titik di peta.');
    } finally {
      setSearching(false);
    }
  }

  function handleLocateMe() {
    if (!navigator.geolocation) {
      setMapNotice('Browser tidak mendukung deteksi lokasi otomatis.');
      return;
    }
    setLocating(true);
    setMapNotice(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        applySelection(position.coords.latitude, position.coords.longitude, true);
      },
      () => {
        setLocating(false);
        setMapNotice('Izin lokasi ditolak atau tidak tersedia. Silakan klik titik di peta.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="space-y-2.5">
      {editable && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#64748b]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearch();
                }
              }}
              placeholder="Cari jalan, kecamatan, atau nama tempat..."
              className="portal-input min-h-10 pl-9 pr-3 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSearch}
              disabled={searching}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d6d3cb] bg-white px-3 text-xs font-semibold text-[#0f172a] transition-colors hover:bg-[#f5f4ed] disabled:opacity-50"
            >
              {searching ? 'Mencari...' : 'Cari di Peta'}
            </button>
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d6d3cb] bg-[#fcfbf8] px-3 text-xs font-semibold text-[#15803d] transition-colors hover:bg-[#ecfdf3] disabled:opacity-50"
            >
              <Crosshair className="size-3.5" aria-hidden="true" />
              <span>{locating ? 'Mendeteksi...' : 'Lokasi Saya'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="relative isolate overflow-hidden rounded-xl border border-[#e6e4dd] bg-[#f5f4ed]">
        <div ref={containerRef} className={`${heightClass} w-full`} />
        {!editable && !hasCoordinates && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] rounded-lg border border-amber-200 bg-white/95 px-3 py-2 text-[11px] font-medium text-amber-800 shadow-xs">
            Pin koordinat belum disetel penyedia. Gunakan pencarian alamat Google Maps di bawah.
          </div>
        )}
      </div>

      {mapNotice && (
        <p className="text-xs font-medium text-amber-800">{mapNotice}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-[#475569]">
          <MapPin className="size-3.5 shrink-0 text-[#15803d]" aria-hidden="true" />
          {hasCoordinates ? (
            <span className="font-mono text-[11px] font-semibold text-[#0f172a]">
              {latitude?.toFixed(5)}, {longitude?.toFixed(5)}
            </span>
          ) : (
            <span className="text-[11px]">
              {editable
                ? 'Klik pada peta untuk menandai titik lokasi penjemputan.'
                : address || 'Alamat belum tersedia'}
            </span>
          )}
        </div>

        {googleMapsUrl && (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#ecfdf3] px-3 py-1.5 text-xs font-semibold text-[#15803d] transition-colors hover:bg-[#dcfce7]"
          >
            <span>{editable ? 'Pratinjau di Google Maps' : 'Buka Rute di Google Maps'}</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

export default LocationMap;
