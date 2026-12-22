import type { ReactNode } from "react";
import type { District } from "@/lib/scale-model";

/** One theme's slab and plots. Towers are passed as children in the slab's own coordinates. */
export function ScaleDistrict({ district, label, children }: { district: District; label?: ReactNode; children: ReactNode }) {
  return (
    <svg className="district-model" viewBox={`0 0 ${district.width} ${district.height}`}>
      <path className="slab-edge" d={district.slabEdge} />
      <path className="slab" d={district.slab} />
      <path className="plots" d={district.plots} />
      {label}
      {children}
    </svg>
  );
}
