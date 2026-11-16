
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";

// Fix Leaflet marker icons in Vite.
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Automatically fit map to displayed locations.
function FitMap({ coordinates }) {
  const map = useMap();

  useEffect(() => {
    if (!coordinates.length) return;

    if (coordinates.length === 1) {
      map.setView(coordinates[0], 12);
      return;
    }

    map.fitBounds(L.latLngBounds(coordinates), {
      padding: [40, 40],
      maxZoom: 13,
    });
  }, [coordinates, map]);

  return null;
}

export default function CustomerShipmentMap({
  shipment,
}) {
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Convert GeoJSON [longitude, latitude]
  // into Leaflet [latitude, longitude].
  const locations = useMemo(() => {
    const warehouseCoordinates =
      shipment?.warehouse?.location?.coordinates;

    const warehouse =
      Array.isArray(warehouseCoordinates) &&
      warehouseCoordinates.length === 2
        ? {
            name: shipment.warehouse.name || "Warehouse",
            position: [
              warehouseCoordinates[1],
              warehouseCoordinates[0],
            ],
            type: "warehouse",
          }
        : null;

    const stops = (shipment?.stops || [])
      .filter((stop) => {
        const coordinates = stop.location?.coordinates;

        return (
          Array.isArray(coordinates) &&
          coordinates.length === 2
        );
      })
      .map((stop, index) => ({
        name: stop.village || `Delivery Stop ${index + 1}`,
        position: [
          stop.location.coordinates[1],
          stop.location.coordinates[0],
        ],
        type: "delivery",
        sequence: stop.sequence,
        status: stop.status,
      }))
      .sort((a, b) => a.sequence - b.sequence);

    return {
      warehouse,
      stops,
      all: [
        ...(warehouse ? [warehouse] : []),
        ...stops,
      ],
    };
  }, [shipment]);

  // Calculate a road route for this customer's locations only.
  useEffect(() => {
    const controller = new AbortController();

    const calculateRoute = async () => {
      setRouteCoordinates([]);
      setRouteInfo(null);
      setError("");

      if (locations.all.length < 2) {
        return;
      }

      try {
        setLoading(true);

        const coordinates = locations.all
          .map(
            (location) =>
              `${location.position[1]},${location.position[0]}`
          )
          .join(";");

        const url =
          `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;

        const response = await fetch(url, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to calculate delivery route.");
        }

        const data = await response.json();

        if (data.code !== "Ok" || !data.routes?.length) {
          throw new Error("No road route found.");
        }

        const route = data.routes[0];

        const roadCoordinates =
          route.geometry.coordinates.map(
            ([longitude, latitude]) => [
              latitude,
              longitude,
            ]
          );

        setRouteCoordinates(roadCoordinates);

        setRouteInfo({
          distance: (route.distance / 1000).toFixed(1),
          duration: Math.round(route.duration / 60),
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Customer route error:", err);
          setError(
            "Road route unavailable. Showing delivery locations instead."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    calculateRoute();

    return () => controller.abort();
  }, [locations]);

  const mapCoordinates = useMemo(() => {
    return routeCoordinates.length
      ? routeCoordinates
      : locations.all.map((location) => location.position);
  }, [routeCoordinates, locations]);

  if (!locations.all.length) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-xl border border-white/10 bg-[#171817] p-5 text-center">
        <p className="text-sm text-gray-400">
          Delivery location coordinates are not available yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#171817]">
        <div className="h-[300px] w-full">
          <MapContainer
            center={locations.all[0].position}
            zoom={10}
            scrollWheelZoom
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {locations.warehouse && (
              <Marker position={locations.warehouse.position}>
                <Popup>
                  <strong>Starting Warehouse</strong>
                  <br />
                  {locations.warehouse.name}
                </Popup>
              </Marker>
            )}

            {locations.stops.map((stop, index) => (
              <Marker
                key={`${stop.sequence}-${index}`}
                position={stop.position}
              >
                <Popup>
                  <strong>{stop.name}</strong>
                  <br />
                  Stop {stop.sequence}
                  <br />
                  Status: {stop.status}
                </Popup>
              </Marker>
            ))}

            {routeCoordinates.length > 0 && (
              <Polyline
                positions={routeCoordinates}
                pathOptions={{
                  color: "#C6F135",
                  weight: 5,
                  opacity: 0.9,
                }}
              />
            )}

            <FitMap coordinates={mapCoordinates} />
          </MapContainer>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap gap-3 text-gray-400">
          <span>
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#C6F135]" />
            Warehouse
          </span>

          <span>
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-blue-400" />
            Your delivery stops
          </span>
        </div>

        {loading && (
          <span className="text-[#C6F135]">
            Calculating road route...
          </span>
        )}

        {routeInfo && (
          <span className="text-gray-300">
            {routeInfo.distance} km · {routeInfo.duration} min
          </span>
        )}
      </div>

      {error && (
        <p className="text-xs text-amber-400">{error}</p>
      )}

      <div className="rounded-xl border border-white/10 bg-[#171817] p-4">
        <h5 className="mb-3 text-sm font-semibold text-white">
          Your Delivery Stops
        </h5>

        {locations.stops.map((stop, index) => (
          <div
            key={`${stop.sequence}-${index}`}
            className="flex items-center justify-between gap-3 border-b border-white/5 py-3 last:border-0"
          >
            <div>
              <p className="text-sm text-gray-200">
                {stop.sequence}. {stop.name}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Delivery destination
              </p>
            </div>

            <span className="rounded-full bg-[#C6F135]/10 px-2.5 py-1 text-xs text-[#C6F135]">
              {stop.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
