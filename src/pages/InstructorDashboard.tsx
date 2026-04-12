import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Plus,
  BarChart3,
  Calendar,
  Search,
  Filter,
  LogOut,
  RefreshCw,
  Play,
  ChevronLeft,
  Presentation,
  Pencil,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";

interface Session {
  id: string;
  join_code: string;
  pdf_url: string;
  slide_count: number;
  status: string;
  subject?: string | null;
  group_name?: string | null;
  created_at: string;
}

interface Student {
  id: string;
  name: string;
  score: number;
  session_id: string;
}

interface SubjectFolder {
  id: string;
  title: string;
  code: string;
  created_at: string;
}

const InstructorDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<any>(null);
  const [folders, setFolders] = useState<SubjectFolder[]>([]);
  const [folderTitle, setFolderTitle] = useState("");
  const [folderCode, setFolderCode] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }
      setUser(user);
      fetchSessions(user.id);
      fetchFolders(user.id);
    };
    checkAuth();
  }, [navigate]);

  const fetchFolders = async (userId: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from("instructor_subjects")
        .select("id, title, code, created_at")
        .eq("instructor_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFolders(data || []);
    } catch (error: any) {
      console.error("Fetch folders failed:", error);
      toast.error("Failed to load folders");
    }
  };

  const fetchSessions = async (userId: string) => {
    setLoading(true);
    try {
      let result = await (supabase as any)
        .from("sessions")
        .select("*")
        .eq("instructor_id", userId)
        .order("created_at", { ascending: false });

      if (result.error) {
        result = await (supabase as any)
          .from("sessions")
          .select("*")
          .order("created_at", { ascending: false });
      }

      if (result.error) {
        toast.error(`Failed to load sessions: ${result.error.message}`);
        setSessions([]);
        return;
      }

      setSessions(result.data || []);
    } catch (error: any) {
      toast.error(`Failed to load sessions: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaderboard = async (sessionId: string) => {
    try {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("session_id", sessionId)
        .order("score", { ascending: false });

      if (error) throw error;
      setStudents(data || []);
    } catch {
      toast.error("Failed to load leaderboard");
    }
  };

  useEffect(() => {
    if (selectedSessionId) {
      fetchLeaderboard(selectedSessionId);
    }
  }, [selectedSessionId]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const randomBaseCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setFolderCode(code);
  };

  const createFolder = async () => {
    if (!user) return;

    const normalizedTitle = folderTitle.trim();
    const normalizedCode = folderCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (!normalizedTitle) {
      toast.error("Folder name is required");
      return;
    }
    if (normalizedCode.length < 4) {
      toast.error("Base code must be at least 4 characters");
      return;
    }

    const duplicate = folders.find(
      (f) => f.title.toLowerCase() === normalizedTitle.toLowerCase() || f.code === normalizedCode
    );
    if (duplicate) {
      toast.error("Folder name or base code already exists");
      return;
    }

    setCreatingFolder(true);
    try {
      const { data, error } = await (supabase as any)
        .from("instructor_subjects")
        .insert({
          instructor_id: user.id,
          title: normalizedTitle,
          code: normalizedCode,
          group_name: null,
          last_used: new Date().toISOString(),
        })
        .select("id, title, code, created_at")
        .single();

      if (error) throw error;

      setFolders((prev) => [data, ...prev]);
      setFolderTitle("");
      setFolderCode("");
      toast.success("Folder created");
    } catch (error: any) {
      toast.error(error.message || "Failed to create folder");
    } finally {
      setCreatingFolder(false);
    }
  };

  const filteredSessions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return sessions;
    return sessions.filter((s) => {
      const subject = (s.subject || "").toLowerCase();
      return subject.includes(term) || s.join_code.toLowerCase().includes(term);
    });
  }, [sessions, search]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.status === "active") || sessions[0] || null,
    [sessions]
  );

  const activeCount = useMemo(
    () => sessions.filter((s) => s.status === "active").length,
    [sessions]
  );

  const leaderboardSession = sessions.find((s) => s.id === selectedSessionId) || null;

  return (
    <div className="h-screen bg-background flex overflow-hidden">
      <aside className="w-64 h-screen border-r border-border/60 bg-card hidden md:flex flex-col p-4">
        <div
          className="flex items-center gap-2 px-2 py-3 cursor-pointer"
          onClick={() => navigate("/")}
        >
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Zap className="w-5 h-5" />
          </div>
          <span className="text-2xl font-bold font-display">SlideBuzz</span>
        </div>

        <nav className="mt-4 flex-1 space-y-1">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 bg-primary/10 text-primary hover:bg-primary/15"
            onClick={() => {
              setSelectedSessionId(null);
              navigate("/instructor/dashboard");
            }}
          >
            <Presentation className="w-4 h-4" />
            Dashboard
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
            onClick={() => navigate("/instructor/upload")}
          >
            <Plus className="w-4 h-4" />
            Sessions
          </Button>
          <Button
            variant="ghost"
            className={`w-full justify-start gap-3 ${selectedSessionId ? "bg-primary/10 text-primary hover:bg-primary/15" : "text-muted-foreground hover:text-foreground"}`}
            onClick={() => {
              if (activeSession) setSelectedSessionId(activeSession.id);
            }}
            disabled={!activeSession}
          >
            <BarChart3 className="w-4 h-4" />
            Leaderboard
          </Button>
        </nav>

        <div className="pt-4 border-t border-border/60 mt-auto">
          <div className="flex items-center gap-3 px-2 py-3 bg-muted/40 rounded-xl mb-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold uppercase">
              {user?.email?.charAt(0) || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate">Instructor</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/5"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      <main className="flex-1 h-screen flex flex-col min-w-0 bg-muted/20 overflow-hidden">
        <header className="px-4 md:px-6 py-3 border-b border-border/60 bg-background/80 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Home / Instructor / {selectedSessionId ? "Leaderboard" : "Dashboard"}
              </p>
              <h1 className="text-xl md:text-2xl font-semibold">Instructor Dashboard</h1>
            </div>
            {selectedSessionId && (
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => setSelectedSessionId(null)}
              >
                <ChevronLeft className="w-4 h-4" />
                Back to Dashboard
              </Button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
          <Card className="rounded-2xl border-0 shadow-sm bg-background">
            <CardContent className="p-5 md:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Live Mode</p>
                  <h2 className="text-2xl font-bold mt-1">
                    {activeSession
                      ? activeSession.subject || "Continue Live Session"
                      : "Start Live Session"}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {activeSession
                      ? `Code ${activeSession.join_code} · ${new Date(activeSession.created_at).toLocaleDateString()}`
                      : "Start a session to enter teaching mode with slides, timer, responses, and leaderboard."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {activeSession ? (
                    <Button
                      className="gap-2"
                      onClick={() => navigate(`/instructor/session/${activeSession.id}`)}
                    >
                      <Play className="w-4 h-4" />
                      Continue Session
                    </Button>
                  ) : (
                    <Button className="gap-2" onClick={() => navigate("/instructor/upload")}>
                      <Play className="w-4 h-4" />
                      Start Session
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => activeSession && setSelectedSessionId(activeSession.id)}
                    disabled={!activeSession}
                  >
                    <BarChart3 className="w-4 h-4" />
                    Responses
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="rounded-xl border-0 shadow-sm bg-background">
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                  Total Sessions
                </p>
                <p className="text-3xl font-bold mt-1">{sessions.length}</p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-0 shadow-sm bg-background">
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                  Active Codes
                </p>
                <p className="text-3xl font-bold mt-1">{activeCount}</p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-0 shadow-sm bg-background">
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Folders</p>
                <p className="text-3xl font-bold mt-1">{folders.length}</p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-0 shadow-sm bg-background">
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                  Live Responses
                </p>
                <p className="text-3xl font-bold mt-1">{students.length}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-2xl border-0 shadow-sm bg-background">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Subject Folders</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_44px_140px] gap-2">
                <Input
                  placeholder="Folder name"
                  value={folderTitle}
                  onChange={(e) => setFolderTitle(e.target.value)}
                />
                <Input
                  placeholder="Base code"
                  value={folderCode}
                  onChange={(e) =>
                    setFolderCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                  }
                  maxLength={8}
                  className="font-mono"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={randomBaseCode}
                  title="Randomize base code"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
                <Button onClick={createFolder} disabled={creatingFolder}>
                  {creatingFolder ? "Creating..." : "Add"}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {folders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No folders yet.</p>
                ) : (
                  folders.map((folder) => {
                    const folderSessions = sessions.filter((s) => {
                      if ((s.subject || "").toLowerCase() !== folder.title.toLowerCase())
                        return false;
                      const pattern = new RegExp(`^${folder.code}_(\\d+)$`, "i");
                      return pattern.test(s.join_code);
                    });

                    return (
                      <Card
                        key={folder.id}
                        className="rounded-xl border-0 shadow-sm hover:shadow-md transition-shadow bg-muted/30"
                      >
                        <CardContent className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{folder.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {folderSessions.length} sessions
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-mono bg-background px-2 py-1 rounded-md">
                              {folder.code}
                            </span>
                            <Button
                              size="sm"
                              className="gap-1"
                              onClick={() =>
                                navigate(
                                  `/instructor/upload?folder=${encodeURIComponent(folder.title)}&base_code=${encodeURIComponent(folder.code)}`
                                )
                              }
                            >
                              <Play className="w-3.5 h-3.5" />
                              Start Session
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() =>
                                navigate(
                                  `/instructor/upload?folder=${encodeURIComponent(folder.title)}&base_code=${encodeURIComponent(folder.code)}`
                                )
                              }
                              title="Quick create"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-0 shadow-sm bg-background">
            <CardContent className="p-3 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search sessions or codes..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon" title="Filter">
                <Filter className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>

          <AnimatePresence mode="wait">
            {selectedSessionId ? (
              <motion.div
                key="leaderboard"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Card className="rounded-2xl border-0 shadow-sm bg-background overflow-hidden">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Leaderboard{" "}
                      {leaderboardSession ? `· ${leaderboardSession.subject || "Session"}` : ""}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-border/60">
                            <th className="px-5 py-3 text-xs text-muted-foreground uppercase">
                              Rank
                            </th>
                            <th className="px-5 py-3 text-xs text-muted-foreground uppercase">
                              Student
                            </th>
                            <th className="px-5 py-3 text-xs text-muted-foreground uppercase">
                              Score
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {students.length > 0 ? (
                            students.map((s, idx) => (
                              <tr
                                key={s.id}
                                className="border-b border-border/40 hover:bg-muted/20"
                              >
                                <td className="px-5 py-3 font-mono">{idx + 1}</td>
                                <td className="px-5 py-3 font-medium">{s.name}</td>
                                <td className="px-5 py-3 font-semibold">{s.score}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td
                                colSpan={3}
                                className="px-5 py-8 text-center text-muted-foreground"
                              >
                                No responses yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="sessions"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
              >
                {loading ? (
                  Array(6)
                    .fill(0)
                    .map((_, i) => (
                      <div key={i} className="h-40 rounded-xl bg-card animate-pulse" />
                    ))
                ) : filteredSessions.length > 0 ? (
                  filteredSessions.map((session) => (
                    <Card
                      key={session.id}
                      className="rounded-xl border-0 shadow-sm hover:shadow-md transition-all bg-background"
                    >
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-base truncate">
                              {session.subject || "Untitled Session"}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {session.group_name || "General"}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono bg-muted px-2 py-1 rounded-md">
                            {session.join_code}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{new Date(session.created_at).toLocaleDateString()}</span>
                          </div>
                          <span className="capitalize">{session.status}</span>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <Button
                            className="flex-1 gap-1"
                            onClick={() => navigate(`/instructor/session/${session.id}`)}
                          >
                            <Play className="w-3.5 h-3.5" />
                            {session.status === "active" ? "Continue" : "Re-run"}
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => setSelectedSessionId(session.id)}
                            title="Stats"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() =>
                              navigate(
                                `/instructor/upload?folder=${encodeURIComponent(session.subject || "")}`
                              )
                            }
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-full rounded-2xl bg-background p-10 text-center shadow-sm">
                    <FolderOpen className="w-10 h-10 mx-auto text-muted-foreground/60 mb-3" />
                    <p className="font-semibold">No sessions found</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Create a new session to start teaching live.
                    </p>
                    <Button className="mt-4" onClick={() => navigate("/instructor/upload")}>
                      Start Session
                    </Button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default InstructorDashboard;
