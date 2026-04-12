import { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Play,
  Zap,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/services/supabase";
import { renderPdfPage, getPdfPageCount } from "@/services/pdf";
import { generateJoinCode } from "@/services/session";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface SavedSubject {
  id?: string;
  title: string;
  code: string;
  last_used: string;
}

/** Returns (and lazily creates) a stable UUID for this browser/device. */
const getInstructorToken = (): string => {
  const KEY = "instructor_token";
  let token = localStorage.getItem(KEY);
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(KEY, token);
  }
  return token;
};

interface Question {
  slide_number: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  time_limit: number;
}

const InstructorUpload = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const instructorToken = getInstructorToken();

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfStoragePath, setPdfStoragePath] = useState<string | null>(null);
  const [slideCount, setSlideCount] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(1);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);

  // Subject identity
  const [subjectTitle, setSubjectTitle] = useState("");
  const [groupName, setGroupName] = useState("");
  const [joinCode, setJoinCode] = useState(() => generateJoinCode());
  const [baseFolderCode, setBaseFolderCode] = useState<string | null>(null);
  const [savedSubjects, setSavedSubjects] = useState<SavedSubject[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Question form state
  const [showForm, setShowForm] = useState(false);
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correct, setCorrect] = useState("A");
  const [timeLimit, setTimeLimit] = useState(30);
  const [optionCount, setOptionCount] = useState(4);

  const getNextSessionCode = useCallback(
    async (baseCode: string, subject: string) => {
      const normalizedBase = baseCode.trim().toUpperCase();
      if (!normalizedBase) return generateJoinCode();

      try {
        let query = (supabase as any)
          .from("sessions")
          .select("join_code")
          .ilike("join_code", `${normalizedBase}_%`);

        if (user?.id) {
          query = query.eq("instructor_id", user.id);
        }

        if (subject.trim()) {
          query = query.ilike("subject", subject.trim());
        }

        const { data, error } = await query;
        if (error) throw error;

        const usedNumbers = new Set<number>();
        (data || []).forEach((row: { join_code: string }) => {
          const match = row.join_code.toUpperCase().match(new RegExp(`^${normalizedBase}_(\\d+)$`));
          if (match) usedNumbers.add(Number(match[1]));
        });

        let next = 1;
        while (usedNumbers.has(next)) next += 1;
        return `${normalizedBase}_${next}`;
      } catch (err) {
        console.error("Failed to compute next session code:", err);
        return `${normalizedBase}_1`;
      }
    },
    [user?.id]
  );

  // ── Load subjects and user on mount ──────────────────────────────────
  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);

      setLoadingSubjects(true);
      const query = (supabase as any)
        .from("instructor_subjects")
        .select("id, title, code, last_used")
        .order("last_used", { ascending: false })
        .limit(10);

      if (user) {
        query.eq("instructor_id", user.id);
      } else {
        query.eq("instructor_token", instructorToken);
      }

      const { data, error } = await (query as any);
      if (!error && data) {
        setSavedSubjects(
          data.map((r: any) => ({ id: r.id, title: r.title, code: r.code, last_used: r.last_used }))
        );
      }
      setLoadingSubjects(false);
    };
    load();
  }, [instructorToken]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const folder = (params.get("folder") || "").trim();
    const baseCode = (params.get("base_code") || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (folder) setSubjectTitle(folder);
    if (baseCode) setBaseFolderCode(baseCode);
  }, []);

  useEffect(() => {
    const syncFolderCode = async () => {
      if (!baseFolderCode || !subjectTitle.trim()) return;
      const nextCode = await getNextSessionCode(baseFolderCode, subjectTitle.trim());
      setJoinCode(nextCode);
    };
    syncFolderCode();
  }, [baseFolderCode, subjectTitle, getNextSessionCode]);

  // Persistent code logic for tailored sessions
  useEffect(() => {
    const fetchExistingCode = async () => {
      if (baseFolderCode) return;
      if (user && subjectTitle.trim() && groupName.trim()) {
        const { data } = await (supabase as any)
          .from("instructor_subjects")
          .select("code")
          .eq("instructor_id", user.id)
          .ilike("title", subjectTitle.trim())
          .ilike("group_name", groupName.trim())
          .maybeSingle();

        if (data) {
          setBaseFolderCode(data.code.toUpperCase());
          toast.info("Using existing code for this subject/group combination.");
        }
      }
    };
    fetchExistingCode();
  }, [subjectTitle, groupName, user, baseFolderCode]);

  const saveSubject = async (code: string, title: string) => {
    if (!title.trim()) return;
    try {
      const payload: any = {
        title: title.trim(),
        group_name: groupName.trim(),
        code: code.toUpperCase(),
        last_used: new Date().toISOString(),
      };

      if (user) {
        payload.instructor_id = user.id;
      } else {
        payload.instructor_token = instructorToken;
      }

      const { data, error } = await (supabase as any)
        .from("instructor_subjects")
        .upsert(payload, {
          onConflict: user ? "instructor_id,title,group_name" : "instructor_token,code",
          ignoreDuplicates: false,
        })
        .select("id, title, code, last_used")
        .single();

      if (error) {
        console.error("Save Subject Error:", error);
        return; // Don't crash — saving subjects is non-critical
      }

      if (data) {
        setSavedSubjects((prev) =>
          [
            { id: data.id, title: data.title, code: data.code, last_used: data.last_used },
            ...prev.filter((s) => s.code !== data.code),
          ].slice(0, 10)
        );
      }
    } catch (err) {
      console.error("Save Subject Exception:", err); // Non-critical, swallow
    }
  };

  const deleteSubject = async (id: string | undefined, code: string) => {
    if (id) {
      await supabase.from("instructor_subjects").delete().eq("id", id);
    }
    setSavedSubjects((prev) => prev.filter((s) => s.code !== code));
  };

  const loadSavedSubject = (subject: SavedSubject) => {
    setSubjectTitle(subject.title);
    setBaseFolderCode(subject.code.toUpperCase());
  };

  const renderCurrentSlide = useCallback(async () => {
    if (pdfUrl && canvasRef.current) {
      try {
        await renderPdfPage(pdfUrl, currentSlide, canvasRef.current);
      } catch {
        // ignore render errors
      }
    }
  }, [pdfUrl, currentSlide]);

  useEffect(() => {
    renderCurrentSlide();
  }, [renderCurrentSlide]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.type !== "application/pdf") {
      toast.error("Please upload a PDF file.");
      return;
    }

    setUploading(true);
    try {
      // 1. Local Preview Immediately
      const objectUrl = URL.createObjectURL(file);
      setPdfUrl(objectUrl);

      // 2. Get Page Count Locally
      const buffer = await file.arrayBuffer();
      const count = await getPdfPageCount(buffer);
      setSlideCount(count);
      setCurrentSlide(1);

      toast.info("Preparing slides for upload...");

      // 3. Upload to Supabase
      const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { data, error } = await supabase.storage.from("slides").upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      });

      if (error) {
        console.error("Supabase Storage Error:", error);
        throw new Error(error.message);
      }

      const { data: urlData } = supabase.storage.from("slides").getPublicUrl(fileName);

      // 4. Finalize with Public URL
      setPdfUrl(urlData.publicUrl);
      setPdfStoragePath(fileName);

      toast.success(`Slides ready! ${count} pages detected.`);
    } catch (err: any) {
      console.error("Detailed Upload Error:", err);
      toast.error(`Upload failed: ${err.message || "Unknown error"}`);
    } finally {
      setUploading(false);
    }
  };

  const addQuestion = () => {
    if (
      !qText.trim() ||
      !optA.trim() ||
      !optB.trim() ||
      (optionCount >= 3 && !optC.trim()) ||
      (optionCount >= 4 && !optD.trim())
    ) {
      toast.error("Fill in all active question fields.");
      return;
    }
    setQuestions((prev) => [
      ...prev,
      {
        slide_number: currentSlide,
        question_text: qText,
        option_a: optA,
        option_b: optB,
        option_c: optionCount >= 3 ? optC : "",
        option_d: optionCount >= 4 ? optD : "",
        correct_option: correct,
        time_limit: timeLimit,
      },
    ]);
    setQText("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setCorrect("A");
    setTimeLimit(30);
    setShowForm(false);
    toast.success("Question added!");
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const currentSlideQuestions = questions.filter((q) => q.slide_number === currentSlide);

  const startSession = async () => {
    if (!pdfUrl || !pdfStoragePath) {
      toast.error("Upload a PDF first.");
      return;
    }
    if (!joinCode.trim() || joinCode.trim().length < 4) {
      toast.error("Session code must be at least 4 characters.");
      return;
    }

    setStarting(true);
    try {
      const finalCode = joinCode.toUpperCase().trim();

      // Check if that code is already in use by an active session
      const { data: existing } = await supabase
        .from("sessions")
        .select("id, status")
        .eq("join_code", finalCode)
        .neq("status", "ended")
        .maybeSingle();

      if (existing) {
        toast.error(`Code "${finalCode}" is already in use by an active session.`);
        setStarting(false);
        return;
      }

      // Try inserting with extended columns first; fall back to minimal if migration not yet applied
      let session: { id: string } | null = null;
      let sessionError: any = null;

      const basePayload = {
        join_code: finalCode,
        pdf_url: pdfUrl,
        slide_count: slideCount,
        status: "lobby" as const,
      };

      // Attempt with new columns (requires migration to be applied)
      const fullResult = await supabase
        .from("sessions")
        .insert({
          ...basePayload,
          instructor_id: user?.id ?? null,
          subject: subjectTitle.trim() || null,
          group_name: groupName.trim() || null,
          is_tailored: !!user,
        })
        .select("id")
        .single();

      if (
        fullResult.error?.message?.includes("schema cache") ||
        fullResult.error?.message?.includes("Could not find")
      ) {
        // Migration not applied yet — fall back to minimal columns
        console.warn("New columns not found, falling back to base session schema.");
        const fallbackResult = await supabase
          .from("sessions")
          .insert(basePayload)
          .select("id")
          .single();
        session = fallbackResult.data;
        sessionError = fallbackResult.error;
      } else {
        session = fullResult.data;
        sessionError = fullResult.error;
      }

      if (sessionError || !session) {
        console.error("Session Insert Error:", sessionError);
        throw new Error(sessionError?.message || "Failed to create session record");
      }

      // Insert questions
      if (questions.length > 0) {
        console.log("Inserting questions for session:", session.id);
        // Ensure option_c/option_d are at least empty strings to satisfy NOT NULL
        const { error: qError } = await supabase.from("questions").insert(
          questions.map((q) => ({
            ...q,
            option_c: q.option_c || "",
            option_d: q.option_d || "",
            session_id: session.id,
          }))
        );
        if (qError) {
          console.error("Questions Insert Error:", qError);
          throw qError;
        }
      }

      // Save subject for future use — fire-and-forget, non-critical
      const subjectBaseCode = (
        baseFolderCode ||
        finalCode.split("_")[0] ||
        finalCode
      ).toUpperCase();
      saveSubject(subjectBaseCode, subjectTitle || subjectBaseCode).catch((err) =>
        console.warn("saveSubject failed (non-critical):", err)
      );

      navigate(`/instructor/session/${session.id}`);
    } catch (err: any) {
      console.error("Start Session Error:", err);
      toast.error(`Failed to start session: ${err.message || "Unknown error"}`);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="rounded-full"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <span className="font-display font-bold text-lg">
              Slide<span className="text-primary">Buzz</span>
            </span>
          </div>
        </div>
        <Button
          onClick={startSession}
          disabled={!pdfUrl || starting}
          className="gap-2 shadow-lg shadow-primary/20"
        >
          <Play className="w-4 h-4" />
          {starting ? "Starting..." : "Start Session"}
        </Button>
      </header>

      {/* Session Identity Bar */}
      <div className="border-b border-border bg-muted/30 px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 flex-1">
              <BookOpen className="w-4 h-4 text-muted-foreground shrink-0" />
              <Input
                placeholder="Subject (e.g. Physics)"
                value={subjectTitle}
                onChange={(e) => setSubjectTitle(e.target.value)}
                className="h-9 text-sm border-muted bg-background"
              />
              {user && (
                <Input
                  placeholder="Group (e.g. Tutorial 2)"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="h-9 text-sm border-muted bg-background max-w-[150px]"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Session code"
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))
                }
                maxLength={16}
                className="h-9 text-sm font-mono tracking-widest w-36 text-center border-muted bg-background uppercase"
                readOnly={!!baseFolderCode}
              />
              {!baseFolderCode && !user && (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Generate random code"
                  onClick={() => setJoinCode(generateJoinCode())}
                  className="h-9 w-9 shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Saved Subjects quick-pick */}
          {(loadingSubjects || savedSubjects.length > 0) && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground font-medium">Saved:</span>
              {loadingSubjects ? (
                <span className="text-xs text-muted-foreground animate-pulse">Loading...</span>
              ) : (
                savedSubjects.slice(0, 5).map((s) => (
                  <div key={s.code} className="flex items-center gap-0.5">
                    <button
                      onClick={() => loadSavedSubject(s)}
                      className="text-xs bg-primary/10 text-primary hover:bg-primary/15 px-3 py-1 rounded-l-full font-medium transition-colors flex items-center gap-1.5 border border-primary/20 border-r-0"
                    >
                      <span className="font-mono font-bold">{s.code}</span>
                      <span className="text-primary/70">·</span>
                      <span className="truncate max-w-[100px]">{s.title}</span>
                    </button>
                    <button
                      onClick={() => deleteSubject(s.id, s.code)}
                      title="Remove saved subject"
                      className="text-xs bg-primary/10 text-primary/60 hover:bg-destructive/15 hover:text-destructive px-1.5 py-1 rounded-r-full border border-primary/20 transition-colors"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Slide Preview */}
        <div className="lg:col-span-2 space-y-4">
          {!pdfUrl ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="border-2 border-dashed border-border rounded-2xl p-12 flex flex-col items-center justify-center text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium text-foreground">Upload your PDF slides</p>
              <p className="text-sm text-muted-foreground mt-1">Click to browse or drag & drop</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
              {uploading && <p className="text-sm text-primary mt-4">Uploading...</p>}
            </motion.div>
          ) : (
            <div className="space-y-3">
              <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
                <canvas ref={canvasRef} className="w-full" />
              </div>
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentSlide((s) => Math.max(1, s - 1))}
                  disabled={currentSlide <= 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm text-muted-foreground font-medium">
                  Slide {currentSlide} of {slideCount}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentSlide((s) => Math.min(slideCount, s + 1))}
                  disabled={currentSlide >= slideCount}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Questions Panel */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg">Questions (Slide {currentSlide})</h2>
            {pdfUrl && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowForm(!showForm)}
                className="gap-1"
              >
                <Plus className="w-3 h-3" />
                Add
              </Button>
            )}
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <Card>
                  <CardContent className="pt-4 space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Question</Label>
                      <Input
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        placeholder="What is...?"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Number of Options</Label>
                      <Select
                        value={String(optionCount)}
                        onValueChange={(v) => {
                          const count = Number(v);
                          setOptionCount(count);
                          if (count < 4) setOptD("");
                          if (count < 3) setOptC("");
                          // ensure current correct option is within bounds
                          const letters = ["A", "B", "C", "D"];
                          if (letters.indexOf(correct) >= count) setCorrect("A");
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[2, 3, 4].map((n) => (
                            <SelectItem key={n} value={String(n)}>
                              {n} Options
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {[
                      { label: "A", val: optA, set: setOptA },
                      { label: "B", val: optB, set: setOptB },
                      { label: "C", val: optC, set: setOptC },
                      { label: "D", val: optD, set: setOptD },
                    ]
                      .slice(0, optionCount)
                      .map((opt) => (
                        <div key={opt.label} className="space-y-1">
                          <Label className="text-xs">Option {opt.label}</Label>
                          <Input
                            value={opt.val}
                            onChange={(e) => opt.set(e.target.value)}
                            placeholder={`Option ${opt.label}`}
                          />
                        </div>
                      ))}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Correct</Label>
                        <Select value={correct} onValueChange={setCorrect}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {["A", "B", "C", "D"].slice(0, optionCount).map((o) => (
                              <SelectItem key={o} value={o}>
                                {o}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Time (sec)</Label>
                        <Input
                          type="number"
                          value={timeLimit}
                          onChange={(e) => setTimeLimit(Number(e.target.value) || 30)}
                          min={5}
                          max={120}
                        />
                      </div>
                    </div>
                    <Button onClick={addQuestion} className="w-full" size="sm">
                      Save Question
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {currentSlideQuestions.length === 0 && !showForm && (
            <p className="text-sm text-muted-foreground">No questions for this slide.</p>
          )}

          {currentSlideQuestions.map((q, idx) => (
            <Card key={idx}>
              <CardHeader className="pb-2 pt-3 px-4">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-sm font-medium">{q.question_text}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() =>
                      removeQuestion(
                        questions.findIndex(
                          (qq) =>
                            qq.slide_number === q.slide_number &&
                            qq.question_text === q.question_text
                        )
                      )
                    }
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-3">
                <div className="grid grid-cols-2 gap-1 text-xs">
                  {["A", "B", "C", "D"]
                    .filter((letter) => q[`option_${letter.toLowerCase()}` as keyof Question])
                    .map((letter) => (
                      <span
                        key={letter}
                        className={`px-2 py-1 rounded ${
                          q.correct_option === letter
                            ? "bg-success/10 text-success font-medium"
                            : "text-muted-foreground"
                        }`}
                      >
                        {letter}: {q[`option_${letter.toLowerCase()}` as keyof Question]}
                      </span>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">⏱ {q.time_limit}s</p>
              </CardContent>
            </Card>
          ))}

          {/* All questions summary */}
          {questions.length > 0 && (
            <div className="mt-4 p-3 bg-muted rounded-xl">
              <p className="text-xs text-muted-foreground font-medium">
                Total: {questions.length} question{questions.length !== 1 && "s"} across{" "}
                {new Set(questions.map((q) => q.slide_number)).size} slide
                {new Set(questions.map((q) => q.slide_number)).size !== 1 && "s"}
              </p>
            </div>
          )}
        </div>
      </div>
      <footer className="py-8 text-center text-muted-foreground/30 text-xs font-mono tracking-widest">
        &copy; {new Date().getFullYear()} MK.1
      </footer>
    </div>
  );
};

export default InstructorUpload;
