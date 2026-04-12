import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, 
  Search, 
  FolderRoot, 
  Presentation,
  RefreshCw,
  FolderPlus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/services/supabase";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import SubjectCard from "@/components/SubjectCard";
import { useInstructorSubjects, useInstructorSessions } from "@/hooks/useInstructorData";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

const InstructorDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newSubjectTitle, setNewSubjectTitle] = useState("");
  const [newSubjectCode, setNewSubjectCode] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) navigate("/auth");
      else setUser(user);
    });
  }, [navigate]);

  const { data: folders = [], isLoading: loadingFolders, refetch: refetchFolders } = useInstructorSubjects(user?.id);
  const { data: sessions = [], isLoading: loadingSessions } = useInstructorSessions(user?.id);

  const isLoading = loadingFolders || loadingSessions;

  const createSubject = async () => {
    if (!newSubjectTitle.trim() || !newSubjectCode.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setCreating(true);
    try {
      const { error } = await (supabase as any)
        .from("instructor_subjects")
        .insert({
          instructor_id: user.id,
          title: newSubjectTitle.trim(),
          code: newSubjectCode.trim().toUpperCase(),
          last_used: new Date().toISOString(),
        });

      if (error) throw error;

      await refetchFolders();
      setIsCreateDialogOpen(false);
      setNewSubjectTitle("");
      setNewSubjectCode("");
      toast.success("Subject created successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to create subject");
    } finally {
      setCreating(false);
    }
  };

  const generateRandomCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    setNewSubjectCode(code);
  };

  const filteredFolders = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return folders;
    return folders.filter(f => f.title.toLowerCase().includes(term));
  }, [folders, search]);

  return (
    <DashboardLayout>
      <header className="px-8 py-6 bg-background/50 backdrop-blur-md border-b border-border/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">Instructor Dashboard</h1>
            <p className="text-muted-foreground">Manage your subjects and teaching sessions</p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="h-11 px-6 rounded-xl gap-2 shadow-lg shadow-primary/20">
                <Plus className="w-5 h-5" />
                Create Subject
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-2xl">
              <DialogHeader>
                <DialogTitle>Create New Subject</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Subject Name</label>
                  <Input 
                    placeholder="e.g. Digital Marketing" 
                    value={newSubjectTitle}
                    onChange={(e) => setNewSubjectTitle(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Base Code (4 chars)</label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="DMKT" 
                      value={newSubjectCode}
                      onChange={(e) => setNewSubjectCode(e.target.value.toUpperCase())}
                      maxLength={4}
                      className="rounded-xl font-mono"
                    />
                    <Button variant="outline" size="icon" onClick={generateRandomCode} className="rounded-xl shrink-0">
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)} className="rounded-xl">Cancel</Button>
                <Button onClick={createSubject} disabled={creating} className="rounded-xl">
                  {creating ? "Creating..." : "Create Subject"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="rounded-3xl border-border/40 bg-card/50 backdrop-blur-sm shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-4 rounded-2xl bg-blue-500/10 text-blue-500">
                <FolderRoot className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Subjects</p>
                <h3 className="text-3xl font-bold">{folders.length}</h3>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-border/40 bg-card/50 backdrop-blur-sm shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-4 rounded-2xl bg-amber-500/10 text-amber-500">
                <Presentation className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Sessions</p>
                <h3 className="text-3xl font-bold">{sessions.length}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Your Subjects</h2>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search subjects..." 
                className="pl-9 rounded-xl border-border/40 bg-background/50 focus:bg-background transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-64 rounded-3xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filteredFolders.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredFolders.map((folder: any) => {
                const folderSessions = sessions.filter((s: any) => s.subject === folder.title);
                return (
                  <SubjectCard
                    key={folder.id}
                    id={folder.id}
                    name={folder.title}
                    sessionCount={folderSessions.length}
                    lastSessionDate={folder.last_used}
                    onViewSessions={() => navigate(`/instructor/subject/${folder.id}?title=${encodeURIComponent(folder.title)}`)}
                  />
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-card/30 rounded-3xl border-2 border-dashed border-border/60">
              <div className="p-4 rounded-full bg-muted mb-4">
                <FolderPlus className="w-12 h-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">No subjects found</h3>
              <p className="text-muted-foreground max-w-xs mx-auto mt-2">
                Create your first subject folder to start organizing your teaching sessions.
              </p>
              <Button 
                variant="outline" 
                className="mt-6 rounded-xl hover:bg-primary/5"
                onClick={() => setIsCreateDialogOpen(true)}
              >
                Create Subject
              </Button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default InstructorDashboard;
