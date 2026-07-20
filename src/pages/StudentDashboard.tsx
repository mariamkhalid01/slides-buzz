import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Zap,
  Users,
  Trophy,
  BookOpen,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  ChevronLeft,
  Calendar,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Footer from "@/components/Footer";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";

interface JoinedSession {
  id: string;
  name: string;
  score: number;
  session_id: string;
  session: {
    join_code: string;
    subject: string | null;
    group_name: string | null;
    status: string;
    created_at: string;
  };
  rank?: number;
}

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [joinedSessions, setJoinedSessions] = useState<JoinedSession[]>([]);
  const [user, setUser] = useState<any>(null);
  const [search, setSearch] = useState("");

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
      fetchJoinedSessions(user.id);
    };
    checkAuth();
  }, [navigate]);

  const fetchJoinedSessions = async (userId: string) => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("students")
        .select(
          `
          id,
          name,
          score,
          session_id,
          session:sessions (
            join_code,
            subject,
            group_name,
            status,
            created_at
          )
        `
        )
        .eq("user_id", userId)
        .order("joined_at", { ascending: false });

      if (error) throw error;

      // For each session, we need to find the rank
      const sessionsWithRank = await Promise.all(
        (data || []).map(async (item: any) => {
          const { count } = await supabase
            .from("students")
            .select("id", { count: "exact", head: true })
            .eq("session_id", item.session_id)
            .gt("score", item.score);

          return {
            ...item,
            rank: (count || 0) + 1,
          };
        })
      );

      setJoinedSessions(sessionsWithRank);
    } catch (error: any) {
      toast.error("Failed to load your sessions");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const filtered = joinedSessions.filter(
    (s) =>
      s.session.subject?.toLowerCase().includes(search.toLowerCase()) ||
      s.session.join_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar - Similar to Instructor but limited */}
      <aside className="w-64 border-r border-border bg-card hidden md:flex flex-col p-6">
        <div className="flex items-center gap-3 mb-10 cursor-pointer" onClick={() => navigate("/")}>
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Zap className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold font-display">SlideBuzz</span>
        </div>

        <nav className="flex-1 space-y-2">
          <Button variant="ghost" className="w-full justify-start gap-3 bg-primary/5 text-primary">
            <LayoutDashboard className="w-4 h-4" />
            My Progress
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground"
            onClick={() => navigate("/join")}
          >
            <Users className="w-4 h-4" />
            Join New Session
          </Button>
        </nav>

        <div className="pt-6 border-t border-border">
          <div className="flex items-center gap-3 px-2 py-3 bg-muted/30 rounded-xl mb-4">
            <div className="w-8 h-8 rounded-full bg-secondary/20 flex items-center justify-center text-secondary text-xs font-bold uppercase">
              {user?.email?.charAt(0) || "S"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate">Student</p>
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

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-muted/10 overflow-hidden">
        <header className="px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border bg-background/50 backdrop-blur-md sticky top-0 z-10">
          <div>
            <h1 className="text-2xl font-bold">Student Dashboard</h1>
            <p className="text-muted-foreground text-sm">
              Track your performance across all sessions
            </p>
          </div>
          <Button onClick={() => navigate("/join")} className="gap-2 shadow-lg shadow-primary/20">
            <Zap className="w-4 h-4" />
            Join Session
          </Button>
        </header>

        <div className="flex-1 overflow-auto">
          <div className="p-8 space-y-8 max-w-7xl mx-auto w-full">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search sessions..."
                  className="pl-10 bg-background border-border/50"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading ? (
                Array(3)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="h-48 bg-card animate-pulse rounded-2xl border border-border"
                    />
                  ))
              ) : filtered.length > 0 ? (
                filtered.map((item) => (
                  <Card
                    key={item.id}
                    className="group hover:border-primary/40 transition-all cursor-pointer overflow-hidden border-border/50 bg-background"
                    onClick={() => navigate(`/student/session/${item.session_id}`)}
                  >
                    <CardHeader className="pb-3 px-6 pt-6">
                      <div className="flex justify-between items-start">
                        <div
                          className={`px-2 py-1 rounded text-[10px] font-mono font-bold uppercase ${item.session.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}
                        >
                          {item.session.status}
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {item.session.join_code}
                        </span>
                      </div>
                      <CardTitle className="text-lg pt-2 group-hover:text-primary transition-colors">
                        {item.session.subject || "Untitled Session"}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {item.session.group_name || "General Group"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="px-6 pb-6 pt-0">
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                            Your Rank
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Trophy
                              className={`w-4 h-4 ${item.rank === 1 ? "text-yellow-500" : "text-primary/40"}`}
                            />
                            <span className="text-xl font-bold font-mono">#{item.rank}</span>
                          </div>
                        </div>
                        <div className="flex flex-col text-right">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                            Score
                          </span>
                          <span className="text-xl font-bold mt-0.5 text-primary">{item.score}</span>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(item.session.created_at).toLocaleDateString()}
                        </div>
                        <span className="flex items-center gap-1 group-hover:text-primary transition-colors">
                          View Session <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="col-span-full py-12 text-center bg-card border border-dashed border-border rounded-2xl">
                  <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
                  <h3 className="text-xl font-bold">No sessions joined yet</h3>
                  <p className="text-muted-foreground">
                    Ready to start? Enter a session code to join your first class.
                  </p>
                  <Button className="mt-6" onClick={() => navigate("/join")}>
                    Join Now
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
        <Footer className="py-4 border-t border-border/40 bg-background/60 backdrop-blur-sm" />
      </main>
    </div>
  );
};

export default StudentDashboard;
