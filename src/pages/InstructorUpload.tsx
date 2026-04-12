import { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Upload, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2, 
  Play, 
  RefreshCw,
  BookOpen,
  Layers,
  HelpCircle,
  Clock,
  CheckCircle2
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
import DashboardLayout from "@/components/DashboardLayout";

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

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfStoragePath, setPdfStoragePath] = useState<string | null>(null);
  const [slideCount, setSlideCount] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(1);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);

  const [subjectTitle, setSubjectTitle] = useState("");
  const [groupName, setGroupName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [user, setUser] = useState<any>(null);

  // Question form
  const [showForm, setShowForm] = useState(false);
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correct, setCorrect] = useState("A");
  const [timeLimit, setTimeLimit] = useState(30);
  const [optionCount, setOptionCount] = useState(4);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      const params = new URLSearchParams(window.location.search);
      const folder = (params.get("folder") || "").trim();
      const baseCode = (params.get("base_code") || "").trim().toUpperCase();

      if (folder) setSubjectTitle(folder);
      
      if (baseCode) {
        // Find next session number for this base code
        const { data } = await supabase
          .from("sessions")
          .select("join_code")
          .ilike("join_code", `${baseCode}_%`);
        
        const usedNumbers = (data || []).map(r => {
          const m = r.join_code.match(/_(\d+)$/);
          return m ? parseInt(m[1]) : 0;
        });
        const next = usedNumbers.length > 0 ? Math.max(...usedNumbers) + 1 : 1;
        setJoinCode(`${baseCode}_${next}`);
      } else {
        setJoinCode(generateJoinCode());
      }
    };
    init();
  }, []);

  const renderCurrentSlide = useCallback(async () => {
    if (pdfUrl && canvasRef.current) {
      try {
        await renderPdfPage(pdfUrl, currentSlide, canvasRef.current);
      } catch (e) {
        console.error("PDF Render Error", e);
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
      const objectUrl = URL.createObjectURL(file);
      setPdfUrl(objectUrl);

      const buffer = await file.arrayBuffer();
      const count = await getPdfPageCount(buffer);
      setSlideCount(count);
      setCurrentSlide(1);

      const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { data, error } = await supabase.storage.from("slides").upload(fileName, file);

      if (error) throw error;

      const { data: urlData } = supabase.storage.from("slides").getPublicUrl(fileName);
      setPdfUrl(urlData.publicUrl);
      setPdfStoragePath(fileName);
      toast.success(`Loaded ${count} slides!`);
    } catch (err: any) {
      toast.error(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const addQuestion = () => {
    if (!qText.trim() || !optA.trim() || !optB.trim()) {
      toast.error("Question and at least 2 options are required.");
      return;
    }
    setQuestions([
      ...questions,
      {
        slide_number: currentSlide,
        question_text: qText,
        option_a: optA,
        option_b: optB,
        option_c: optC,
        option_d: optD,
        correct_option: correct,
        time_limit: timeLimit,
      }
    ]);
    setQText(""); setOptA(""); setOptB(""); setOptC(""); setOptD("");
    setShowForm(false);
    toast.success("Question added to slide " + currentSlide);
  };

  const startSession = async () => {
    if (!pdfUrl) return toast.error("Upload slides first");
    if (!subjectTitle.trim()) return toast.error("Subject title is required");

    setStarting(true);
    try {
      const { data: session, error: sErr } = await supabase
        .from("sessions")
        .insert({
          join_code: joinCode,
          pdf_url: pdfUrl,
          slide_count: slideCount,
          status: "lobby",
          instructor_id: user.id,
          subject: subjectTitle,
          group_name: groupName || null
        })
        .select("id")
        .single();

      if (sErr) throw sErr;

      if (questions.length > 0) {
        await supabase.from("questions").insert(
          questions.map(q => ({ ...q, session_id: session.id }))
        );
      }

      toast.success("Session created!");
      navigate(`/instructor/session/${session.id}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setStarting(false);
    }
  };

  const currentSlideQuestions = questions.filter(q => q.slide_number === currentSlide);

  return (
    <DashboardLayout>
      <header className="px-8 py-6 bg-background/50 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{subjectTitle || "New Subject"}</span>
            <span>/</span>
            <span className="text-foreground font-medium">Create Session</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">Setup New Session</h1>
          <Button 
            onClick={startSession} 
            disabled={!pdfUrl || starting} 
            className="h-11 px-8 rounded-xl gap-2 shadow-lg shadow-primary/20"
          >
            <Play className="w-5 h-5" />
            {starting ? "Starting..." : "Start Session"}
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Config */}
          <div className="lg:col-span-2 space-y-8">
             <Card className="rounded-3xl border-border/40 overflow-hidden shadow-sm">
               <CardHeader className="bg-muted/30 border-b border-border/40">
                 <CardTitle className="text-lg flex items-center gap-2">
                   <BookOpen className="w-5 h-5 text-primary" />
                   Session Identity
                 </CardTitle>
               </CardHeader>
               <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Subject Name</Label>
                    <Input 
                      value={subjectTitle} 
                      onChange={e => setSubjectTitle(e.target.value)} 
                      placeholder="e.g. Digital Marketing"
                      className="rounded-xl h-12"
                    />
                 </div>
                 <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Session Code</Label>
                    <div className="flex gap-2">
                      <Input 
                        value={joinCode} 
                        onChange={e => setJoinCode(e.target.value.toUpperCase())}
                        className="rounded-xl h-12 font-mono tracking-widest"
                      />
                      <Button variant="outline" size="icon" onClick={() => setJoinCode(generateJoinCode())} className="h-12 w-12 rounded-xl">
                        <RefreshCw className="w-4 h-4" />
                      </Button>
                    </div>
                 </div>
               </CardContent>
             </Card>

             <Card className="rounded-3xl border-border/40 overflow-hidden shadow-sm">
                <CardHeader className="bg-muted/30 border-b border-border/40 flex flex-row items-center justify-between">
                   <CardTitle className="text-lg flex items-center gap-2">
                      <Layers className="w-5 h-5 text-primary" />
                      Slides Preview
                   </CardTitle>
                   {pdfUrl && (
                     <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setCurrentSlide(s => Math.max(1, s - 1))}
                          disabled={currentSlide <= 1}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <span className="text-xs font-bold font-mono">
                          {currentSlide} / {slideCount}
                        </span>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setCurrentSlide(s => Math.min(slideCount, s + 1))}
                          disabled={currentSlide >= slideCount}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                     </div>
                   )}
                </CardHeader>
                <CardContent className="p-0">
                   {!pdfUrl ? (
                      <div 
                        className="py-20 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/10 transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                      >
                         <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                            <Upload className="w-8 h-8" />
                         </div>
                         <h3 className="text-lg font-bold">Upload Slide PDF</h3>
                         <p className="text-muted-foreground mt-1">Drag and drop or click to browse</p>
                         <input ref={fileInputRef} type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
                      </div>
                   ) : (
                      <div className="bg-black/5 p-4">
                         <div className="bg-white rounded-xl shadow-2xl overflow-hidden border border-border/40">
                            <canvas ref={canvasRef} className="w-full" />
                         </div>
                      </div>
                   )}
                </CardContent>
             </Card>
          </div>

          {/* Questions Sidebar */}
          <div className="space-y-6">
             <Card className="rounded-3xl border-border/40 overflow-hidden shadow-sm sticky top-8">
                <CardHeader className="bg-muted/30 border-b border-border/40 flex flex-row items-center justify-between">
                   <CardTitle className="text-base flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-primary" />
                      Questions
                   </CardTitle>
                   {pdfUrl && (
                     <Button size="icon" variant="ghost" onClick={() => setShowForm(!showForm)} className="h-8 w-8 rounded-lg">
                        {showForm ? <Trash2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                     </Button>
                   )}
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                   {showForm ? (
                     <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="space-y-1.5">
                           <Label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Question Text</Label>
                           <Input value={qText} onChange={e => setQText(e.target.value)} placeholder="Type your question..." className="rounded-xl" />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                           {['A', 'B', 'C', 'D'].map(opt => (
                              <div key={opt} className="space-y-1">
                                 <Label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Option {opt}</Label>
                                 <Input 
                                   value={opt === 'A' ? optA : opt === 'B' ? optB : opt === 'C' ? optC : optD} 
                                   onChange={e => {
                                      if (opt === 'A') setOptA(e.target.value);
                                      if (opt === 'B') setOptB(e.target.value);
                                      if (opt === 'C') setOptC(e.target.value);
                                      if (opt === 'D') setOptD(e.target.value);
                                   }} 
                                   placeholder={`Choice ${opt}`} 
                                   className="rounded-xl h-10" 
                                 />
                              </div>
                           ))}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1.5">
                               <Label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Correct Answer</Label>
                               <Select value={correct} onValueChange={setCorrect}>
                                  <SelectTrigger className="rounded-xl">
                                     <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="rounded-xl">
                                     <SelectItem value="A">A</SelectItem>
                                     <SelectItem value="B">B</SelectItem>
                                     <SelectItem value="C">C</SelectItem>
                                     <SelectItem value="D">D</SelectItem>
                                  </SelectContent>
                               </Select>
                            </div>
                            <div className="space-y-1.5">
                               <Label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Timer (sec)</Label>
                               <div className="relative">
                                  <Input type="number" value={timeLimit} onChange={e => setTimeLimit(parseInt(e.target.value))} className="rounded-xl pr-8" />
                                  <Clock className="w-3 h-3 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                               </div>
                            </div>
                        </div>

                        <Button onClick={addQuestion} className="w-full rounded-xl">Save Question</Button>
                     </div>
                   ) : (
                     <div className="space-y-3">
                        {currentSlideQuestions.length > 0 ? (
                          currentSlideQuestions.map((q, i) => (
                             <div key={i} className="p-3 rounded-2xl bg-primary/5 border border-primary/10 flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                   <p className="text-sm font-bold truncate">{q.question_text}</p>
                                   <div className="flex items-center gap-2 mt-1">
                                      <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase tracking-wider">Correct: {q.correct_option}</span>
                                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                         <Clock className="w-2.5 h-2.5" />
                                         {q.time_limit}s
                                      </span>
                                   </div>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-6 w-6 rounded-lg text-muted-foreground hover:text-destructive"
                                  onClick={() => setQuestions(questions.filter(qu => qu !== q))}
                                >
                                   <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                             </div>
                          ))
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                             <p className="text-xs">No questions for slide {currentSlide}</p>
                             {pdfUrl && (
                               <Button variant="link" size="sm" onClick={() => setShowForm(true)} className="text-primary text-xs h-auto p-0 mt-2">
                                  + Add one now
                               </Button>
                             )}
                          </div>
                        )}

                        <div className="pt-4 border-t border-border/40 mt-4">
                           <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
                              <span>Total Summary</span>
                              <span className="text-foreground">{questions.length} Questions</span>
                           </div>
                           <div className="flex flex-wrap gap-1.5">
                              {questions.map((q, i) => (
                                 <div 
                                    key={i} 
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold cursor-pointer transition-colors ${q.slide_number === currentSlide ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
                                    onClick={() => setCurrentSlide(q.slide_number)}
                                 >
                                    {q.slide_number}
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>
                   )}
                </CardContent>
             </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default InstructorUpload;
