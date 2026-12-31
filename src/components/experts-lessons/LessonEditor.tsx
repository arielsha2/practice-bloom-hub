import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { extractGoogleDriveId, extractYouTubeId } from "@/lib/videoUtils";
import { chaptersToText, isVideoFileUrl, parseChapters, type ExpertLesson } from "@/lib/expertLessons";

interface Props {
  /** null = a new lesson */
  lesson: ExpertLesson | null;
  nextNumber: number;
  onClose: () => void;
  onSaved: (id: string) => void;
}

/** Admin only: add or edit a lesson. The database refuses the write for anyone else. */
export function LessonEditor({ lesson, nextNumber, onClose, onSaved }: Props) {
  const [number, setNumber] = useState(String(lesson?.lesson_number ?? nextNumber));
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [date, setDate] = useState(lesson?.lesson_date ?? "");
  const [video, setVideo] = useState(lesson?.video_url ?? "");
  const [summary, setSummary] = useState(lesson?.summary ?? "");
  const [chapters, setChapters] = useState(chaptersToText(lesson?.chapters ?? []));
  const [practice, setPractice] = useState(lesson?.practice ?? "");
  const [published, setPublished] = useState(lesson?.is_published ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const n = Number(number);
    if (!Number.isInteger(n) || n < 1) return setError("מספר השיעור צריך להיות מספר שלם.");
    if (!title.trim()) return setError("חסר שם לשיעור.");
    if (video.trim() && !isVideoFileUrl(video) && !extractYouTubeId(video) && !extractGoogleDriveId(video)) return setError("הקישור לסרטון לא מזוהה. מתאים כאן קישור שיתוף של קובץ בגוגל דרייב.");
    const parsed = parseChapters(chapters);
    if (parsed.badLine) return setError(`השורה הזאת לא ברורה: "${parsed.badLine}". כותבים זמן, רווח ושם הנושא, למשל: 12:30 שם הנושא`);
    setSaving(true);
    const row = {
      lesson_number: n,
      title: title.trim(),
      lesson_date: date || null,
      video_url: video.trim() || null,
      summary: summary.trim() || null,
      chapters: parsed.chapters.map((c) => ({ t: c.t, title: c.title })),
      practice: practice.trim() || null,
      is_published: published,
    };
    const q = lesson
      ? supabase.from("expert_lessons").update(row).eq("id", lesson.id)
      : supabase.from("expert_lessons").insert(row);
    const { data, error: dbError } = await q.select("id").single();
    setSaving(false);
    if (dbError) {
      return setError(dbError.code === "23505" ? "כבר יש שיעור עם המספר הזה." : `השמירה נכשלה: ${dbError.message}`);
    }
    toast.success("השיעור נשמר");
    onSaved(data.id);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>{lesson ? "עריכת שיעור" : "שיעור חדש"}</DialogTitle>
          <DialogDescription>מעלים את ההקלטה לגוגל דרייב, משתפים כ"כל מי שיש לו את הקישור" ומדביקים כאן את הקישור.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-[90px_1fr] gap-3">
            <div><Label htmlFor="el-n">מספר</Label><Input id="el-n" inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} /></div>
            <div><Label htmlFor="el-d">תאריך</Label><Input id="el-d" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          </div>
          <div><Label htmlFor="el-t">שם השיעור</Label><Input id="el-t" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><Label htmlFor="el-v">קישור לסרטון</Label><Input id="el-v" dir="ltr" value={video} onChange={(e) => setVideo(e.target.value)} placeholder="https://drive.google.com/file/d/..." /></div>
          <div><Label htmlFor="el-s">על השיעור, במשפט או שניים</Label><Textarea id="el-s" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
          <div>
            <Label htmlFor="el-c">נושאי השיעור: זמן ושם, נושא בכל שורה</Label>
            <Textarea id="el-c" rows={9} value={chapters} onChange={(e) => setChapters(e.target.value)} placeholder={"0:00 פתיחה\n12:30 שם הנושא\n1:04:20 נושא נוסף"} />
          </div>
          <div><Label htmlFor="el-p">התרגול לשבוע, משימה בכל שורה</Label><Textarea id="el-p" rows={9} value={practice} onChange={(e) => setPractice(e.target.value)} />
            <p className="mt-1 text-sm text-muted-foreground">שורה שמתחילה ב־<bdi>#</bdi> היא כותרת, ב־<bdi>##</bdi> כותרת משנה, וב־<bdi>&gt;</bdi> הסבר. לכל שורה אחרת יש מקום לכתוב תשובה.</p></div>
          <label className="flex min-h-[44px] items-center gap-2"><Checkbox checked={published} onCheckedChange={(v) => setPublished(v === true)} />השיעור גלוי לנרשמים</label>
          {error && <p role="alert" className="font-semibold text-destructive">{error}</p>}
          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>{saving ? "שומר..." : "שמירה"}</Button>
            <Button type="button" variant="ghost" onClick={onClose}>ביטול</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
