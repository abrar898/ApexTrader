"use client";

import React from "react";

export default function ChartWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-4 bg-card rounded-xl shadow-lg overflow-hidden">
      {children}
    </div>
  );
}
