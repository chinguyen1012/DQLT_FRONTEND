import { Button } from '@/components/ui';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { COORD_HINT, formatLatLng, MapPlace, openGoogleMaps, parseLatLng } from '@/lib/maps';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import dynamic from 'next/dynamic';
import { FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const LocationMap = dynamic(() => import('./LocationMap'), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[240px] place-items-center rounded-2xl bg-zinc-100 text-sm text-zinc-500 dark:bg-white/5">
      Đang tải bản đồ...
    </div>
  ),
});

const VIETNAM: MapPlace = {
  label: 'Việt Nam',
  lat: 14.0583,
  lng: 108.2772,
};

const COUNTRY_ZOOM = 6;
const PLACE_ZOOM = 16;

export default function LocationPicker({
  open,
  address,
  lat,
  lng,
  onClose,
  onConfirm,
}: {
  open: boolean;
  address: string;
  lat?: number | null;
  lng?: number | null;
  onClose: () => void;
  onConfirm: (place: MapPlace) => void;
}) {
  const [query, setQuery] = useState(address);
  const [place, setPlace] = useState<MapPlace>(VIETNAM);
  const [zoom, setZoom] = useState(COUNTRY_ZOOM);
  const [results, setResults] = useState<MapPlace[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setQuery(address);
    setError('');
    setResults([]);
    if (lat != null && lng != null) {
      setPlace({ label: address || formatLatLng(lat, lng), lat, lng });
      setZoom(PLACE_ZOOM);
      return;
    }
    const coords = parseLatLng(address);
    if (coords) {
      void reverse(coords.lat, coords.lng);
      return;
    }
    if (address.trim().length >= 3) {
      void search(address);
      return;
    }
    setPlace(VIETNAM);
    setZoom(COUNTRY_ZOOM);
    // Search when the picker opens with the current address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, address, lat, lng]);

  const search = async (value: string) => {
    try {
      setBusy(true);
      setError('');
      const res = await api.get<MapPlace[]>('/geo/search', { params: { q: value } });
      setResults(res.data);
      if (res.data[0]) {
        setPlace(res.data[0]);
        setZoom(PLACE_ZOOM);
      } else {
        setError('Không tìm thấy địa chỉ này. Hãy ghim trực tiếp trên bản đồ.');
      }
    } catch (err) {
      setError(errorMessage(err, 'Không tìm được địa chỉ'));
    } finally {
      setBusy(false);
    }
  };

  const reverse = async (nextLat: number, nextLng: number) => {
    setPlace({
      label: `${nextLat.toFixed(6)}, ${nextLng.toFixed(6)}`,
      lat: nextLat,
      lng: nextLng,
    });
    setZoom(PLACE_ZOOM);
    try {
      const res = await api.get<MapPlace>('/geo/reverse', {
        params: { lat: nextLat, lng: nextLng },
      });
      setPlace(res.data);
      setQuery(res.data.label);
    } catch {
      // Coordinates are already pinned even if reverse geocoding fails.
    }
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setError('Trình duyệt không hỗ trợ định vị');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void reverse(position.coords.latitude, position.coords.longitude);
      },
      () => setError('Không lấy được vị trí hiện tại'),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  if (!open || !mounted) return null;

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const coords = parseLatLng(query);
    if (coords) {
      setResults([]);
      void reverse(coords.lat, coords.lng);
      return;
    }
    if (query.trim().length >= 3) void search(query);
    else setError(`Nhập địa chỉ, hoặc tọa độ dạng ${COORD_HINT}`);
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div className="flex h-[100dvh] w-full max-w-xl flex-col bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] shadow-2xl dark:bg-[#102018] sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">Ghim vị trí hộ dân</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Chạm vào bản đồ để ghim. Có thể dán tọa độ dạng {COORD_HINT} rồi bấm Tìm.
            </p>
          </div>
          <button type="button" className="text-sm text-zinc-500" onClick={onClose}>
            Đóng
          </button>
        </div>
        <form onSubmit={submitSearch} className="mb-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-base outline-none focus:border-[#1f7a45] dark:border-white/10 dark:bg-white/5"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Địa chỉ hoặc tọa độ"
            />
          </div>
          <Button type="submit" disabled={busy}>
            Tìm
          </Button>
        </form>
        {results.length > 0 ? (
          <div className="mb-3 max-h-24 space-y-1 overflow-auto">
            {results.map((item) => (
              <button
                key={`${item.lat}-${item.lng}-${item.label}`}
                type="button"
                className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[#e7f6ec] dark:hover:bg-white/5"
                onClick={() => {
                  setPlace(item);
                  setQuery(item.label);
                  setZoom(PLACE_ZOOM);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-2xl sm:h-72 sm:flex-none">
          <LocationMap
            place={place}
            zoom={zoom}
            onPick={(nextLat, nextLng) => void reverse(nextLat, nextLng)}
          />
        </div>
        <div className="mt-3 rounded-2xl bg-zinc-50 p-3 text-sm dark:bg-white/5">
          <p className="flex items-start gap-2 font-medium">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1f7a45]" />
            <span className="line-clamp-2">{place.label}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {place.lat.toFixed(6)}, {place.lng.toFixed(6)}
          </p>
        </div>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={locate}>
            <LocateFixed className="h-4 w-4" />
            Vị trí hiện tại
          </Button>
          <Button type="button" variant="soft" onClick={() => openGoogleMaps(place)}>
            Mở Google Maps
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm(place);
              onClose();
            }}
          >
            Dùng vị trí này
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
