export type MapPlace = {
  label: string;
  lat: number;
  lng: number;
};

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
