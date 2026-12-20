"use client";

import React, { useState, useEffect } from "react";

interface UserAvatarProps {
  name?: string | null;
  image?: string | null;
  size?: "sm" | "md";
}

function getInitials(name?: string | null): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return "S";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({ name, image, size = "sm" }: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [image]);

  const sizeClass = size === "md" ? "w-9 h-9 text-xs" : "w-8 h-8 text-xs";
  const initials = getInitials(name);

  if (image && !imgError) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-indigo-100 border border-indigo-200 overflow-hidden shrink-0 flex items-center justify-center`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={name || "User avatar"}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name || "User initials"}
      className={`${sizeClass} rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700 font-semibold flex items-center justify-center shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
