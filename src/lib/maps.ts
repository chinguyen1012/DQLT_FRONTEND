export type MapPlace = {
  label: string;
  lat: number;
  lng: number;
};

export const COORD_HINT =
  '14.752971, 113.774929 hoặc 10°56\'09.5"N 106°41\'54.7"E';

export function formatLatLng(lat: number, lng: number) {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

function inRange(lat: number, lng: number) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function roundCoord(value: number) {
  return Number(value.toFixed(6));
}

function parseDecimalLatLng(value: string) {
  const match = value
    .trim()
    .match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!inRange(lat, lng)) return null;
  return { lat: roundCoord(lat), lng: roundCoord(lng) };
}

function normalizeCoordText(value: string) {
  return value
    .trim()
    .replace(/[º˚]/g, '°')
    .replace(/[′’]/g, "'")
    .replace(/[″”“]/g, '"')
    .replace(/,/g, ' ');
}

function hemisphereAxis(hemi?: string) {
  if (!hemi) return null;
  const key = hemi.toUpperCase();
  if (key === 'N' || key === 'S' || key === 'B') return 'lat';
  if (key === 'E' || key === 'W' || key === 'Đ' || key === 'D' || key === 'T') {
    return 'lng';
  }
  return null;
}

function hemisphereSign(hemi?: string) {
  if (!hemi) return 1;
  const key = hemi.toUpperCase();
  if (key === 'S' || key === 'W' || key === 'T') return -1;
  return 1;
}

function dmsToDecimal(deg: number, min: number, sec: number, hemi?: string) {
  if (min < 0 || min >= 60 || sec < 0 || sec >= 60) return null;
  const sign = deg < 0 ? -1 : hemisphereSign(hemi);
  return sign * (Math.abs(deg) + min / 60 + sec / 3600);
}

function parseDmsLatLng(value: string) {
  const text = normalizeCoordText(value);
  const partRe =
    /(-?\d+(?:\.\d+)?)\s*°\s*(?:(\d+(?:\.\d+)?)\s*'\s*)?(?:(\d+(?:\.\d+)?)\s*"\s*)?\s*([NSEWBĐTDtbđ]?)/gi;
  const parts: Array<{
    value: number;
    axis: 'lat' | 'lng' | null;
  }> = [];
  let match: RegExpExecArray | null;
  while ((match = partRe.exec(text))) {
    const deg = Number(match[1]);
    const min = match[2] ? Number(match[2]) : 0;
    const sec = match[3] ? Number(match[3]) : 0;
    const hemi = match[4] || undefined;
    const decimal = dmsToDecimal(deg, min, sec, hemi);
    if (decimal == null) return null;
    parts.push({ value: decimal, axis: hemisphereAxis(hemi) });
  }
  if (parts.length !== 2) return null;
  partRe.lastIndex = 0;
  if (text.replace(partRe, '').replace(/[\s;]/g, '')) return null;

  const first = parts[0];
  const second = parts[1];
  if (first.axis && second.axis && first.axis === second.axis) return null;
  const swapped = first.axis === 'lng' || second.axis === 'lat';
  const lat = swapped ? second.value : first.value;
  const lng = swapped ? first.value : second.value;
  if (!inRange(lat, lng)) return null;
  return { lat: roundCoord(lat), lng: roundCoord(lng) };
}

export function parseLatLng(value: string) {
  return parseDecimalLatLng(value) || parseDmsLatLng(value);
}

export function googleMapsUrl(place: {
  lat?: number | null;
  lng?: number | null;
  address?: string;
}) {
  if (place.lat != null && place.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
  }
  const query = place.address?.trim();
  if (!query) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function openGoogleMaps(place: {
  lat?: number | null;
  lng?: number | null;
  address?: string;
}) {
  window.open(googleMapsUrl(place), '_blank', 'noopener,noreferrer');
}
