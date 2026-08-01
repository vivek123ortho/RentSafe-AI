import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import L from "leaflet";

const DEFAULT_CENTER = [20.5937, 78.9629]; // India
const DEFAULT_ZOOM = 5;

/**
 * Automatically zooms/pans the map to fit all given property markers.
 */
const FitBounds = ({ properties }) => {
  const map = useMap();

  useEffect(() => {
    const coords = properties
      .filter((p) => p.location?.coordinates?.length === 2)
      .map((p) => [p.location.coordinates[1], p.location.coordinates[0]]); // [lat, lng]

    if (coords.length === 0) return;
    if (coords.length === 1) {
      map.setView(coords[0], 14);
    } else {
      map.fitBounds(L.latLngBounds(coords), { padding: [40, 40] });
    }
  }, [properties, map]);

  return null;
};

const PropertiesMapView = ({ properties }) => {
  const validProperties = properties.filter((p) => p.location?.coordinates?.length === 2);

  return (
    <div className="glass-card overflow-hidden relative" style={{ height: 600 }}>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds properties={validProperties} />

        {validProperties.map((property) => (
          <Marker
            key={property._id}
            position={[property.location.coordinates[1], property.location.coordinates[0]]}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold mb-1">{property.title}</p>
                <p className="text-primary-600 font-bold mb-1">₹{property.price?.toLocaleString()}/mo</p>
                <p className="text-xs text-gray-500 mb-2">{property.area}, {property.city}</p>
                <Link to={`/properties/${property._id}`} className="text-primary-500 text-xs font-medium hover:underline">
                  View details →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {validProperties.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-black/50 text-sm text-gray-500 dark:text-gray-400 pointer-events-none">
          No properties with location data to display
        </div>
      )}
    </div>
  );
};

export default PropertiesMapView;
