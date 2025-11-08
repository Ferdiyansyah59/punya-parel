import L from 'leaflet';

let mapInstance = null;
let markersLayer = null;

export function createMap({ elementId = 'map', center = [-2.5, 118], zoom = 5 } = {}) {
  const el = document.getElementById(elementId);
  if (!el) return;

  if (mapInstance) {
    setTimeout(() => mapInstance.invalidateSize(), 200);
    return mapInstance;
  }

  mapInstance = L.map(elementId, {
    scrollWheelZoom: true,
    zoomControl: true,
  }).setView(center, zoom);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap Contributors',
  }).addTo(mapInstance);

  markersLayer = L.layerGroup().addTo(mapInstance);

  // 🧭 biar map tidak nimpa header saat scroll
  el.style.position = 'relative';
  el.style.zIndex = '1';
  return mapInstance;
}

export function addMarker({ lat, lng, title = '', popupHtml = '' }) {
  if (!mapInstance) return;
  const marker = L.marker([lat, lng]);
  if (popupHtml) marker.bindPopup(popupHtml);
  marker.addTo(markersLayer);
  return marker;
}

export function clearMarkers() {
  if (markersLayer) markersLayer.clearLayers();
}

export function fitMapToMarkers() {
  if (!mapInstance || !markersLayer) return;
  const layers = markersLayer.getLayers();
  if (!layers.length) return;
  const bounds = L.featureGroup(layers).getBounds();
  mapInstance.fitBounds(bounds.pad(0.2));
}

export function destroyMap() {
  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
    markersLayer = null;
  }
}
