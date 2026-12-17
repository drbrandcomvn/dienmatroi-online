import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

export function PageHeader({ title, description, crumbs, children }: {
  title: string; description?: string | null; crumbs: Crumb[]; children?: ReactNode;
}) {
  return (
    <div className="border-b bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
        <Breadcrumbs items={crumbs} />
        <h1 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground md:text-lg">{description}</p>}
        {children}
      </div>
    </div>
  );
}

export function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
