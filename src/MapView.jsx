import { useEffect, useState } from "react";
import "./MapView.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

const API_KEY = import.meta.env.VITE_ORS_API_KEY;
const DEFAULT_POSITION = [12.9716, 77.5946];

function LocationUpdater({ position, route }) {
  const map = useMap();

  useEffect(() => {
    if (route?.length) {
      map.fitBounds(route, { padding: [30, 30] });
    } else if (position) {
      map.setView(position, 16);
    }
  }, [position, route, map]);

  return null;
}

export default function MapView() {
  const [position, setPosition] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState("");
  const [destinationLat, setDestinationLat] = useState("12.2958");
  const [destinationLon, setDestinationLon] = useState("76.6394");
  const [placeQuery, setPlaceQuery] = useState("");
const [placeResults, setPlaceResults] = useState([]);
const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [route, setRoute] = useState([]);
  const [distance, setDistance] = useState(null);
  const [duration, setDuration] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tracking) return;

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setTracking(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (location) => {
        setPosition([
          location.coords.latitude,
          location.coords.longitude,
        ]);
        setError("");
      },
      (err) => {
        setError(`GPS error: ${err.message}`);
        setTracking(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [tracking]);

  async function searchPlaces() {
  const query = placeQuery.trim();

  if (!query) {
    setError("Enter a place name, such as Mysuru, Karnataka.");
    return;
  }

  if (!API_KEY) {
    setError("API key missing. Check VITE_ORS_API_KEY in your .env file.");
    return;
  }

  setError("");
  setPlaceResults([]);
  setSearchingPlaces(true);

  try {
    const url = new URL(
      "https://api.heigit.org/pelias/v1/search"
    );

    url.searchParams.set("text", `${query}, India`);
    url.searchParams.set("size", "5");
    url.searchParams.set("boundary.country", "IND");
    url.searchParams.set("api_key", API_KEY);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Place search failed with HTTP ${response.status}. Check API access and quota.`
      );
    }

    const data = await response.json();

    const results = (data.features || [])
      .filter((feature) => {
        const coordinates = feature.geometry?.coordinates;
        return (
          Array.isArray(coordinates) &&
          coordinates.length >= 2 &&
          Number.isFinite(coordinates[0]) &&
          Number.isFinite(coordinates[1])
        );
      })
      .map((feature, index) => ({
        id: `${index}-${feature.properties?.gid || ""}`,
        label:
          feature.properties?.label ||
          feature.properties?.name ||
          query,
        lon: feature.geometry.coordinates[0],
        lat: feature.geometry.coordinates[1],
      }));

    setPlaceResults(results);

    if (results.length === 0) {
      setError("No places found. Try a more specific name.");
    }
  } catch (err) {
    setError(
      `${err.message} If you see a CORS error, use a backend proxy.`
    );
  } finally {
    setSearchingPlaces(false);
  }
}

function selectPlace(place) {
  setDestinationLat(String(place.lat));
  setDestinationLon(String(place.lon));
  setPlaceResults([]);
  setError("");
}
function clearRoute() {
  setRoute([]);
  setDistance(null);
  setDuration(null);
  setError("");
}
  async function getRoute() {
    setError("");
    setRoute([]);
    setDistance(null);
    setDuration(null);

    if (!API_KEY) {
      setError("API key missing. Check VITE_ORS_API_KEY in your .env file.");
      return;
    }

    const lat = Number(destinationLat);
    const lon = Number(destinationLon);

    if (
      !destinationLat.trim() ||
      !destinationLon.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 || lat > 90 ||
      lon < -180 || lon > 180
    ) {
      setError("Enter a valid destination latitude and longitude.");
      return;
    }

    const start = position || DEFAULT_POSITION;

    if (Math.abs(start[0] - lat) < 0.00001 &&
        Math.abs(start[1] - lon) < 0.00001) {
      setError("Choose a destination different from the start.");
      return;
    }

    setLoading(true);

    try {
      const url = new URL(
        "https://api.heigit.org/openrouteservice/v2/directions/driving-car"
      );

      url.searchParams.set(
        "start",
        `${start[1]},${start[0]}`
      );
      url.searchParams.set("end", `${lon},${lat}`);
      url.searchParams.set("api_key", API_KEY);

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Routing service returned HTTP ${response.status}. Check your key, quota, and API access.`
        );
      }

      const data = await response.json();
      const coordinates = data.features?.[0]?.geometry?.coordinates;
      const summary = data.features?.[0]?.properties?.summary;

      if (!coordinates?.length || !summary) {
        throw new Error("No route found for those coordinates.");
      }

      // API coordinates are [longitude, latitude].
      const routePoints = coordinates.map(([x, y]) => [y, x]);

      setRoute(routePoints);
      setDistance((summary.distance / 1000).toFixed(2));
      setDuration((summary.duration / 60).toFixed(0));
    } catch (err) {
      setError(
        `${err.message}. If the browser reports a CORS error, routing must be called through a backend proxy.`
      );
    } finally {
      setLoading(false);
    }
  }

  const mapPosition = position || DEFAULT_POSITION;

  return (
    <div style={{ padding: 16 }}>
      <h2>GPS & Vehicle Tracking</h2>

      <button onClick={() => setTracking((value) => !value)}>
        {tracking ? "Stop GPS Tracking" : "Start GPS Tracking"}
      </button>

      <p>
        {position
          ? `Latitude: ${position[0].toFixed(6)} | Longitude: ${position[1].toFixed(6)}`
          : "Using demo start location until GPS is available."}
      </p>

      <h3>Find a driving route</h3>

<div style={{ marginBottom: 16 }}>
  <label>
    Search destination by name:
    <input
      type="text"
      value={placeQuery}
      onChange={(e) => setPlaceQuery(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") searchPlaces();
      }}
      placeholder="e.g. Mysuru, Bengaluru"
    />
  </label>

  <button
    onClick={searchPlaces}
    disabled={searchingPlaces}
    style={{ marginLeft: 8 }}
  >
    {searchingPlaces ? "Searching..." : "Search Place"}
  </button>

  {placeResults.length > 0 && (
    <div>
      <p>Select your destination:</p>
      {placeResults.map((place) => (
        <button
          key={place.id}
          onClick={() => selectPlace(place)}
          style={{
            display: "block",
            marginBottom: 6,
            textAlign: "left",
          }}
        >
          {place.label}
        </button>
      ))}
    </div>
  )}
</div>
      <label>
        Destination latitude:
        <input
          type="number"
          step="any"
          value={destinationLat}
          onChange={(e) => setDestinationLat(e.target.value)}
        />
      </label>

      <br />

      <label>
        Destination longitude:
        <input
          type="number"
          step="any"
          value={destinationLon}
          onChange={(e) => setDestinationLon(e.target.value)}
        />
      </label>

      <br />

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
  <button onClick={getRoute} disabled={loading}>
    {loading ? "Finding route..." : "Get Route"}
  </button>

  <button onClick={clearRoute} disabled={loading}>
    Clear Route
  </button>
</div>

      {distance !== null && (
        <p>
          Route distance: {distance} km | Estimated driving time: {duration} minutes
        </p>
      )}

      {error && <p style={{ color: "red" }}>{error}</p>}

      <MapContainer
        center={mapPosition}
        zoom={13}
        style={{ height: 500, width: "100%", marginTop: 16 }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LocationUpdater position={position} route={route} />

        <Marker position={mapPosition}>
  <Popup>
    <strong>Vehicle Location</strong>
    <br />
    {position ? "Live GPS position" : "Demo start position"}
  </Popup>
</Marker>

        {destinationLat.trim() !== "" &&
  destinationLon.trim() !== "" &&
  Number.isFinite(Number(destinationLat)) &&
  Number.isFinite(Number(destinationLon)) &&
  Number(destinationLat) >= -90 &&
  Number(destinationLat) <= 90 &&
  Number(destinationLon) >= -180 &&
  Number(destinationLon) <= 180 && (
    <Marker
      position={[
        Number(destinationLat),
        Number(destinationLon),
      ]}
    >
      <Popup>
        <strong>Destination</strong>
        <br />
        {placeQuery || "Selected destination"}
      </Popup>
    </Marker>
  )}

        {route.length > 0 && (
          <Polyline positions={route} pathOptions={{ color: "blue", weight: 5 }} />
        )}
      </MapContainer>
    </div>
  );
}