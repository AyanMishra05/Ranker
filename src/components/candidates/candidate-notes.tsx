"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { StickyNote, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/fetcher";

interface Note {
  id: string;
  body: string;
  createdAt: string;
}

export function CandidateNotes({ candidateId, initialNotes }: { candidateId: string; initialNotes: Note[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!body.trim()) return;
    setSaving(true);
    try {
      const { note } = await apiRequest<{ note: Note }>(`/api/candidates/${candidateId}/notes`, "POST", { body });
      setNotes((prev) => [note, ...prev]);
      setBody("");
      router.refresh();
    } catch {
      toast.error("Failed to add note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border p-5">
      <div className="flex items-center gap-2 font-medium">
        <StickyNote className="h-4 w-4" />
        Recruiter Notes
      </div>
      <div className="flex gap-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="e.g. Excellent SQL + AWS experience. Schedule technical round."
          className="min-h-20"
        />
      </div>
      <Button size="sm" onClick={handleAdd} disabled={saving || !body.trim()} className="gap-1.5">
        <Send className="h-3.5 w-3.5" />
        Add Note
      </Button>

      {notes.length > 0 && (
        <div className="space-y-2 pt-2">
          {notes.map((note) => (
            <div key={note.id} className="rounded-lg bg-muted/40 p-3 text-sm">
              <p className="whitespace-pre-wrap">{note.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(note.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
