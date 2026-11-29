import type { ComponentType, ReactNode } from "react";
import { Card } from "@/components/ui/Card";

// Shared stat tile (icon + label + value, optional extra line below) -
// used by both the admin and accountant dashboards so they stay visually
// identical without duplicating this markup. Originally lived inline in
// src/app/admin/page.tsx; extracted here once the accountant dashboard
// needed the same tile.
export function StatCard({
  icon: Icon,
  label,
  value,
  extra,
}: {
  icon: ComponentType<{ size?: number }>;
  label: ReactNode;
  value: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <Card className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold text-foreground">{value}</p>
        {extra}
      </div>
    </Card>
  );
}
