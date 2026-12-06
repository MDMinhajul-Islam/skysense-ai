"use client";

import { AlertTriangle, LoaderCircle, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  return <button className={`ui-button ${variant} ${size} ${className}`} {...props}>{children}</button>;
}

export function Badge({children, tone = "neutral"}:{children:React.ReactNode;tone?:"neutral"|"good"|"warn"|"info"}) {
  return <span className={`ui-badge ${tone}`}>{children}</span>;
}

export function Skeleton({className=""}:{className?:string}) { return <div className={`ui-skeleton ${className}`} aria-hidden="true"/>; }

export function LoadingState({label="Loading weather intelligence"}:{label?:string}) {
  return <div className="state-panel" role="status"><LoaderCircle className="spin"/><p>{label}</p></div>;
}

export function ErrorState({message,onRetry}:{message:string;onRetry?:()=>void}) {
  return <div className="state-panel error" role="alert"><AlertTriangle/><h2>We lost the weather signal</h2><p>{message}</p>{onRetry&&<Button onClick={onRetry}>Try again</Button>}</div>;
}

type ToastItem={id:number;message:string;tone:"good"|"warn"};
const ToastContext=createContext<(message:string,tone?:"good"|"warn")=>void>(()=>{});
export function useToast(){return useContext(ToastContext)}
export function ToastProvider({children}:{children:React.ReactNode}){
  const [items,setItems]=useState<ToastItem[]>([]);
  const toast=useCallback((message:string,tone:"good"|"warn"="good")=>{
    const id=Date.now();setItems(current=>[...current,{id,message,tone}]);
    window.setTimeout(()=>setItems(current=>current.filter(item=>item.id!==id)),4200);
  },[]);
  const value=useMemo(()=>toast,[toast]);
  return <ToastContext.Provider value={value}>{children}<div className="toast-region" aria-live="polite"><AnimatePresence>{items.map(item=><motion.div key={item.id} className={`toast ${item.tone}`} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,x:20}}><span>{item.message}</span><button onClick={()=>setItems(current=>current.filter(i=>i.id!==item.id))} aria-label="Dismiss notification"><X/></button></motion.div>)}</AnimatePresence></div></ToastContext.Provider>;
}

export function SectionHeading({eyebrow,title,description,action}:{eyebrow:string;title:string;description?:string;action?:React.ReactNode}){
  return <header className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</header>;
}

