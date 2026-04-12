import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { 
  Mail, 
  Lock, 
  Loader2, 
  ArrowRight, 
  User, 
  CheckCircle2,
  GraduationCap,
  Presentation
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";
import AuthLayout from "@/components/auth/AuthLayout";

const SignUp = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"instructor" | "student">("instructor");

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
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
      navigate("/auth");
    } catch (error: any) {
      toast.error(error.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = email.includes("@") && password.length >= 6 && fullName.trim().length > 1;

  return (
    <AuthLayout tagline="Join over 2,000 instructors using SlidesBuzz to transform their classrooms.">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
          <p className="text-muted-foreground mt-2">Get started with SlidesBuzz in seconds</p>
        </div>

        <form onSubmit={handleSignUp} className="space-y-5">
           <div className="space-y-2">
            <Label htmlFor="fullName" className="text-sm font-semibold tracking-wide ml-1">Full Name</Label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input
                id="fullName"
                placeholder="Evan You"
                className="pl-12 h-13 rounded-2xl border-border/60 bg-muted/20 focus:bg-background transition-all"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold tracking-wide ml-1">I am a...</Label>
            <div className="grid grid-cols-2 gap-4">
               <button
                 type="button"
                 onClick={() => setRole("instructor")}
                 className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                   role === "instructor" 
                     ? "border-primary bg-primary/5 ring-4 ring-primary/10" 
                     : "border-border/60 bg-muted/10 hover:border-border hover:bg-muted/20"
                 }`}
               >
                 <div className={`p-2 rounded-xl ${role === "instructor" ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>
                    <Presentation className="w-5 h-5" />
                 </div>
                 <div className="text-left">
                   <p className={`text-sm font-bold ${role === "instructor" ? "text-primary" : "text-foreground"}`}>Instructor</p>
                   <p className="text-[10px] text-muted-foreground font-medium">Create & host</p>
                 </div>
                 {role === "instructor" && <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />}
               </button>

               <button
                 type="button"
                 onClick={() => setRole("student")}
                 className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                   role === "student" 
                     ? "border-primary bg-primary/5 ring-4 ring-primary/10" 
                     : "border-border/60 bg-muted/10 hover:border-border hover:bg-muted/20"
                 }`}
               >
                 <div className={`p-2 rounded-xl ${role === "student" ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>
                    <GraduationCap className="w-5 h-5" />
                 </div>
                 <div className="text-left">
                   <p className={`text-sm font-bold ${role === "student" ? "text-primary" : "text-foreground"}`}>Student</p>
                   <p className="text-[10px] text-muted-foreground font-medium">Join & interact</p>
                 </div>
                 {role === "student" && <CheckCircle2 className="w-4 h-4 text-primary ml-auto" />}
               </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-semibold tracking-wide ml-1">Email Address</Label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                className="pl-12 h-13 rounded-2xl border-border/60 bg-muted/20 focus:bg-background transition-all"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-semibold tracking-wide ml-1">Password</Label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input
                id="password"
                type="password"
                placeholder="Min 6 characters"
                className="pl-12 h-13 rounded-2xl border-border/60 bg-muted/20 focus:bg-background transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-13 rounded-2xl text-lg font-bold gap-2 shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] mt-2 text-white"
            disabled={loading || !isFormValid}
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                Create Account
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </Button>
        </form>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link 
              to="/auth" 
              className="text-primary font-bold hover:underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};

export default SignUp;
