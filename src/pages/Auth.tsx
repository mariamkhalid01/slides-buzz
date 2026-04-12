import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Mail,
  Lock,
  User,
  GraduationCap,
  Presentation,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"instructor" | "student">("student");

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;

        // Sync profile role from user_metadata on every login
        if (signInData.user) {
          const metaRole = signInData.user.user_metadata?.role || "student";
          await (supabase as any).from("profiles").upsert(
            {
              id: signInData.user.id,
              full_name: signInData.user.user_metadata?.full_name || "",
              role: metaRole,
            },
            { onConflict: "id" }
          );
        }

        toast.success("Welcome back!");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              role: role,
            },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        toast.success("Account created! Check your email for verification.");
      }
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-72 h-72 rounded-full bg-primary/10 blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-5%] w-96 h-96 rounded-full bg-secondary/10 blur-3xl animate-pulse delay-700" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center relative z-10 w-full max-w-md"
      >
        <div
          className="flex items-center justify-center gap-3 mb-8 cursor-pointer"
          onClick={() => navigate("/")}
        >
          <div className="p-3 rounded-2xl bg-primary/10">
            <Zap className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold font-display text-foreground tracking-tight">
            Slide<span className="text-primary">Buzz</span>
          </h1>
        </div>

        <Card className="border-border/50 bg-background/50 backdrop-blur-xl shadow-2xl relative">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl font-bold">
              {isLogin ? "Welcome Back" : "Create Account"}
            </CardTitle>
            <CardDescription>
              {isLogin
                ? "Enter your credentials to access your dashboard"
                : "Join SlideBuzz to keep progress and create tailored sessions"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              <AnimatePresence mode="wait">
                {!isLogin && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4"
                  >
                    <div className="space-y-2 text-left">
                      <Label htmlFor="fullName">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="fullName"
                          placeholder="Your Name"
                          className="pl-10 h-11"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          required={!isLogin}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pb-2">
                      <div
                        onClick={() => setRole("student")}
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer ${role === "student" ? "border-primary bg-primary/5" : "border-border hover:border-border/80"}`}
                      >
                        <GraduationCap
                          className={`w-6 h-6 ${role === "student" ? "text-primary" : "text-muted-foreground"}`}
                        />
                        <span
                          className={`text-xs font-semibold ${role === "student" ? "text-primary" : "text-muted-foreground"}`}
                        >
                          Student
                        </span>
                      </div>
                      <div
                        onClick={() => setRole("instructor")}
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer ${role === "instructor" ? "border-primary bg-primary/5" : "border-border hover:border-border/80"}`}
                      >
                        <Presentation
                          className={`w-6 h-6 ${role === "instructor" ? "text-primary" : "text-muted-foreground"}`}
                        />
                        <span
                          className={`text-xs font-semibold ${role === "instructor" ? "text-primary" : "text-muted-foreground"}`}
                        >
                          Instructor
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-2 text-left">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@university.edu"
                    className="pl-10 h-11"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2 text-left">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="pl-10 pr-10 h-11"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 gap-2 text-lg mt-4 group"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {isLogin ? "Sign In" : "Sign Up"}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <div className="flex items-center justify-between w-full text-sm">
              <span className="text-muted-foreground">
                {isLogin ? "Don't have an account?" : "Already have an account?"}
              </span>
              <Button
                variant="link"
                className="p-0 h-auto font-semibold text-primary"
                onClick={() => setIsLogin(!isLogin)}
              >
                {isLogin ? "Create Account" : "Sign In"}
              </Button>
            </div>

            <div className="relative w-full">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/50"></span>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Or continue as guest
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full h-11 border-border/50 hover:bg-muted/50 transition-colors"
              onClick={() => navigate("/")}
            >
              Continue without progress
            </Button>
          </CardFooter>
        </Card>

        <p className="mt-8 text-xs text-muted-foreground/50 font-mono tracking-widest uppercase">
          SlideBuzz Interactive Platform
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
