import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Users,
  Presentation,
  Zap,
  BookOpen,
  Clock,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import Footer from "@/components/Footer";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";

const getInstructorToken = (): string => {
  const KEY = "instructor_token";
  let token = localStorage.getItem(KEY);
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(KEY, token);
  }
  return token;
};

const Index = () => {
  const navigate = useNavigate();
  const [savedSubjects, setSavedSubjects] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const token = getInstructorToken();
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        // Fetch role from profile
        const { data: profile, error: profileError } = await (supabase as any)
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) console.error("Index Profile Error:", profileError);

        if (profile) {
          console.log("Setting role in Index:", profile.role);
          setRole(profile.role);
        } else {
          // No profile yet — try to create one from the role stored in user metadata
          const metaRole = user.user_metadata?.role || "student";
          console.warn("No profile found, auto-creating with role:", metaRole);

          const { error: upsertError } = await (supabase as any)
            .from("profiles")
            .upsert(
              { id: user.id, full_name: user.user_metadata?.full_name || "", role: metaRole },
              { onConflict: "id" }
            );

          if (upsertError) {
            console.error("Profile upsert error:", upsertError);
          }

          setRole(metaRole);
        }
      }

      const query = (supabase as any)
        .from("instructor_subjects")
        .select("id, title, code, last_used")
        .order("last_used", { ascending: false })
        .limit(6);

      if (user) {
        query.eq("instructor_id", user.id);
      } else {
        query.eq("instructor_token", token);
      }

      const { data } = await (query as any);
      if (data) setSavedSubjects(data);
    };
    load();
  }, []);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  const navigateToDashboard = () => {
    if (!user) return navigate("/auth");
    if (role === "instructor") navigate("/instructor/dashboard");
    else navigate("/student/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background p-6 overflow-hidden relative">
      {/* Decorative blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-72 h-72 rounded-full bg-primary/10 blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-5%] w-96 h-96 rounded-full bg-secondary/10 blur-3xl animate-pulse delay-700" />
      <div className="absolute top-[30%] right-[10%] w-48 h-48 rounded-full bg-accent/10 blur-3xl animate-pulse delay-1000" />

      {/* Top Navbar */}
      <div className="absolute top-6 right-6 z-20">
        {user ? (
          <Button
            variant="ghost"
            className="gap-2 rounded-full bg-background/50 backdrop-blur-md border border-border/50"
            onClick={async () => {
              await supabase.auth.signOut();
              setUser(null);
              setRole(null);
              toast.success("Signed out");
            }}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        ) : (
          <Button
            variant="ghost"
            className="gap-2 rounded-full bg-background/50 backdrop-blur-md border border-border/50"
            onClick={() => navigate("/auth")}
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Button>
        )}
      </div>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl w-full"
        >
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-3 rounded-2xl bg-primary/10">
              <Zap className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold font-display text-foreground tracking-tight">
              Slide<span className="text-primary">Buzz</span>
            </h1>
          </div>

          <p className="text-lg md:text-xl text-muted-foreground mb-12 max-w-lg mx-auto">
            Interactive slides, live questions, real-time leaderboards. Make every class
            unforgettable.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto">
            {!user && (
              <>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={() => navigate("/auth")}
                    size="lg"
                    className="w-full h-20 text-lg gap-3 rounded-2xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25"
                  >
                    <Presentation className="w-6 h-6" />
                    I'm an Instructor
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={() => navigate("/join")}
                    size="lg"
                    variant="secondary"
                    className="w-full h-20 text-lg gap-3 rounded-2xl shadow-lg shadow-secondary/25"
                  >
                    <Users className="w-6 h-6" />
                    I'm a Student
                  </Button>
                </motion.div>
              </>
            )}

            {user && role === "instructor" && (
              <>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={() => navigate("/instructor/dashboard")}
                    size="lg"
                    className="w-full h-20 text-lg gap-3 rounded-2xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25"
                  >
                    <LayoutDashboard className="w-6 h-6" />
                    Dashboard
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={() => navigate("/instructor/upload")}
                    size="lg"
                    variant="secondary"
                    className="w-full h-20 text-lg gap-3 rounded-2xl shadow-lg shadow-secondary/25"
                  >
                    <Plus className="w-6 h-6" />
                    Create Session
                  </Button>
                </motion.div>
              </>
            )}

            {user && role === "student" && (
              <>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={() => navigate("/student/dashboard")}
                    size="lg"
                    className="w-full h-20 text-lg gap-3 rounded-2xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25"
                  >
                    <LayoutDashboard className="w-6 h-6" />
                    Dashboard
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={() => navigate("/join")}
                    size="lg"
                    variant="secondary"
                    className="w-full h-20 text-lg gap-3 rounded-2xl shadow-lg shadow-secondary/25"
                  >
                    <Users className="w-6 h-6" />
                    Join Session
                  </Button>
                </motion.div>
              </>
            )}
          </div>

          {savedSubjects.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mt-10 w-full"
            >
              <div className="flex items-center gap-2 mb-3 px-1 border-b border-border/50 pb-2">
                <BookOpen className="w-4 h-4 text-muted-foreground" />
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-widest text-left">
                  Your Recent Sessions
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {savedSubjects.slice(0, 6).map((s) => (
                  <motion.button
                    key={s.code}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(user ? "/instructor/dashboard" : "/instructor/upload")}
                    className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl text-left hover:border-primary/40 hover:bg-primary/5 transition-all group shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-black font-mono text-primary">
                        {s.code.slice(0, 3)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                        {s.title}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(s.last_used)}</span>
                        <span>·</span>
                        <span className="font-mono font-bold tracking-tighter">{s.code}</span>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-16 flex items-center gap-6 text-muted-foreground text-sm"
        >
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4" />
            <span>Live sync</span>
          </div>
          <span>•</span>
          <span>Gamified scoring</span>
          <span>•</span>
          <span>Tailored Sessions</span>
        </motion.div>
      </main>

      <Footer className="relative z-10 mt-8 border-t border-border/40 bg-card/30 backdrop-blur-sm" />
    </div>
  );
};

export default Index;
