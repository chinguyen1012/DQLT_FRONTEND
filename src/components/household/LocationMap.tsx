import { MapPlace } from '@/lib/maps';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

const pinIcon = L.divIcon({
  className: '',
  html: '<div style="width:22px;height:22px;border-radius:999px;background:#1f7a45;border:3px solid white;box-shadow:0 8px 18px rgba(8,30,18,.35)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export default function LocationMap({
  place,
  onPick,
}: {
  place: MapPlace;
  onPick: (lat: number, lng: number) => void;
}) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!nodeRef.current || mapRef.current) return;
    const map = L.map(nodeRef.current, { zoomControl: true }).setView(
      [place.lat, place.lng],
      16,
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    const marker = L.marker([place.lat, place.lng], {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);
    marker.on('dragend', () => {
      const next = marker.getLatLng();
      onPick(next.lat, next.lng);
    });
    map.on('click', (event: L.LeafletMouseEvent) => {
      marker.setLatLng(event.latlng);
      onPick(event.latlng.lat, event.latlng.lng);
    });
    mapRef.current = map;
    markerRef.current = marker;
    window.setTimeout(() => map.invalidateSize(), 80);
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Map is created once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([place.lat, place.lng]);
    map.setView([place.lat, place.lng], Math.max(map.getZoom(), 16));
  }, [place.lat, place.lng]);

  return <div ref={nodeRef} className="h-64 w-full overflow-hidden rounded-2xl" />;
}
