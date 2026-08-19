"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function JobTabsNav({ jobId }: { jobId: string }) {
  const pathname = usePathname();
  const base = `/jobs/${jobId}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/candidates`, label: "Candidates" },
    { href: `${base}/analytics`, label: "Analytics" },
  ];

  return (
    <div className="flex gap-1 border-b px-6 md:px-8">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "relative px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            {active && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
          </Link>
        );
      })}
    </div>
  );
}
