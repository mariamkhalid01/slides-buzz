import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/services/supabase";

export function useInstructorSubjects(userId: string | undefined) {
  return useQuery({
    queryKey: ["subjects", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await (supabase as any)
        .from("instructor_subjects")
        .select("*")
        .eq("instructor_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
}

export function useInstructorSessions(userId: string | undefined) {
  return useQuery({
    queryKey: ["sessions", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await (supabase as any)
        .from("sessions")
        .select("id, subject, created_at, join_code")
        .eq("instructor_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 2, // 2 minutes cache
  });
}

export function useSessionInsights(sessionId: string | undefined) {
  return useQuery({
    queryKey: ["session-insights", sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      
      const [session, questions, answers, students] = await Promise.all([
        (supabase as any).from("sessions").select("*").eq("id", sessionId).single(),
        (supabase as any).from("questions").select("*").eq("session_id", sessionId).order("slide_number"),
        (supabase as any).from("answers").select("*").eq("session_id", sessionId),
        (supabase as any).from("students").select("*").eq("session_id", sessionId).order("score", { ascending: false })
      ]);

      if (session.error) throw session.error;

      return {
        session: session.data,
        questions: questions.data || [],
        answers: answers.data || [],
        students: students.data || []
      };
    },
    enabled: !!sessionId,
    staleTime: 1000 * 60 * 10, // 10 minutes cache for historical data
  });
}

export function useSubjectSessions(subjectTitle: string | undefined) {
  return useQuery({
    queryKey: ["subject-sessions", subjectTitle],
    queryFn: async () => {
      if (!subjectTitle) return [];
      const { data, error } = await (supabase as any)
        .from("sessions")
        .select("*")
        .eq("subject", subjectTitle)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!subjectTitle,
    staleTime: 1000 * 60 * 2, // 2 minutes cache
  });
}
