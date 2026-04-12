import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Trophy, CheckCircle2, XCircle, Clock, Zap, Users, Home, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/services/supabase";
import { renderPdfPage } from "@/services/pdf";
import confetti from "canvas-confetti";

interface SessionData {
  id: string;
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
  score: number;
}

const OPTION_COLORS = [
  "bg-destructive/80 hover:bg-destructive/90",
  "bg-primary/80 hover:bg-primary/90",
  "bg-secondary/80 hover:bg-secondary/90",
  "bg-accent/80 hover:bg-accent/90",
];

const StudentSession = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const studentId = localStorage.getItem("student_id");

  const [session, setSession] = useState<SessionData | null>(null);
  const [question, setQuestion] = useState<QuestionData | null>(null);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [myScore, setMyScore] = useState(0);

  // Load & subscribe to session
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const { data: s } = await supabase.from("sessions").select("*").eq("id", id).single();
      if (s) setSession(s as SessionData);
      const { data: st } = await supabase
        .from("students")
        .select("id, name, score")
        .eq("session_id", id)
        .order("score", { ascending: false });
      if (st) setStudents(st as StudentData[]);
    };
    load();

    const channel = supabase
      .channel(`student-session-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "sessions", filter: `id=eq.${id}` },
        (payload) => {
          setSession(payload.new as SessionData);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students", filter: `session_id=eq.${id}` },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            setStudents((prev) => {
              const updated = prev.map((s) =>
                s.id === (payload.new as StudentData).id ? (payload.new as StudentData) : s
              );
              return updated.sort((a, b) => b.score - a.score);
            });
            if ((payload.new as StudentData).id === studentId) {
              setMyScore((payload.new as StudentData).score);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, studentId]);

  // Load question when active_question_id changes
  useEffect(() => {
    if (!session?.active_question_id) {
      setQuestion(null);
      setSubmitted(false);
      setSelectedOption(null);
      return;
    }
    const loadQ = async () => {
      const { data } = await supabase
        .from("questions")
        .select("*")
        .eq("id", session.active_question_id!)
        .single();
      if (data) setQuestion(data as QuestionData);
      if (studentId) {
        const { data: existing } = await supabase
          .from("answers")
          .select("selected_option")
          .eq("question_id", session.active_question_id!)
          .eq("student_id", studentId)
          .maybeSingle();
        if (existing) {
          setSubmitted(true);
          setSelectedOption(existing.selected_option);
        }
      }
    };
    loadQ();
  }, [session?.active_question_id, studentId]);

  // Render slide
  const renderSlide = useCallback(async () => {
    if (session?.pdf_url && canvasRef.current && !session.active_question_id) {
      try {
        await renderPdfPage(session.pdf_url, session.current_slide, canvasRef.current, 600);
      } catch {
        /* ignore */
      }
    }
  }, [session?.pdf_url, session?.current_slide, session?.active_question_id]);

  useEffect(() => {
    renderSlide();
  }, [renderSlide]);

  // Timer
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

  // Confetti for top 3 when session ends
  useEffect(() => {
    if (session?.status !== "ended" || !studentId) return;
    const rank = students.findIndex((s) => s.id === studentId);
    if (rank >= 0 && rank < 3) {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    }
  }, [session?.status, students, studentId]);

  const submitAnswer = async (option: string) => {
    if (submitted || !question || !studentId || !id) return;
    setSelectedOption(option);
    setSubmitted(true);
    const isCorrect = option === question.correct_option;
    const points = isCorrect ? 100 + (timeLeft || 0) * 10 : 0;

    // Save answer, but DON'T update student score yet
    await supabase.from("answers").insert({
      question_id: question.id,
      student_id: studentId,
      session_id: id,
      selected_option: option,
      is_correct: isCorrect,
      points_earned: points,
    });
  };

  if (!session)
    return (
      <div className="flex items-center justify-center min-h-screen text-muted-foreground">
        Loading...
      </div>
    );

  if (session.status === "ended") {
    const myRank = students.findIndex((s) => s.id === studentId);
    return (
      <div className="min-h-screen bg-background flex flex-col p-6">
        <div className="max-w-md mx-auto w-full space-y-8 py-12">
          <div className="text-center space-y-4">
            <Trophy className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
            <h1 className="text-4xl font-display font-bold text-foreground">Final Results</h1>
            <p className="text-muted-foreground">The session has concluded. Great job!</p>
          </div>

          <div className="bg-primary/10 rounded-3xl p-8 border border-primary/20 shadow-xl text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
            <p className="text-xs text-primary font-black uppercase tracking-[0.2em] mb-2 opacity-70">
              Your Performance
            </p>
            <div className="flex items-end justify-center gap-4 mb-2">
              <div className="text-left">
                <p className="text-sm text-primary/60 font-medium">RANK</p>
                <p className="text-4xl font-mono font-black text-primary">#{myRank + 1}</p>
              </div>
              <div className="w-px h-12 bg-primary/20" />
              <div className="text-left">
                <p className="text-sm text-primary/60 font-medium">SCORE</p>
                <p className="text-4xl font-mono font-black text-primary">{myScore}</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-display font-bold text-lg flex items-center gap-2 px-2">
              <Trophy className="w-4 h-4 text-accent" />
              Top Performers
            </h3>
            <div className="space-y-2">
              {students.slice(0, 5).map((s, i) => (
                <div
                  key={s.id}
                  className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${
                    s.id === studentId
                      ? "bg-primary/10 border-primary/30 ring-2 ring-primary/20 shadow-md scale-[1.02]"
                      : "bg-card border-border"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg ${
                      i === 0
                        ? "bg-amber-400 text-amber-900"
                        : i === 1
                          ? "bg-slate-300 text-slate-800"
                          : i === 2
                            ? "bg-amber-700 text-amber-100"
                            : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 font-bold">
                    {s.name}
                    {s.id === studentId && " (YOU)"}
                  </div>
                  <div className="font-mono font-black text-xl">{s.score}</div>
                </div>
              ))}
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => navigate("/")}
            className="w-full h-14 rounded-2xl text-lg gap-3 border-2 hover:bg-muted transition-all"
          >
            <Home className="w-5 h-5" /> Back to Home
          </Button>
        </div>
        <footer className="text-center text-muted-foreground/30 text-xs font-mono tracking-widest pb-6">
          &copy; {new Date().getFullYear()} MK.1
        </footer>
      </div>
    );
  }

  // Show full-screen leaderboard if instructor toggles it and no active question
  if (session.show_leaderboard && !session.active_question_id) {
    const myRank = students.findIndex((s) => s.id === studentId);
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="px-6 py-4 border-b border-border flex items-center justify-between bg-card">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent" />
            <span className="font-display font-bold text-lg">Rankings</span>
          </div>
          <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold font-mono">
            SCORE: {myScore}
          </div>
        </header>

        <div className="flex-1 p-4 space-y-2 overflow-y-auto">
          {students.map((s, i) => {
            const isMe = s.id === studentId;
            const pointsToNext = i > 0 ? students[i - 1].score - s.score : 0;

            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`p-4 rounded-2xl border flex items-center gap-4 ${
                  isMe
                    ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20 shadow-md"
                    : i < 3
                      ? "bg-accent/5 border-accent/20"
                      : "bg-card border-border"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg ${
                    i === 0
                      ? "bg-amber-400 text-amber-900"
                      : i === 1
                        ? "bg-slate-300 text-slate-800"
                        : i === 2
                          ? "bg-amber-700 text-amber-100"
                          : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-bold truncate ${isMe ? "text-primary" : "text-foreground"}`}>
                    {s.name}
                    {isMe && " (YOU)"}
                  </p>
                  {isMe && i > 0 && (
                    <p className="text-[10px] text-primary/60 font-bold uppercase tracking-tight">
                      Need {pointsToNext + 1} pts for Rank #{i}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono font-black text-lg">{s.score}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="p-4 bg-muted/30 border-t border-border">
          <p className="text-center text-xs text-muted-foreground animate-pulse">
            Instructor is showing the leaderboard...
          </p>
        </div>
      </div>
    );
  }

  // Show question slide with embedded leaderboard
  if (question && session.active_question_id) {
    const myRank = students.findIndex((s) => s.id === studentId);
    return (
      <div className="min-h-screen bg-background p-4 flex flex-col items-center">
        <div className="w-full max-w-lg flex flex-col gap-4">
          <div className="flex items-center justify-between w-full px-2">
            <div className="text-xs font-mono font-bold text-muted-foreground bg-muted px-2 py-1 rounded uppercase">
              Score: {myScore}
            </div>
            {session.question_state === "active" && timeLeft !== null && (
              <div className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full border border-primary/20">
                <Clock className="w-4 h-4" />
                <span className="text-2xl font-mono font-black leading-none">{timeLeft}</span>
              </div>
            )}
            <div className="text-xs font-mono font-bold text-muted-foreground bg-muted px-2 py-1 rounded uppercase">
              Rank: {myRank >= 0 ? `#${myRank + 1}` : "-"}
            </div>
          </div>

          <Card className="border-border shadow-md overflow-hidden bg-card/50">
            <CardContent className="p-6">
              <h2 className="text-xl font-display font-bold text-center mb-6 leading-tight">
                {question.question_text}
              </h2>

              <div className="grid grid-cols-1 gap-3">
                {["A", "B", "C", "D"]
                  .filter(
                    (letter) => question[`option_${letter.toLowerCase()}` as keyof QuestionData]
                  )
                  .map((letter, i) => {
                    const isRevealed = session.question_state === "revealed";
                    const isCorrect = question.correct_option === letter;
                    const isSelected = selectedOption === letter;

                    let extraClass = "";
                    if (isRevealed && isCorrect)
                      extraClass =
                        "!bg-success text-white ring-4 ring-success/30 shadow-lg shadow-success/20";
                    else if (isRevealed && isSelected && !isCorrect)
                      extraClass = "!bg-destructive text-white ring-4 ring-destructive/30";
                    else if (isSelected)
                      extraClass = "ring-4 ring-primary/40 shadow-lg shadow-primary/20";

                    return (
                      <motion.div key={letter} whileTap={!submitted ? { scale: 0.98 } : {}}>
                        <Button
                          onClick={() => submitAnswer(letter)}
                          disabled={submitted || session.question_state !== "active"}
                          className={`w-full h-16 text-lg font-bold rounded-2xl relative transition-all duration-300 ${OPTION_COLORS[i]} ${extraClass} ${
                            submitted && !isSelected && !isRevealed
                              ? "opacity-40 grayscale-[0.5]"
                              : ""
                          }`}
                        >
                          <div className="absolute left-4 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm shadow-inner">
                            {letter}
                          </div>
                          <span className="flex-1 text-center px-8">
                            {question[`option_${letter.toLowerCase()}` as keyof QuestionData]}
                          </span>
                          {isSelected && !isRevealed && (
                            <div className="absolute right-4">
                              <CheckCircle2 className="w-6 h-6 animate-in zoom-in" />
                            </div>
                          )}
                        </Button>
                      </motion.div>
                    );
                  })}
              </div>

              {submitted && session.question_state === "active" && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 p-4 bg-success/10 rounded-2xl border border-success/20 text-center"
                >
                  <p className="text-success font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-5 h-5" /> Answer Locked!
                  </p>
                  <p className="text-[10px] text-success/70 uppercase tracking-widest mt-1">
                    Waiting for others...
                  </p>
                </motion.div>
              )}

              {session.question_state === "revealed" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-8"
                >
                  {selectedOption === question.correct_option ? (
                    <div className="p-6 bg-success/10 rounded-3xl border-2 border-success/30 text-center shadow-lg shadow-success/10">
                      <div className="w-16 h-16 bg-success/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-10 h-10 text-success" />
                      </div>
                      <p className="text-2xl font-display font-black text-success uppercase tracking-wider">
                        Correct! 🔥
                      </p>
                      <p className="text-sm text-success/70 mt-1">You earned points for speed!</p>
                    </div>
                  ) : (
                    <div className="p-6 bg-destructive/10 rounded-3xl border-2 border-destructive/30 text-center shadow-lg shadow-destructive/10">
                      <div className="w-16 h-16 bg-destructive/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <XCircle className="w-10 h-10 text-destructive" />
                      </div>
                      <p className="text-2xl font-display font-black text-destructive uppercase tracking-wider">
                        Incorrect
                      </p>
                      <p className="text-sm text-destructive/70 mt-1">Better luck next time!</p>
                    </div>
                  )}
                </motion.div>
              )}
            </CardContent>
          </Card>

          {/* Embedded Leaderboard (only if enabled) */}
          {session.show_leaderboard && (
            <div className="mt-4 animate-in slide-in-from-bottom duration-500 w-full">
              <div className="flex items-center gap-2 mb-3 px-2">
                <Trophy className="w-4 h-4 text-accent" />
                <span className="font-display font-bold text-sm">Real-time Rankings</span>
              </div>
              <div className="space-y-2 max-h-[250px] overflow-y-auto">
                {students.slice(0, 5).map((s, i) => {
                  const isMe = s.id === studentId;
                  const pointsToNext = i > 0 ? students[i - 1].score - s.score : 0;

                  return (
                    <motion.div
                      key={s.id}
                      layout
                      className={`p-3 rounded-xl border flex items-center gap-3 text-sm ${
                        isMe
                          ? "ring-2 ring-primary bg-primary/10"
                          : i < 3
                            ? "bg-accent/5 border-accent/20"
                            : "bg-card border-border"
                      }`}
                    >
                      <span className="font-black w-6 text-center text-muted-foreground">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">
                          {s.name}
                          {isMe && " (YOU)"}
                        </p>
                        {isMe && i > 0 && (
                          <p className="text-[9px] text-primary/60 font-bold uppercase leading-none mt-0.5">
                            +{pointsToNext + 1} pts to rank up
                          </p>
                        )}
                      </div>
                      <span className="font-mono font-black">{s.score}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Default: show slide
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-4 border-b border-border flex items-center justify-between bg-card/30 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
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
          <Zap className="w-5 h-5 text-primary animate-pulse" />
          <span className="font-display font-black text-lg">
            Slide<span className="text-primary border-b-2 border-primary/30">Buzz</span>
          </span>
        </div>
        <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold font-mono border border-primary/20 shadow-sm">
          SCORE: {myScore}
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        {session.status === "lobby" ? (
          <div className="text-center">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Users className="w-12 h-12 text-primary mx-auto mb-4" />
            </motion.div>
            <h2 className="text-xl font-display font-bold">Waiting for instructor...</h2>
            <p className="text-sm text-muted-foreground mt-1">The session will start soon</p>
          </div>
        ) : (
          <div className="w-full max-w-lg">
            <canvas ref={canvasRef} className="w-full rounded-xl shadow-sm" />
            <p className="text-center text-xs text-muted-foreground mt-2">
              Slide {session.current_slide} of {session.slide_count}
            </p>
          </div>
        )}
      </div>
      <footer className="py-4 text-center text-muted-foreground/30 text-xs font-mono tracking-widest">
        &copy; {new Date().getFullYear()} MK.1
      </footer>
    </div>
  );
};

export default StudentSession;
