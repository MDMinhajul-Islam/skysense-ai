"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import { Component, useMemo, useRef } from "react";
import * as THREE from "three";

type SceneType="clear"|"clouds"|"rain"|"storm"|"snow"|"fog";
const sceneType=(code:number):SceneType=>code===0?"clear":code<=3?"clouds":code<=48?"fog":code<=67||code<=82?"rain":code<=77||code<=86?"snow":"storm";

function Cloud({position,scale=1}:{position:[number,number,number];scale?:number}){
  return <Float speed={0.5} rotationIntensity={0.05} floatIntensity={0.16}><group position={position} scale={scale}>{[[-.75,0,0],[0,0.1,0],[.7,-.05,.05],[-.15,.35,.02]].map((p,i)=><mesh key={i} position={p as [number,number,number]}><sphereGeometry args={[.72,24,16]}/><meshStandardMaterial color="#dceaf2" transparent opacity={0.48} roughness={1}/></mesh>)}</group></Float>
}
function Precipitation({snow=false,count=260}:{snow?:boolean;count?:number}){
  const ref=useRef<THREE.Points>(null);
  const positions=useMemo(()=>{const data=new Float32Array(count*3);const seeded=(value:number)=>{const x=Math.sin(value*12.9898)*43758.5453;return x-Math.floor(x)};for(let i=0;i<count;i++){data[i*3]=(seeded(i+1)-.5)*12;data[i*3+1]=seeded(i+101)*9-3;data[i*3+2]=(seeded(i+211)-.5)*6}return data},[count]);
  useFrame((_,delta)=>{if(!ref.current)return;const array=ref.current.geometry.attributes.position.array as Float32Array;for(let i=1;i<array.length;i+=3){array[i]-=delta*(snow?0.55:5);if(array[i]<-4)array[i]=5}ref.current.geometry.attributes.position.needsUpdate=true});
  return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color={snow?"#f4fbff":"#76d5ff"} size={snow?.065:.025} transparent opacity={.8} sizeAttenuation/></points>
}
function Atmosphere({code,isDay,reduced}:{code:number;isDay:boolean;reduced:boolean}){
  const type=sceneType(code);const night=!isDay;
  return <>
    <color attach="background" args={[night?"#020916":type==="clear"?"#157bdc":type==="storm"?"#111827":"#315b77"]}/>
    <fog attach="fog" args={[type==="fog"?"#91a8b5":night?"#020916":"#3a6680",5,type==="fog"?12:24]}/>
    <ambientLight intensity={night?.35:1.15}/><directionalLight position={[-4,5,3]} intensity={night?.5:2.4} color={night?"#85a7ff":"#fff4d2"}/>
    <mesh position={[isDay?-4:4,2.5,-5]}><sphereGeometry args={[1.05,32,32]}/><meshBasicMaterial color={isDay?"#ffe69a":"#c5d4ff"}/></mesh>
    {!isDay&&<Sparkles count={reduced?25:90} scale={[13,7,5]} size={1.6} speed={reduced?0:.15} color="#dce7ff"/>}
    {(type==="clouds"||type==="rain"||type==="storm"||type==="snow")&&<><Cloud position={[-2.5,1,-2]} scale={1.3}/><Cloud position={[2.4,1.8,-3]} scale={1.1}/><Cloud position={[.4,2.5,-5]} scale={1.5}/></>}
    {!reduced&&type==="rain"&&<Precipitation/>}{!reduced&&type==="storm"&&<Precipitation count={380}/>} {!reduced&&type==="snow"&&<Precipitation snow/>}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-3.7,0]}><circleGeometry args={[16,64]}/><meshStandardMaterial color={night?"#07162c":"#0a6b9f"} roughness={.25} metalness={.1}/></mesh>
  </>;
}

class SceneBoundary extends Component<{children:React.ReactNode;fallback:React.ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?this.props.fallback:this.props.children}}

export default function WeatherScene({code,isDay,reduced=false}:{code:number;isDay:boolean;reduced?:boolean}){
  const fallback=<div className={`scene-fallback weather-${sceneType(code)} ${isDay?"day":"night"}`} role="img" aria-label={`Atmospheric ${sceneType(code)} weather illustration`}/>;
  return <SceneBoundary fallback={fallback}><div className="weather-canvas" role="img" aria-label={`Procedural ${sceneType(code)} weather scene`}><Canvas dpr={[1,1.5]} camera={{position:[0,0,8],fov:48}} frameloop={reduced?"demand":"always"} gl={{antialias:true,powerPreference:"high-performance"}}><Atmosphere code={code} isDay={isDay} reduced={reduced}/></Canvas></div></SceneBoundary>;
}

