"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/fetcher";
import { toast } from "sonner";

export function ViewDemoButton({ variant = "outline" }: { variant?: "outline" | "default" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const { jobId } = await apiRequest<{ jobId: string }>("/api/demo", "POST");
      router.push(`/jobs/${jobId}`);
    } catch {
      toast.error("Could not load the demo. Please try again.");
      setLoading(false);
    }
  }

  return (
    <Button size="lg" variant={variant} onClick={handleClick} disabled={loading} className="gap-2">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
      View Demo
    </Button>
  );
}
