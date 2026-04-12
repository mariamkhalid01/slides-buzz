import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Zap, ArrowRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      // Find session by join code
      const { data: session, error: sessionError } = await supabase
        .from("sessions")
        .select("id, status")
        .eq("join_code", joinCode.toUpperCase().trim())
        .single();

      if (sessionError || !session) {
        toast.error("Session not found. Check your code.");
        return;
      }

      if (session.status === "ended") {
        toast.error("This session has already ended.");
        return;
      }

      // Check if student already exists in this session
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
        // Create student record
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
          toast.error("Failed to join session.");
          return;
        }
        finalStudentId = student.id;
      }

      // Store details in localStorage for persistence
      localStorage.setItem("student_id", finalStudentId);
      localStorage.setItem("student_name", name.trim());
      localStorage.setItem("student_ext_id", studentId.trim());
      localStorage.setItem("last_join_code", joinCode.toUpperCase().trim());

      navigate(`/student/session/${session.id}`);
    } catch {
      toast.error("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 relative flex flex-col items-center justify-center">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/")}
        className="absolute top-4 left-4 gap-2 rounded-xl text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="w-4 h-4" /> Back
      </Button>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="flex items-center justify-center gap-2 mb-8">
          <Zap className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold font-display text-foreground">
            Slide<span className="text-primary">Buzz</span>
          </h1>
        </div>

        <Card className="border-border/50 shadow-xl shadow-primary/5">
          <CardHeader>
            <CardTitle className="text-center text-xl">Join Session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground">Session Code</Label>
              <Input
                placeholder="e.g. AEBR_1"
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))
                }
                maxLength={16}
                className="text-center text-2xl font-mono tracking-[0.3em] h-14 uppercase border-2 focus:border-primary transition-all"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">Your Name</Label>
              <Input
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 border-muted"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">Student ID</Label>
              <Input
                placeholder="Enter your student ID"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="h-12 border-muted"
              />
            </div>
            <Button
              onClick={handleJoin}
              disabled={loading}
              className="w-full h-14 text-lg font-bold gap-2 mt-4 rounded-2xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
            >
              {loading ? "Joining..." : "Join Session"}
              <ArrowRight className="w-5 h-5" />
            </Button>
          </CardContent>
        </Card>
      </motion.div>
      <footer className="absolute bottom-6 text-muted-foreground/30 text-xs font-mono tracking-widest">
        &copy; {new Date().getFullYear()} MK.1
      </footer>
    </div>
  );
};

export default StudentJoin;
