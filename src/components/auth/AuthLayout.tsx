import React from "react";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Footer from "@/components/Footer";

interface AuthLayoutProps {
  children: React.ReactNode;
  tagline?: string;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ 
  children, 
  tagline = "Interactive learning made simple." 
}) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Side: Branding and Visuals */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-primary/5 border-r border-border/40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent opacity-60" />
        
        {/* Decorative elements */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse delay-700" />

        <div className="relative z-10 flex flex-col justify-between p-16 w-full">
          <div 
            className="flex items-center gap-3 cursor-pointer group w-fit"
            onClick={() => navigate("/")}
          >
            <div className="p-3 rounded-2xl bg-primary shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
              <Zap className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold font-display tracking-tight">
              Slide<span className="text-primary">Buzz</span>
            </h1>
          </div>

          <div className="max-w-md">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-5xl font-bold leading-tight tracking-tight mb-6"
            >
              The classroom <br /> of the <span className="text-primary">future</span> starts here.
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-xl text-muted-foreground font-medium"
            >
              {tagline}
            </motion.p>
          </div>

          <div className="flex items-center gap-4">
             <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-background bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
             </div>
             <p className="text-sm text-muted-foreground font-medium">
               Joined by <span className="text-foreground font-bold">2,000+</span> instructors
             </p>
          </div>
        </div>
      </div>

      {/* Right Side: Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 md:p-16 relative">
        <div className="w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            {children}
          </motion.div>
        </div>
        
        {/* Subtle background for mobile */}
        <div className="absolute inset-0 lg:hidden -z-10 overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
           <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl" />
        </div>
        
        <Footer className="absolute bottom-6 left-1/2 -translate-x-1/2 lg:left-auto lg:right-12 lg:translate-x-0" />
      </div>
    </div>
  );
};

export default AuthLayout;
