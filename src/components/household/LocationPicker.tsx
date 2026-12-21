import { Button } from '@/components/ui';
import api from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { MapPlace, openGoogleMaps } from '@/lib/maps';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import dynamic from 'next/dynamic';
import { FormEvent, useEffect, useState } from 'react';

const LocationMap = dynamic(() => import('./LocationMap'), { ssr: false });

const VIETNAM: MapPlace = {
  label: 'Việt Nam',
  lat: 14.0583,
  lng: 108.2772,
};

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
  const [results, setResults] = useState<MapPlace[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery(address);
    setError('');
    setResults([]);
    if (lat != null && lng != null) {
      setPlace({ label: address || `${lat}, ${lng}`, lat, lng });
      return;
    }
    if (address.trim().length >= 3) {
      void search(address);
      return;
    }
    setPlace(VIETNAM);
    // Search when the picker opens with the current address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, address, lat, lng]);

  const search = async (value: string) => {
    try {
      setBusy(true);
      setError('');
      const res = await api.get<MapPlace[]>('/geo/search', { params: { q: value } });
      setResults(res.data);
      if (res.data[0]) setPlace(res.data[0]);
      else setError('Không tìm thấy địa chỉ này. Hãy ghim trực tiếp trên bản đồ.');
    } catch (err) {
      setError(errorMessage(err, 'Không tìm được địa chỉ'));
    } finally {
      setBusy(false);
    }
  };

  const reverse = async (nextLat: number, nextLng: number) => {
    try {
      const res = await api.get<MapPlace>('/geo/reverse', {
        params: { lat: nextLat, lng: nextLng },
      });
      setPlace(res.data);
      setQuery(res.data.label);
    } catch {
      setPlace({
        label: `${nextLat.toFixed(6)}, ${nextLng.toFixed(6)}`,
        lat: nextLat,
        lng: nextLng,
      });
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

  if (!open) return null;

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length >= 3) void search(query);
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-end justify-center bg-black/50 p-3 sm:items-center">
      <div className="w-full max-w-xl rounded-3xl bg-white p-4 shadow-2xl dark:bg-[#102018] sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">Ghim vị trí hộ dân</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Chọn điểm trên bản đồ, rồi mở Google Maps đúng vị trí ghim.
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
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1f7a45] dark:border-white/10 dark:bg-white/5"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm địa chỉ"
            />
          </div>
          <Button type="submit" disabled={busy}>
            Tìm
          </Button>
        </form>
        {results.length > 0 ? (
          <div className="mb-3 max-h-28 space-y-1 overflow-auto">
            {results.map((item) => (
              <button
                key={`${item.lat}-${item.lng}-${item.label}`}
                type="button"
                className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[#e7f6ec] dark:hover:bg-white/5"
                onClick={() => {
                  setPlace(item);
                  setQuery(item.label);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <LocationMap place={place} onPick={(nextLat, nextLng) => void reverse(nextLat, nextLng)} />
        <div className="mt-3 rounded-2xl bg-zinc-50 p-3 text-sm dark:bg-white/5">
          <p className="flex items-start gap-2 font-medium">
            <MapPin className="mt-0.5 h-4 w-4 text-[#1f7a45]" />
            {place.label}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {place.lat.toFixed(6)}, {place.lng.toFixed(6)}
          </p>
        </div>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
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
    </div>
  );
}
