"use client";

import { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function ChangeView({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 10);
  }, [center, map]);
  return null;
}

export default function HealthcareLocator() {
  const [position, setPosition] = useState<[number, number]>([9.082, 8.6753]); // Nigeria center
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null
  );
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  // Fetch hospitals from Overpass API
  const fetchNearbyHospitals = async (lat: number, lon: number) => {
    setLoading(true);
    const query = `
      [out:json];
      (
        node["amenity"="hospital"](around:10000,${lat},${lon});
        way["amenity"="hospital"](around:10000,${lat},${lon});
        relation["amenity"="hospital"](around:10000,${lat},${lon});
      );
      out center;
    `;
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(
      query
    )}`;

    try {
      const res = await fetch(url);
      const data = await res.json();
      const hospitalsData = data.elements.map((el: any) => ({
        name: el.tags.name || "Unnamed Hospital",
        address: el.tags["addr:full"] || el.tags["addr:street"] || "No address",
        position: [el.lat || el.center.lat, el.lon || el.center.lon],
      }));
      setHospitals(hospitalsData);
    } catch (error) {
      console.error("Error fetching hospitals:", error);
    } finally {
      setLoading(false);
    }
  };

  // Search location using Nominatim
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    try {
      setLoading(true);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query + ", Nigeria"
        )}`
      );
      const results = await res.json();
      if (results.length > 0) {
        const lat = parseFloat(results[0].lat);
        const lon = parseFloat(results[0].lon);
        setPosition([lat, lon]);
        mapRef.current?.setView([lat, lon], 10);
        fetchNearbyHospitals(lat, lon);
      } else {
        alert("Location not found");
      }
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Detect user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [
            pos.coords.latitude,
            pos.coords.longitude,
          ];
          setUserLocation(coords);
          setPosition(coords);
          fetchNearbyHospitals(coords[0], coords[1]);
        },
        () => {
          console.warn("Geolocation denied. Using default Nigeria center.");
          fetchNearbyHospitals(position[0], position[1]);
        }
      );
    } else {
      console.warn("Geolocation not supported");
      fetchNearbyHospitals(position[0], position[1]);
    }
  }, []);

  // ✅ Google Maps Direction Handler
  const openGoogleMapsDirection = (hospitalPosition: [number, number]) => {
    if (!userLocation) {
      alert("Your location is not available");
      return;
    }

    const [userLat, userLon] = userLocation;
    const [hospitalLat, hospitalLon] = hospitalPosition;

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLon}&destination=${hospitalLat},${hospitalLon}&travelmode=driving`;

    window.open(googleMapsUrl, "_blank");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any city or location in Nigeria..."
          className="flex-grow px-4 py-2 border rounded-lg"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg"
          disabled={loading}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {/* Map */}
      <MapContainer
        center={position}
        zoom={6}
        scrollWheelZoom={true}
        style={{ height: "400px", width: "100%", borderRadius: "8px" }}
        whenCreated={(mapInstance) => (mapRef.current = mapInstance)}
      >
        <ChangeView center={position} />
        <TileLayer
          attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {userLocation && (
          <Marker position={userLocation}>
            <Popup>Your Location</Popup>
          </Marker>
        )}

        {hospitals.map(({ name, address, position }, idx) => (
          <Marker key={idx} position={position as [number, number]}>
            <Popup>
              <strong>{name}</strong>
              <br />
              {address}
              <br />
              <button
                className="text-blue-600 underline mt-2"
                onClick={() =>
                  openGoogleMapsDirection(position as [number, number])
                }
              >
                Get Directions
              </button>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
