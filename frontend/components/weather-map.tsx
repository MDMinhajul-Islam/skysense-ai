"use client";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type { Location } from "@/lib/types";
import "leaflet/dist/leaflet.css";
export default function WeatherMap({location}:{location:Location}) { return <MapContainer key={`${location.latitude}-${location.longitude}`} center={[location.latitude,location.longitude]} zoom={9} scrollWheelZoom={false} className="map"><TileLayer attribution={process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? "&copy; OpenStreetMap contributors"} url={process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}/><Marker position={[location.latitude,location.longitude]}><Popup>{location.name}</Popup></Marker></MapContainer> }

