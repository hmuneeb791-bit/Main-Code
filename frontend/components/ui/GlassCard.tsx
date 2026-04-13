"use client";
import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

export default function GlassCard({ children, className = "", onClick, hover = false }: Props) {
  return (
    <div
      className={`glass ${hover ? "glass-hover cursor-pointer" : ""} p-6 ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
