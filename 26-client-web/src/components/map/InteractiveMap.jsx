"use client";

import { useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet default marker icons for bundlers/Next.js
// (leaflet/default_icon_fix does not exist in the leaflet package, so we set
//  the default icon from the actual bundled images instead.)
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

function LocationMarker({ position, onPositionChange, onLocationSelect }) {
  useMapEvents({
    click(event) {
      const nextPosition = [event.latlng.lat, event.latlng.lng];
      onPositionChange(nextPosition);
      onLocationSelect?.(event.latlng.lat, event.latlng.lng);
    },
  });

  return (
    <Marker position={position}>
      <Popup>موقعیت انتخاب شده</Popup>
    </Marker>
  );
}

export default function InteractiveMap({ onLocationSelect }) {
  const [position, setPosition] = useState([34.3419, 62.2031]); // Default map center

  return (
    <div className="w-full h-72 rounded-xl overflow-hidden shadow-inner border border-gray-200 z-0">
      <MapContainer
        center={position}
        zoom={13}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker
          position={position}
          onPositionChange={setPosition}
          onLocationSelect={onLocationSelect}
        />
      </MapContainer>
    </div>
  );
}