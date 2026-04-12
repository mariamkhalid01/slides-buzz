import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import InstructorDashboard from "./pages/InstructorDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import InstructorUpload from "./pages/InstructorUpload";
import InstructorSession from "./pages/InstructorSession";
import StudentJoin from "./pages/StudentJoin";
import StudentSession from "./pages/StudentSession";
import SignIn from "./pages/Auth/SignIn";
import SignUp from "./pages/Auth/SignUp";
import InstructorSubjectDetails from "@/pages/InstructorSubjectDetails";
import InstructorSessionInsights from "@/pages/InstructorSessionInsights";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const isConfigured = 
  import.meta.env.VITE_SUPABASE_URL && 
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY);

const App = () => {
  if (!isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Configuration Missing</h1>
          <p className="text-gray-600 mb-6">
            Supabase environment variables are missing or misnamed. Please add the following to your deployment environment:
          </p>
          <div className="text-left bg-gray-100 p-4 rounded mb-6 font-mono text-sm space-y-4">
            <div>
              <div className="font-bold text-gray-700 mb-1">URL:</div>
              <div className="text-blue-600">VITE_SUPABASE_URL</div>
            </div>
            <div>
              <div className="font-bold text-gray-700 mb-1">API Key (Anon Key):</div>
              <div className="text-blue-600">VITE_SUPABASE_PUBLISHABLE_KEY</div>
              <div className="text-xs text-gray-500 mt-1 italic">or VITE_SUPABASE_ANON_KEY</div>
            </div>
          </div>
          <p className="text-sm text-gray-500">
            Check your Vercel project settings. Ensure you use the <b>VITE_</b> prefix.
          </p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/instructor/dashboard" element={<InstructorDashboard />} />
            <Route path="/instructor/subjects" element={<InstructorDashboard />} />
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/instructor/upload" element={<InstructorUpload />} />
            <Route path="/instructor/session/:id" element={<InstructorSession />} />
            <Route path="/join" element={<StudentJoin />} />
            <Route path="/student/session/:id" element={<StudentSession />} />
            <Route path="/instructor/subject/:id" element={<InstructorSubjectDetails />} />
            <Route path="/instructor/session-insights/:id" element={<InstructorSessionInsights />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
