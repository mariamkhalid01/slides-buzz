import { useState, useEffect } from "react";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Zap, 
  ArrowRight, 
  ChevronLeft, 
  QrCode, 
  User, 
  Hash, 
  CheckCircle2,
  Sparkles,
  ZapIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";

const StudentJoin = () => {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState(localStorage.getItem("last_join_code") || "");
  const [name, setName] = useState(localStorage.getItem("student_name") || "");
  const [studentId, setStudentId] = useState(localStorage.getItem("student_ext_id") || "");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (code) {
      setJoinCode(code.toUpperCase());
    }

    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data: profile } = await (supabase as any)
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();
        if (profile?.full_name && !name) {
          setName(profile.full_name);
        }
      }
    };
    loadUser();

    // Check if player is already in an active session
    const checkActiveSession = async () => {
      const savedStudentId = localStorage.getItem("student_id");
      if (savedStudentId) {
        try {
          const { data: student } = await supabase
            .from("students")
            .select("session_id, sessions(status)")
            .eq("id", savedStudentId)
            .single();

          if (student && (student.sessions as any)?.status !== "ended") {
            navigate(`/student/session/${student.session_id}`);
          }
        } catch (e) {
          console.error("Error checking active session", e);
        }
      }
    };
    checkActiveSession();
  }, [navigate]);

  const handleJoin = async () => {
    if (!joinCode.trim() || !name.trim() || !studentId.trim()) {
      toast.error("Please fill in all fields to join");
      return;
    }

    setLoading(true);
    try {
      const { data: session, error: sessionError } = await supabase
        .from("sessions")
        .select("id, status")
        .eq("join_code", joinCode.toUpperCase().trim())
        .single();

      if (sessionError || !session) {
        toast.error("Oops! Session not found. Verify your code.");
        return;
      }

      if (session.status === "ended") {
        toast.error("This session has already finished.");
        return;
      }

      const { data: existingStudent } = await supabase
        .from("students")
        .select("id")
        .eq("session_id", session.id)
        .eq("student_ext_id", studentId.trim())
        .single();

      let finalStudentId;

      if (existingStudent) {
        finalStudentId = existingStudent.id;
      } else {
        const { data: student, error: studentError } = await supabase
          .from("students")
          .insert({
            session_id: session.id,
            name: name.trim(),
            student_ext_id: studentId.trim(),
            user_id: user?.id,
          })
          .select("id")
          .single();

        if (studentError) {
          toast.error("Unable to join. Please try again.");
          return;
        }
        finalStudentId = student.id;
      }

      localStorage.setItem("student_id", finalStudentId);
      localStorage.setItem("student_name", name.trim());
      localStorage.setItem("student_ext_id", studentId.trim());
      localStorage.setItem("last_join_code", joinCode.toUpperCase().trim());

      toast.success("Joining session...");
      navigate(`/student/session/${session.id}`);
    } catch {
      toast.error("Failed to join. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Left side: Action Area */}
      <div className="flex-1 flex flex-col justify-center p-6 sm:p-12 lg:p-24 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        
        <div className="max-w-md w-full mx-auto space-y-10 relative z-10">
          <div className="flex items-center gap-3 cursor-pointer group w-fit" onClick={() => navigate("/")}>
            <div className="p-3 rounded-2xl bg-primary/10 group-hover:bg-primary/20 transition-all">
              <Zap className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold tracking-tighter">Slide<span className="text-primary">Buzz</span></h1>
          </div>

          <div className="space-y-4">
            <h2 className="text-4xl font-black tracking-tight text-foreground">Ready to <span className="text-primary italic">Buzz</span> in?</h2>
            <p className="text-muted-foreground text-lg">Enter your session details below to join the live interaction.</p>
          </div>

          <Card className="border-border/60 shadow-2xl shadow-primary/5 rounded-[2.5rem] overflow-hidden bg-card/50 backdrop-blur-sm">
            <CardContent className="p-8 sm:p-10 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-sm font-bold tracking-wide flex items-center gap-2">
                    <Hash className="w-4 h-4 text-primary" /> Session code
                  </Label>
                  <Button variant="ghost" size="sm" className="h-7 text-[10px] font-black uppercase tracking-widest gap-1.5 rounded-full bg-muted/50">
                    <QrCode className="w-3 h-3" /> Scan QR
                  </Button>
                </div>
                <Input
                  placeholder="CODE"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                  maxLength={16}
                  className="h-16 text-center text-3xl font-mono font-black tracking-[0.3em] uppercase border-2 border-border/60 bg-muted/20 focus:bg-background focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all rounded-2xl"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-bold tracking-wide flex items-center gap-2 ml-1">
                    <User className="w-4 h-4 text-primary" /> Name
                  </Label>
                  <Input
                    placeholder="Evan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-14 rounded-2xl border-border/60 bg-muted/20 focus:bg-background focus:border-primary transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-bold tracking-wide flex items-center gap-2 ml-1">
                    <Hash className="w-4 h-4 text-primary" /> ID
                  </Label>
                  <Input
                    placeholder="S12345"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="h-14 rounded-2xl border-border/60 bg-muted/20 focus:bg-background focus:border-primary transition-all"
                  />
                </div>
              </div>

              <Button
                onClick={handleJoin}
                disabled={loading}
                className="w-full h-16 text-xl font-black rounded-[1.5rem] shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] gap-3 text-white ring-offset-background"
              >
                {loading ? "Waking up the server..." : "Join Now"}
                <ArrowRight className="w-6 h-6" />
              </Button>
            </CardContent>
          </Card>

          <Button 
            variant="ghost" 
            onClick={() => navigate("/")}
            className="rounded-full text-muted-foreground hover:text-foreground font-semibold"
          >
            <ChevronLeft className="w-4 h-4 mr-2" /> Nevermind, take me back
          </Button>
        </div>
      </div>

      {/* Right side: Info Panel */}
      <div className="hidden lg:flex flex-1 bg-primary/5 border-l border-border/40 relative items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent opacity-60" />
        
        <div className="relative z-10 max-w-sm w-full space-y-12">
          <div className="space-y-4">
             <div className="w-16 h-16 bg-primary rounded-3xl flex items-center justify-center shadow-2xl shadow-primary/40 rotate-12">
                <Sparkles className="w-8 h-8 text-white" />
             </div>
             <h3 className="text-4xl font-black tracking-tight leading-none px-2">How it works</h3>
          </div>

          <div className="space-y-8">
            {[
              { icon: Hash, title: "Enter the code", desc: "Get the 6-digit code from your instructor's screen." },
              { icon: User, title: "Set your profile", desc: "Enter your nickname and student ID to track progress." },
              { icon: ZapIcon, title: "Buzz in!", desc: "Join the live session and answer questions in real-time." }
            ].map((step, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-start gap-5 p-6 rounded-3xl hover:bg-white/50 transition-colors group"
              >
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                  <step.icon className="w-6 h-6 text-primary" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-xl">{step.title}</h4>
                  <p className="text-muted-foreground font-medium leading-tight">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="p-8 bg-primary/10 border-2 border-primary/20 rounded-[2.5rem] relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="flex items-center gap-3 mb-3">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              <span className="text-xs font-black uppercase tracking-widest text-primary">Pro Tip</span>
            </div>
            <p className="text-sm font-bold text-primary/80 leading-relaxed italic">
              "Stay focused! Points are awarded for both <span className="text-primary font-black">correctness</span> and <span className="text-primary font-black">speed</span>."
            </p>
          </div>
        </div>
      </div>

      <Footer className="absolute bottom-8 left-1/2 -translate-x-1/2 lg:left-24 lg:translate-x-0 z-20" />
    </div>
  );
};

export default StudentJoin;
