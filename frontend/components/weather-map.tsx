"use client";
import { divIcon } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type { Location } from "@/lib/types";
import "leaflet/dist/leaflet.css";

const locationMarker=divIcon({className:"weather-map-marker",html:"<span aria-hidden=\"true\"></span>",iconSize:[24,30],iconAnchor:[12,28],popupAnchor:[0,-25]});

export default function WeatherMap({location}:{location:Location}) { return <MapContainer key={`${location.latitude}-${location.longitude}`} center={[location.latitude,location.longitude]} zoom={9} scrollWheelZoom={false} className="map"><TileLayer attribution={process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? "&copy; OpenStreetMap contributors"} url={process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}/><Marker position={[location.latitude,location.longitude]} icon={locationMarker} title={location.name}><Popup>{location.name}</Popup></Marker></MapContainer> }

