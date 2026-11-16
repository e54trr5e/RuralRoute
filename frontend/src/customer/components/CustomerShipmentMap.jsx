
import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default Leaflet marker icons in Vite
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const defaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const warehouseIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      background:#C6F135;
      width:34px;
      height:34px;
      border-radius:50%;
      display:flex;
      align-items:center;
      justify-content:center;
      border:3px solid #171817;
      color:#0B0C0B;
      font-size:17px;
    ">W</div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

const destinationIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      background:#C6F135;
      width:34px;
      height:34px;
      border-radius:50%;
      display:flex;
      align-items:center;
      justify-content:center;
      border:3px solid #171817;
      color:#0B0C0B;
      font-size:17px;
      font-weight:bold;
    ">D</div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

// Automatically fit map to route
function FitRoute({ positions }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length > 0) {
      map.fitBounds(positions, {
        padding: [40, 40],
        maxZoom: 13,
      });
    }
  }, [map, positions]);

  return null;
}

export default function CustomerShipmentMap({
  shipment,
}) {
  if (!shipment) return null;

  const coordinates =
    shipment.customerRoute?.coordinates || [];

  const positions = coordinates
    .filter(
      (point) =>
        Array.isArray(point) &&
        point.length === 2 &&
        Number.isFinite(Number(point[0])) &&
        Number.isFinite(Number(point[1]))
    )
    .map(([lng, lat]) => [Number(lat), Number(lng)]);

  if (positions.length < 2) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#171817] p-6 text-gray-400">
        Route information is not available yet.
      </div>
    );
  }

  const warehousePosition = positions[0];
  const destinationPosition = positions[positions.length - 1];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#171817]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Shipment Route
          </h3>
          <p className="mt-1 text-sm text-gray-400">
            {shipment.warehouse?.name || "Warehouse"} to your destination
          </p>
        </div>

        <span className="rounded-full bg-[#C6F135]/10 px-3 py-1 text-xs font-medium text-[#C6F135]">
          {shipment.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 p-5">
        <div className="rounded-xl bg-[#222422] p-3">
          <p className="text-xs text-gray-400">Distance</p>
          <p className="mt-1 text-xl font-bold text-white">
            {shipment.routeDistanceKm || 0} km
          </p>
        </div>

        <div className="rounded-xl bg-[#222422] p-3">
          <p className="text-xs text-gray-400">Estimated duration</p>
          <p className="mt-1 text-xl font-bold text-white">
            {shipment.estimatedDurationMinutes || 0} min
          </p>
        </div>
      </div>

      <div className="h-[380px] w-full">
        <MapContainer
          center={positions[0]}
          zoom={10}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />

          <FitRoute positions={positions} />

          <Polyline
            positions={positions}
            pathOptions={{
              color: "#C6F135",
              weight: 5,
              opacity: 0.9,
            }}
          />

          <Marker
            position={warehousePosition}
            icon={warehouseIcon}
          >
            <Popup>
              {shipment.warehouse?.name || "Warehouse"}
            </Popup>
          </Marker>

          <Marker
            position={destinationPosition}
            icon={destinationIcon}
          >
            <Popup>
              {shipment.stops?.[0]?.village || "Delivery Destination"}
            </Popup>
          </Marker>
        </MapContainer>
      </div>

      <div className="flex flex-wrap gap-5 p-4 text-xs text-gray-400">
        <span>🟢 Warehouse</span>
        <span>🟡 Delivery destination</span>
        <span>━ Optimized route</span>
      </div>
    </div>
  );
}
