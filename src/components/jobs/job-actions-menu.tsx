"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, MoreVertical, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/fetcher";

export function JobActionsMenu({ jobId, jobTitle }: { jobId: string; jobTitle: string }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await apiRequest(`/api/jobs/${jobId}`, "DELETE");
      toast.success(`Deleted "${jobTitle}"`);
      router.push("/jobs");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete job");
      setDeleting(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="icon" />}>
          <MoreVertical className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem render={<a href={`/api/jobs/${jobId}/export?format=csv`} />}>
            <Download className="h-4 w-4" />
            Export CSV
          </DropdownMenuItem>
          <DropdownMenuItem render={<a href={`/api/jobs/${jobId}/export?format=xlsx`} />}>
            <Download className="h-4 w-4" />
            Export Excel
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete Job
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{jobTitle}&rdquo;?</DialogTitle>
            <DialogDescription>
              This permanently deletes the job, all uploaded resumes, and every candidate score. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
