"use client";
import { ButtonHTMLAttributes, ReactNode } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "ghost" | "danger";
  loading?: boolean;
  size?: "sm" | "md" | "lg";
}

export default function Button({ children, variant = "primary", loading = false, size = "md", className = "", ...props }: Props) {
  const cls = variant === "primary" ? "btn-primary" : variant === "danger" ? "btn-danger" : "btn-ghost";
  const sz  = size === "sm" ? "!py-[6px] !px-[14px] !text-xs" : size === "lg" ? "!py-3 !px-6 !text-base" : "";
  return (
    <button className={`${cls} ${sz} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      )}
      {children}
    </button>
  );
}
