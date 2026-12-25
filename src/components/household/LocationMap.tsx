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
  zoom,
  onPick,
}: {
  place: MapPlace;
  zoom: number;
  onPick: (lat: number, lng: number) => void;
}) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    if (!nodeRef.current || mapRef.current) return;
    const map = L.map(nodeRef.current, {
      zoomControl: true,
      attributionControl: true,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    }).setView([place.lat, place.lng], zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    const marker = L.marker([place.lat, place.lng], {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);
    marker.on('dragend', () => {
      const next = marker.getLatLng();
      onPickRef.current(next.lat, next.lng);
    });
    map.on('click', (event: L.LeafletMouseEvent) => {
      marker.setLatLng(event.latlng);
      onPickRef.current(event.latlng.lat, event.latlng.lng);
    });
    mapRef.current = map;
    markerRef.current = marker;

    let alive = true;
    const refresh = () => {
      if (!alive || mapRef.current !== map) return;
      map.invalidateSize();
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(nodeRef.current);
    window.addEventListener('resize', refresh);
    window.visualViewport?.addEventListener('resize', refresh);
    const timers = [window.setTimeout(refresh, 80), window.setTimeout(refresh, 320)];

    return () => {
      alive = false;
      observer.disconnect();
      window.removeEventListener('resize', refresh);
      window.visualViewport?.removeEventListener('resize', refresh);
      timers.forEach((timer) => window.clearTimeout(timer));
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
    map.setView([place.lat, place.lng], zoom, { animate: false });
    let alive = true;
    const refresh = () => {
      if (!alive || mapRef.current !== map) return;
      map.invalidateSize({ animate: false });
    };
    refresh();
    const timers = [window.setTimeout(refresh, 80), window.setTimeout(refresh, 320)];
    return () => {
      alive = false;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [place.lat, place.lng, zoom]);

  return <div ref={nodeRef} className="dqlt-location-map absolute inset-0" />;
}
