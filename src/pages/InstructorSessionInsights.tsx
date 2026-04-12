import { useState, useMemo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { 
  ChevronLeft, 
  BarChart3, 
  Users, 
  Calendar,
  Layers,
  HelpCircle,
  Trophy,
  CheckCircle2,
  Hash,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import DashboardLayout from "@/components/DashboardLayout";
import { useSessionInsights } from "@/hooks/useInstructorData";

const InstructorSessionInsights = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading } = useSessionInsights(id);

  const questionStats = useMemo(() => {
    if (!data) return [];
    return data.questions.map(q => {
      const qAnswers = data.answers.filter(a => a.question_id === q.id);
      const correctAnswers = qAnswers.filter(a => a.is_correct);
      const total = qAnswers.length;
      const percentCorrect = total > 0 ? Math.round((correctAnswers.length / total) * 100) : 0;
      
      return {
        ...q,
        total,
        percentCorrect
      };
    });
  }, [data]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center flex-1">
          <div className="animate-pulse flex flex-col items-center">
            <BarChart3 className="w-12 h-12 text-muted-foreground/40 mb-4" />
            <p className="text-muted-foreground">Loading insights...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!data || !data.session) return null;

  const { session, questions, students } = data;

  return (
    <DashboardLayout>
      <header className="px-8 py-6 bg-background/50 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-4 mb-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate(-1)}
            className="rounded-full hover:bg-muted"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{session.subject}</span>
            <span>/</span>
            <span className="text-foreground font-medium">Session {session.join_code}</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <BarChart3 className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Session Insights</h1>
              <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5" />
                  <span className="font-mono">{session.join_code}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(session.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>{students.length} students</span>
                </div>
              </div>
            </div>
          </div>
          
          <Button variant="outline" className="rounded-xl gap-2 h-11 px-5 border-border/60">
            <Download className="w-4 h-4" />
            Export Data
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col p-8">
        <Tabs defaultValue="questions" className="flex-1 flex flex-col">
          <TabsList className="bg-muted/50 p-1 rounded-2xl w-fit mb-8 border border-border/40">
            <TabsTrigger value="slides" className="rounded-xl px-6 gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <Layers className="w-4 h-4" />
              Slides
            </TabsTrigger>
            <TabsTrigger value="questions" className="rounded-xl px-6 gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <HelpCircle className="w-4 h-4" />
              Questions
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="rounded-xl px-6 gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <Trophy className="w-4 h-4" />
              Leaderboard
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-auto pr-4 -mr-4">
            <TabsContent value="slides" className="m-0 mt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {Array.from({ length: session.slide_count || 0 }).map((_, i) => {
                  const hasQuestion = questions.some((q: any) => q.slide_number === i + 1);
                  return (
                    <Card key={i} className={`rounded-2xl border-border/40 overflow-hidden group transition-all duration-300 ${hasQuestion ? "ring-2 ring-primary/20 bg-primary/[0.02]" : "bg-card"}`}>
                      <div className="aspect-video bg-muted/30 flex items-center justify-center relative">
                        <span className="text-4xl font-bold text-muted-foreground/20 italic">{i + 1}</span>
                        {hasQuestion && (
                          <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                            <HelpCircle className="w-4 h-4" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/[0.03] transition-colors" />
                      </div>
                      <CardContent className="p-4 flex items-center justify-between">
                        <span className="text-sm font-semibold text-muted-foreground">Slide {i + 1}</span>
                        {hasQuestion && <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Question</span>}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="questions" className="m-0 mt-0 space-y-6 pb-8">
              {questionStats.length > 0 ? (
                questionStats.map((q, idx) => (
                  <Card key={q.id} className="rounded-2xl border-border/40 overflow-hidden shadow-sm bg-card hover:shadow-md transition-shadow">
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                              Slide {q.slide_number}
                            </span>
                            <span className="text-muted-foreground text-xs">•</span>
                            <span className="text-muted-foreground text-xs">{q.total} responses</span>
                          </div>
                          <CardTitle className="text-xl leading-tight pt-1">{q.question_text}</CardTitle>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-2xl font-bold ${q.percentCorrect >= 70 ? "text-emerald-500" : q.percentCorrect >= 40 ? "text-amber-500" : "text-rose-500"}`}>
                            {q.percentCorrect}%
                          </span>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">Correct</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <Progress value={q.percentCorrect} className={`h-2.5 rounded-full ${q.percentCorrect >= 70 ? "bg-emerald-500/20" : q.percentCorrect >= 40 ? "bg-amber-500/20" : "bg-rose-500/20"}`} />
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {["A", "B", "C", "D"].map(opt => {
                          const optionKey = `option_${opt.toLowerCase()}` as keyof typeof q;
                          const optionText = q[optionKey] as string;
                          if (!optionText) return null;
                          
                          const isCorrect = q.correct_option === opt;
                          
                          return (
                            <div 
                              key={opt}
                              className={`p-4 rounded-xl border flex items-center justify-between transition-all duration-200 ${
                                isCorrect 
                                  ? "bg-emerald-500/[0.03] border-emerald-500/30 text-emerald-800" 
                                  : "bg-muted/30 border-border/40 text-muted-foreground"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                                  isCorrect ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                                }`}>
                                  {opt}
                                </div>
                                <span className="font-medium">{optionText}</span>
                              </div>
                              {isCorrect && (
                                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                                  <span>Correct</span>
                                  <CheckCircle2 className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed border-border/60">
                   <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                   <h3 className="text-lg font-semibold">No questions found</h3>
                   <p className="text-muted-foreground mt-1">This session did not contain any interactive questions.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="leaderboard" className="m-0 mt-0">
              <Card className="rounded-2xl border-border/40 overflow-hidden shadow-sm bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-muted/50 border-b border-border/40">
                        <th className="px-8 py-5 text-xs font-bold text-muted-foreground uppercase tracking-wider">Rank</th>
                        <th className="px-8 py-5 text-xs font-bold text-muted-foreground uppercase tracking-wider">Student Name</th>
                        <th className="px-8 py-5 text-xs font-bold text-muted-foreground uppercase tracking-wider">Student ID</th>
                        <th className="px-8 py-5 text-xs font-bold text-muted-foreground uppercase tracking-wider text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {students.length > 0 ? (
                        students.map((student: any, idx: number) => (
                          <tr key={student.id} className="hover:bg-muted/20 transition-colors">
                            <td className="px-8 py-4">
                              <div className="flex items-center gap-3">
                                {idx === 0 ? (
                                  <div className="w-8 h-8 rounded-lg bg-amber-400 flex items-center justify-center text-amber-900 shadow-lg shadow-amber-400/20">
                                    <Trophy className="w-4 h-4" />
                                  </div>
                                ) : (
                                  <span className="w-8 text-center font-mono font-bold text-muted-foreground/60">{idx + 1}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-8 py-4">
                              <span className="font-bold text-foreground">{student.name}</span>
                            </td>
                            <td className="px-8 py-4">
                              <span className="font-mono text-xs text-muted-foreground px-2 py-1 rounded-md bg-muted">
                                {student.student_ext_id}
                              </span>
                            </td>
                            <td className="px-8 py-4 text-right">
                              <span className="text-xl font-bold text-primary">{student.score}</span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-8 py-20 text-center text-muted-foreground font-medium">
                            No students registered for this session.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default InstructorSessionInsights;
