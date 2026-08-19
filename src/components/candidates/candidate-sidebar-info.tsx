import { Link2, FolderGit2, Globe, GraduationCap, Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SkillLike {
  id: string;
  skillName: string;
}

export function CandidateSidebarInfo({
  linkedinUrl,
  githubUrl,
  portfolioUrl,
  education,
  certifications,
  skills,
}: {
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  education: string[];
  certifications: string[];
  skills: SkillLike[];
}) {
  return (
    <>
      <div className="space-y-3 rounded-xl border p-5">
        <p className="font-medium">Links</p>
        <div className="space-y-2 text-sm">
          {linkedinUrl && (
            <a href={linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline">
              <Link2 className="h-3.5 w-3.5" />
              LinkedIn
            </a>
          )}
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline">
              <FolderGit2 className="h-3.5 w-3.5" />
              GitHub
            </a>
          )}
          {portfolioUrl && (
            <a href={portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline">
              <Globe className="h-3.5 w-3.5" />
              Portfolio
            </a>
          )}
          {!linkedinUrl && !githubUrl && !portfolioUrl && <p className="text-muted-foreground">No links found</p>}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border p-5">
        <p className="flex items-center gap-1.5 font-medium">
          <GraduationCap className="h-4 w-4" />
          Education
        </p>
        {education.length === 0 ? (
          <p className="text-sm text-muted-foreground">Not found</p>
        ) : (
          <ul className="space-y-1 text-sm text-muted-foreground">
            {education.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 rounded-xl border p-5">
        <p className="flex items-center gap-1.5 font-medium">
          <Award className="h-4 w-4" />
          Certifications
        </p>
        {certifications.length === 0 ? (
          <p className="text-sm text-muted-foreground">None found</p>
        ) : (
          <ul className="space-y-1 text-sm text-muted-foreground">
            {certifications.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 rounded-xl border p-5">
        <p className="font-medium">All Extracted Skills</p>
        <div className="flex flex-wrap gap-1.5">
          {skills.map((s) => (
            <Badge key={s.id} variant="secondary" className="text-xs">
              {s.skillName}
            </Badge>
          ))}
        </div>
      </div>
    </>
  );
}
