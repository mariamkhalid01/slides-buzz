import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Footer from "@/components/Footer";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Square,
  Eye,
  Trophy,
  Users,
  Download,
  Copy,
  CheckCircle2,
  Clock,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/services/supabase";
import { renderPdfPage } from "@/services/pdf";
import { buildVirtualSlides, findVirtualIndex } from "@/services/virtualSlides";
import { calculateDynamicScores, Response } from "@/services/scoring";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import confetti from "canvas-confetti";

interface SessionData {
  id: string;
  join_code: string;
  pdf_url: string;
  slide_count: number;
  current_slide: number;
  status: string;
  active_question_id: string | null;
  show_leaderboard: boolean;
  question_state: string;
  timer_end: string | null;
}

interface QuestionData {
  id: string;
  slide_number: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  time_limit: number;
}

interface StudentData {
  id: string;
  name: string;
  student_ext_id: string;
  score: number;
}

interface AnswerData {
  id: string;
  question_id: string;
  student_id: string;
  selected_option: string;
  is_correct: boolean;
  points_earned: number;
}

const InstructorSession = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [session, setSession] = useState<SessionData | null>(null);
  const [questions, setQuestions] = useState<QuestionData[]>([]);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [answers, setAnswers] = useState<AnswerData[]>([]);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);

  // Build virtual slide list
  const virtualSlides = useMemo(
    () => buildVirtualSlides(session?.slide_count || 0, questions),
    [session?.slide_count, questions]
  );

  const currentVIdx = useMemo(
    () =>
      findVirtualIndex(
        virtualSlides,
        session?.current_slide || 1,
        session?.active_question_id || null
      ),
    [virtualSlides, session?.current_slide, session?.active_question_id]
  );

  const currentVSlide = virtualSlides[currentVIdx];

  // Load session data
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const { data: s, error: sErr } = await supabase
          .from("sessions")
          .select("*")
          .eq("id", id)
          .single();
        if (sErr) throw sErr;
        if (s) setSession(s as SessionData);

        const { data: q, error: qErr } = await supabase
          .from("questions")
          .select("*")
          .eq("session_id", id)
          .order("slide_number");
        if (qErr) throw qErr;
        if (q) setQuestions(q as QuestionData[]);

        const { data: st, error: stErr } = await supabase
          .from("students")
          .select("*")
          .eq("session_id", id)
          .order("score", { ascending: false });
        if (stErr) throw stErr;
        if (st) setStudents(st as StudentData[]);

        const { data: a, error: aErr } = await supabase
          .from("answers")
          .select("*")
          .eq("session_id", id);
        if (aErr) throw aErr;
        if (a) setAnswers(a as AnswerData[]);
      } catch (err: any) {
        console.error("InstructorSession Load Error:", err);
        toast.error(`Load failed: ${err.message}`);
      }
    };
    load();
  }, [id]);

  // Realtime subscriptions
  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`session-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students", filter: `session_id=eq.${id}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setStudents((prev) => [...prev, payload.new as StudentData]);
          } else if (payload.eventType === "UPDATE") {
            setStudents((prev) =>
              prev.map((s) =>
                s.id === (payload.new as StudentData).id ? (payload.new as StudentData) : s
              )
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "answers", filter: `session_id=eq.${id}` },
        (payload) => {
          setAnswers((prev) => [...prev, payload.new as AnswerData]);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  // Render PDF slide when on a pdf virtual slide
  const renderSlide = useCallback(async () => {
    if (session?.pdf_url && canvasRef.current && currentVSlide?.type === "pdf") {
      try {
        await renderPdfPage(session.pdf_url, currentVSlide.pdfPage, canvasRef.current);
      } catch {
        /* ignore */
      }
    }
  }, [session?.pdf_url, currentVSlide]);

  useEffect(() => {
    renderSlide();
  }, [renderSlide]);

  // Timer countdown
  useEffect(() => {
    if (!session?.timer_end) {
      setTimeLeft(null);
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(session.timer_end!).getTime() - Date.now()) / 1000)
      );
      setTimeLeft(remaining);
      if (remaining <= 0) clearInterval(interval);
    }, 200);
    return () => clearInterval(interval);
  }, [session?.timer_end]);

  const updateSession = async (updates: Partial<SessionData>) => {
    if (!id) return;
    try {
      const { data, error } = await supabase
        .from("sessions")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) {
        console.error("Session Update Error:", error);
        toast.error(`Update failed: ${error.message}`);
        return;
      }
      if (data) setSession(data as SessionData);
    } catch (err: any) {
      console.error("Session Update Catch:", err);
      toast.error(`Error: ${err.message}`);
    }
  };

  const goToVirtual = (index: number) => {
    const slide = virtualSlides[index];
    if (!slide) return;
    if (slide.type === "pdf") {
      updateSession({
        current_slide: slide.pdfPage,
        active_question_id: null,
        question_state: "idle",
        timer_end: null,
        show_leaderboard: false,
      });
    } else {
      // Auto-launch question if navigating to a question slide
      const q = questions.find((question) => question.id === slide.questionId);
      if (q) {
        const timerEnd = new Date(Date.now() + q.time_limit * 1000).toISOString();
        updateSession({
          active_question_id: slide.questionId,
          question_state: "active",
          timer_end: timerEnd,
          show_leaderboard: true,
        });
      } else {
        updateSession({
          active_question_id: slide.questionId,
          question_state: "idle",
          timer_end: null,
          show_leaderboard: true,
        });
      }
    }
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (session?.status !== "active") return;
      // Don't navigate if user is typing in an input (though there are no inputs here yet)
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === "ArrowRight" || e.key === " ") {
        goToVirtual(currentVIdx + 1);
      } else if (e.key === "ArrowLeft") {
        goToVirtual(currentVIdx - 1);
      }
    },
    [session?.status, currentVIdx, virtualSlides]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const activateSession = () => updateSession({ status: "active" });

  const activeQuestion = useMemo(() => {
    if (currentVSlide?.type === "question") {
      return questions.find((q) => q.id === currentVSlide.questionId) || null;
    }
    return null;
  }, [currentVSlide, questions]);

  const launchQuestion = async () => {
    if (!activeQuestion) return;
    const timerEnd = new Date(Date.now() + activeQuestion.time_limit * 1000).toISOString();
    await updateSession({
      active_question_id: activeQuestion.id,
      question_state: "active",
      timer_end: timerEnd,
    });
  };

  const stopAnswers = () => updateSession({ question_state: "stopped", timer_end: null });

  const revealAnswer = async () => {
    if (!session?.active_question_id || !activeQuestion || !session.timer_end) return;

    const toastId = toast.loading("Calculating dynamic scores...");

    try {
      // 1. Get ALL answers for this question to calculate relative speed
      const { data: allAnswers, error: fetchErr } = await supabase
        .from("answers")
        .select("id, student_id, is_correct, submitted_at")
        .eq("question_id", session.active_question_id);

      if (fetchErr) throw fetchErr;

      if (allAnswers && allAnswers.length > 0) {
        // 2. Prepare data for scoring utility
        // Start time was: timer_end - time_limit
        const startTime = new Date(session.timer_end).getTime() - (activeQuestion.time_limit * 1000);
        
        const scoringData: Response[] = allAnswers.map(a => ({
          userId: a.student_id,
          isCorrect: a.is_correct,
          responseTime: new Date(a.submitted_at).getTime() - startTime
        }));

        // 3. Calculate dynamic scores
        const results = calculateDynamicScores(scoringData);

        // 4. Update the answers table with the calculated points
        const answerUpdates = results.map(res => {
          const answer = allAnswers.find(a => a.student_id === res.userId);
          return supabase
            .from("answers")
            .update({ points_earned: res.points })
            .eq("id", answer!.id);
        });
        await Promise.all(answerUpdates);

        // 5. Update students' total scores
        const studentUpdates = results.filter(r => r.points > 0).map(res => {
          const student = students.find(s => s.id === res.userId);
          const currentScore = student ? student.score : 0;
          return supabase
            .from("students")
            .update({ score: currentScore + res.points })
            .eq("id", res.userId);
        });
        await Promise.all(studentUpdates);
      }

      // 6. Update session state to revealed
      await updateSession({ question_state: "revealed" });
      toast.success("Scores applied based on speed!", { id: toastId });
    } catch (err: any) {
      console.error("Failed to apply scores:", err);
      toast.error("Failed to apply scores: " + err.message, { id: toastId });
    }
  };

  const endSession = () =>
    updateSession({
      status: "ended",
      question_state: "idle",
      active_question_id: null,
      show_leaderboard: true,
    });
  const toggleLeaderboard = () => updateSession({ show_leaderboard: !session?.show_leaderboard });

  const copyCode = () => {
    if (session) {
      navigator.clipboard.writeText(session.join_code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const currentAnswers = answers.filter((a) => a.question_id === session?.active_question_id);
  const sortedStudents = [...students].sort((a, b) => b.score - a.score);

  // Trigger confetti when session ends
  useEffect(() => {
    if (session?.status === "ended") {
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(function () {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);
        const particleCount = 50 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [session?.status]);

  const exportCsv = async () => {
    if (!id) return;
    const rows = [
      ["Name", "Student ID", "Question", "Slide", "Answer", "Correct", "Points", "Submitted At"],
    ];
    for (const a of answers) {
      const student = students.find((s) => s.id === a.student_id);
      const question = questions.find((q) => q.id === a.question_id);
      rows.push([
        student?.name || "",
        student?.student_ext_id || "",
        question?.question_text || "",
        String(question?.slide_number || ""),
        a.selected_option,
        a.is_correct ? "Yes" : "No",
        String(a.points_earned),
        "",
      ]);
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `session_${session?.join_code || id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    await supabase.from("answers").delete().eq("session_id", id);
    await supabase.from("students").delete().eq("session_id", id);
    await supabase.from("questions").delete().eq("session_id", id);
    await supabase.from("sessions").delete().eq("id", id);
    toast.success("Data exported and cleaned up!");
  };

  if (!session)
    return (
      <div className="flex items-center justify-center min-h-screen text-muted-foreground">
        Loading...
      </div>
    );

  if (session.status === "ended") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-8 py-4 flex items-center justify-between bg-card/50 backdrop-blur-md sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 text-accent animate-pulse" />
            <div>
              <h1 className="text-2xl font-display font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
                Final Rankings
              </h1>
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest">
                {session.join_code}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => navigate("/")} className="gap-2">
              <Home className="w-4 h-4" /> Home
            </Button>
            <Button onClick={exportCsv} size="lg" className="gap-2 shadow-lg shadow-primary/20">
              <Download className="w-5 h-5" /> Export & Cleanup
            </Button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full p-8 flex flex-col gap-12">
          {/* Podium */}
          <div className="flex items-end justify-center gap-4 md:gap-8 h-[450px] mt-8 bg-primary/5 rounded-[3rem] p-12 border border-primary/10 shadow-inner relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-accent/10 via-transparent to-transparent opacity-50" />

            {/* 2nd place */}
            <AnimatePresence>
              {sortedStudents[1] && (
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="flex flex-col items-center gap-4 relative z-10"
                >
                  <div className="w-20 h-20 rounded-full bg-slate-300 flex items-center justify-center text-3xl font-black border-4 border-white shadow-xl text-slate-600">
                    2
                  </div>
                  <div className="w-36 md:w-48 bg-gradient-to-b from-slate-200 to-slate-400 h-48 rounded-t-[2rem] flex flex-col items-center p-6 shadow-2xl border-t-4 border-white/50">
                    <span className="font-display font-bold text-center truncate w-full text-slate-800 text-lg">
                      {sortedStudents[1].name}
                    </span>
                    <span className="text-sm font-mono font-bold text-slate-700 mt-2">
                      {sortedStudents[1].score} pts
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 1st place */}
            <AnimatePresence>
              {sortedStudents[0] && (
                <motion.div
                  initial={{ opacity: 0, y: 100 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 }}
                  className="flex flex-col items-center gap-4 relative z-20"
                >
                  <div className="relative">
                    <Trophy className="w-16 h-16 text-accent mb-4 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]" />
                    <motion.div
                      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                      className="absolute inset-0 bg-accent rounded-full blur-2xl -z-10"
                    />
                  </div>
                  <div className="w-24 h-24 rounded-full bg-amber-400 flex items-center justify-center text-4xl font-black border-4 border-white shadow-2xl text-amber-800 scale-110">
                    1
                  </div>
                  <div className="w-44 md:w-64 bg-gradient-to-b from-amber-300 to-amber-500 h-64 rounded-t-[2rem] flex flex-col items-center p-8 shadow-[0_25px_50px_-12px_rgba(245,158,11,0.5)] border-t-4 border-white/50">
                    <span className="font-display font-black text-center truncate w-full text-amber-900 text-2xl">
                      {sortedStudents[0].name}
                    </span>
                    <span className="text-xl font-mono font-black text-amber-800 mt-2">
                      {sortedStudents[0].score} pts
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 3rd place */}
            <AnimatePresence>
              {sortedStudents[2] && (
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.5 }}
                  className="flex flex-col items-center gap-4 relative z-10"
                >
                  <div className="w-20 h-20 rounded-full bg-amber-700/80 flex items-center justify-center text-3xl font-black border-4 border-white shadow-xl text-amber-100">
                    3
                  </div>
                  <div className="w-36 md:w-48 bg-gradient-to-b from-amber-700 to-amber-900 h-36 rounded-t-[2rem] flex flex-col items-center p-6 shadow-2xl border-t-4 border-white/50">
                    <span className="font-display font-bold text-center truncate w-full text-amber-50 text-lg">
                      {sortedStudents[2].name}
                    </span>
                    <span className="text-sm font-mono font-bold text-amber-200 mt-2">
                      {sortedStudents[2].score} pts
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Rest of students */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedStudents.slice(3).map((s, i) => (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 2 + i * 0.1 }}
                key={s.id}
                className="p-4 bg-card rounded-2xl border border-border flex items-center gap-4 hover:shadow-md transition shadow-sm"
              >
                <span className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground">
                  {i + 4}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-lg truncate">{s.name}</p>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest">
                    {s.student_ext_id}
                  </p>
                </div>
                <span className="text-xl font-mono font-black text-primary">{s.score}</span>
              </motion.div>
            ))}
          </div>
        </main>
        <Footer className="py-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {session.status === "lobby" && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="rounded-full"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
          )}
          <button
            onClick={copyCode}
            className="flex items-center gap-2 bg-primary/10 hover:bg-primary/15 transition px-4 py-2 rounded-xl"
          >
            <span className="text-2xl font-mono font-bold tracking-[0.2em] text-primary">
              {session.join_code}
            </span>
            {codeCopied ? (
              <CheckCircle2 className="w-4 h-4 text-success" />
            ) : (
              <Copy className="w-4 h-4 text-primary" />
            )}
          </button>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            <span>{students.length}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {session.status === "active" && (
            <Button
              variant={session.show_leaderboard ? "secondary" : "outline"}
              onClick={toggleLeaderboard}
              className="gap-2 rounded-xl"
            >
              <Trophy className={`w-4 h-4 ${session.show_leaderboard ? "text-accent" : ""}`} />
              {session.show_leaderboard ? "Hide Rankings" : "Show Rankings"}
            </Button>
          )}
          {session.status === "lobby" && (
            <Button onClick={activateSession} className="gap-2 shadow-lg shadow-primary/20">
              <Play className="w-4 h-4" /> Go Live
            </Button>
          )}
          {session.status === "active" && (
            <Button variant="destructive" onClick={endSession} className="gap-2 rounded-xl">
              <Square className="w-4 h-4" /> End
            </Button>
          )}
          {session.status === "ended" && (
            <Button onClick={exportCsv} className="gap-2">
              <Download className="w-4 h-4" /> Export CSV
            </Button>
          )}
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main content area */}
        <div className="lg:col-span-2 space-y-3">
          {currentVSlide?.type === "question" && activeQuestion ? (
            /* Question slide view */
            <div className="space-y-4">
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                      Question Slide
                    </span>
                    <span>Slide {currentVSlide.pdfPage}</span>
                  </div>

                  <h2 className="text-xl font-display font-bold">{activeQuestion.question_text}</h2>

                  <div className="grid grid-cols-2 gap-2">
                    {["A", "B", "C", "D"]
                      .filter(
                        (l) => activeQuestion[`option_${l.toLowerCase()}` as keyof QuestionData]
                      )
                      .map((l) => (
                        <span
                          key={l}
                          className={`px-4 py-3 rounded-xl text-sm font-medium ${
                            session.question_state === "revealed" &&
                            activeQuestion.correct_option === l
                              ? "bg-success/15 text-success ring-2 ring-success/30"
                              : "bg-muted"
                          }`}
                        >
                          <span className="font-bold mr-2">{l}</span>
                          {activeQuestion[`option_${l.toLowerCase()}` as keyof QuestionData]}
                        </span>
                      ))}
                  </div>

                  {/* Timer */}
                  {session.question_state === "active" && timeLeft !== null && (
                    <div className="flex items-center justify-center gap-2">
                      <Clock className="w-5 h-5 text-primary" />
                      <span className="text-4xl font-mono font-bold text-primary">{timeLeft}s</span>
                    </div>
                  )}

                  {/* Controls */}
                  <div className="flex items-center gap-2">
                    {session.question_state === "idle" && (
                      <Button onClick={launchQuestion} className="gap-2">
                        <Play className="w-4 h-4" /> Launch ({activeQuestion.time_limit}s)
                      </Button>
                    )}
                    {session.question_state === "active" && (
                      <Button variant="destructive" onClick={stopAnswers} className="gap-2">
                        <Square className="w-4 h-4" /> Stop
                      </Button>
                    )}
                    {session.question_state === "stopped" && (
                      <Button onClick={revealAnswer} className="gap-2">
                        <Eye className="w-4 h-4" /> Reveal Answer
                      </Button>
                    )}
                    {session.question_state === "revealed" && (
                      <Button
                        onClick={() => goToVirtual(currentVIdx + 1)}
                        className="gap-2"
                        disabled={currentVIdx >= virtualSlides.length - 1}
                      >
                        <ChevronRight className="w-4 h-4" /> Next Slide
                      </Button>
                    )}
                    <span className="text-sm text-muted-foreground ml-auto">
                      {currentAnswers.length}/{students.length} answered
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Embedded Leaderboard */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Trophy className="w-5 h-5 text-accent" />
                    <h3 className="font-display font-semibold">Leaderboard</h3>
                  </div>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {sortedStudents.map((s, i) => (
                      <motion.div
                        key={s.id}
                        layout
                        className={`p-2 rounded-lg border flex items-center gap-3 ${
                          i === 0
                            ? "bg-accent/10 border-accent/30"
                            : i === 1
                              ? "bg-primary/5 border-primary/20"
                              : i === 2
                                ? "bg-secondary/5 border-secondary/20"
                                : "bg-card border-border"
                        }`}
                      >
                        <span
                          className={`text-sm font-bold w-6 text-center ${
                            i === 0
                              ? "text-accent"
                              : i === 1
                                ? "text-primary"
                                : i === 2
                                  ? "text-secondary"
                                  : "text-muted-foreground"
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="flex-1 text-sm font-medium truncate">{s.name}</span>
                        <span className="font-mono text-sm font-bold">{s.score}</span>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            /* PDF slide view */
            <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
              <canvas ref={canvasRef} className="w-full" />
            </div>
          )}

          {/* Navigation */}
          {session.status !== "lobby" && (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="icon"
                onClick={() => goToVirtual(currentVIdx - 1)}
                disabled={currentVIdx <= 0}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                {currentVIdx + 1} of {virtualSlides.length}
                {currentVSlide?.type === "question" && " (Question)"}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => goToVirtual(currentVIdx + 1)}
                disabled={currentVIdx >= virtualSlides.length - 1}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="space-y-3">
          {session.status === "lobby" ? (
            <div className="space-y-6">
              <div className="bg-card rounded-2xl border border-border p-6 shadow-sm flex flex-col items-center gap-4">
                <h2 className="font-display font-bold text-center">Scan to Join</h2>
                <div className="bg-white p-4 rounded-xl shadow-inner">
                  <QRCodeSVG
                    value={`https://slides-buzz.vercel.app/join?code=${session.join_code}`}
                    size={200}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-1">Visit</p>
                  <p className="font-mono font-bold text-primary">{window.location.host}/join</p>
                  <p className="text-sm text-muted-foreground mt-4 mb-1">Enter Code</p>
                  <p className="text-3xl font-mono font-black tracking-[0.2em] text-primary">
                    {session.join_code}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-semibold text-lg">Joined Students</h2>
                  <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-1 rounded-full">
                    {students.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-[400px] overflow-y-auto pr-2">
                  <AnimatePresence>
                    {students.map((s) => (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="p-3 bg-card rounded-xl border border-border flex items-center gap-3"
                      >
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {s.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{s.name}</p>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                            {s.student_ext_id}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {students.length === 0 && (
                    <p className="text-center text-sm text-muted-foreground py-8">
                      Waiting for first student...
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-accent" />
                <h2 className="font-display font-semibold text-lg">Leaderboard</h2>
              </div>
              {sortedStudents.map((s, i) => (
                <motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`p-3 rounded-xl border flex items-center gap-3 ${
                    i === 0
                      ? "bg-accent/10 border-accent/30"
                      : i === 1
                        ? "bg-primary/5 border-primary/20"
                        : i === 2
                          ? "bg-secondary/5 border-secondary/20"
                          : "bg-card border-border"
                  }`}
                >
                  <span
                    className={`text-lg font-bold w-8 text-center ${
                      i === 0
                        ? "text-accent"
                        : i === 1
                          ? "text-primary"
                          : i === 2
                            ? "text-secondary"
                            : "text-muted-foreground"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{s.name}</p>
                  </div>
                  <span className="font-mono font-bold text-sm">{s.score}</span>
                </motion.div>
              ))}
            </>
          )}
        </div>
      </div>
      <Footer className="py-8" />
    </div>
  );
};

export default InstructorSession;
