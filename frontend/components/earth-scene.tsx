"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import type { Location } from "@/lib/types";

const globePosition=(lat:number,lon:number,radius=2.04):[number,number,number]=>{const phi=(90-lat)*Math.PI/180;const theta=(lon+180)*Math.PI/180;return[-radius*Math.sin(phi)*Math.cos(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.sin(theta)]};
function Globe({location,reduced}:{location:Location;reduced:boolean}){const marker=globePosition(location.latitude,location.longitude);return <><ambientLight intensity={.55}/><directionalLight position={[4,3,5]} intensity={3} color="#bbddff"/><mesh><sphereGeometry args={[2,64,64]}/><meshStandardMaterial color="#082e52" roughness={.6} metalness={.18}/></mesh><mesh><sphereGeometry args={[2.012,40,24]}/><meshBasicMaterial color="#3ee8c4" wireframe transparent opacity={.16}/></mesh><mesh position={marker}><sphereGeometry args={[.065,20,20]}/><meshBasicMaterial color="#ffb86b"/><Html center distanceFactor={8}><div className="globe-label"><strong>{location.name}</strong><span>{location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°</span></div></Html></mesh><Stars radius={18} depth={12} count={reduced?250:900} factor={2} fade speed={reduced?0:.2}/><OrbitControls enablePan={false} minDistance={4.2} maxDistance={8} autoRotate={!reduced} autoRotateSpeed={.35}/></>}
export default function EarthScene({location,reduced=false}:{location:Location;reduced?:boolean}){return <div className="earth-canvas" role="img" aria-label={`Interactive globe centered on ${location.name}`}><Canvas dpr={[1,1.5]} camera={{position:[0,0,5.4],fov:45}} frameloop={reduced?"demand":"always"} gl={{antialias:true,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping}}><Globe location={location} reduced={reduced}/></Canvas></div>}

