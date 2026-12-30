import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { EXPERTS_COURSE_KEY, readChapters, type ExpertLesson } from "@/lib/expertLessons";

/** What this person may see in the experts program. The row policies decide; this only asks. */
export function useExpertAccess() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["expert-lessons", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [access, lessons, reviewer] = await Promise.all([
        supabase.rpc("is_enrolled_in_course", { _user_id: user!.id, _course_key: EXPERTS_COURSE_KEY }),
        supabase.from("expert_lessons").select("*").order("lesson_number", { ascending: true }),
        supabase.rpc("is_expert_reviewer"),
      ]);
      if (access.error) throw access.error;
      if (lessons.error) throw lessons.error;
      return {
        allowed: access.data === true,
        reviewer: reviewer.data === true,
        /** false until the exercises script ran in the database: the lessons work without it */
        exercisesReady: !reviewer.error,
        lessons: lessons.data.map((l) => ({ ...l, chapters: readChapters(l.chapters) })) as ExpertLesson[],
      };
    },
  });
}
