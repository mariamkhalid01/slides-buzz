import { useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { 
  Plus, 
  ChevronLeft, 
  Calendar, 
  Search,
  MoreVertical,
  BarChart3,
  Presentation
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import DashboardLayout from "@/components/DashboardLayout";
import { useSubjectSessions } from "@/hooks/useInstructorData";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const InstructorSubjectDetails = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const title = searchParams.get("title") || "Subject Details";
  const navigate = useNavigate();
  
  const [search, setSearch] = useState("");
  const { data: sessions = [], isLoading } = useSubjectSessions(title);

  const filteredSessions = sessions.filter((s: any) => 
    s.join_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <header className="px-8 py-6 bg-background/50 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-4 mb-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate("/instructor/dashboard")}
            className="rounded-full hover:bg-muted"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-foreground font-medium">{title}</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="text-muted-foreground mt-1">{sessions.length} total sessions in this subject</p>
          </div>
          
          <Button 
            onClick={() => navigate(`/instructor/upload?folder=${encodeURIComponent(title)}`)}
            className="h-11 px-6 rounded-xl gap-2 shadow-lg shadow-primary/20"
          >
            <Plus className="w-5 h-5" />
            Create Session
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 max-w-4xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by session code..." 
              className="pl-9 rounded-xl border-border/40 bg-background/50 focus:bg-background transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="max-w-4xl space-y-3">
          {isLoading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
            ))
          ) : filteredSessions.length > 0 ? (
            filteredSessions.map((session: any) => (
              <Card 
                key={session.id} 
                className="group border-border/40 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 rounded-2xl overflow-hidden"
              >
                <CardContent className="p-0">
                  <div className="flex items-center justify-between p-4 px-6">
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Session Code</span>
                        <span className="text-xl font-mono font-bold text-primary tracking-widest">{session.join_code}</span>
                      </div>
                      
                      <div className="h-10 w-px bg-border/40 mx-2" />
                      
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-muted-foreground mb-1">Date</span>
                        <div className="flex items-center gap-1.5 text-foreground font-medium">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {new Date(session.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Button 
                        variant="outline" 
                        className="rounded-xl gap-2 hover:bg-muted"
                        onClick={() => navigate(`/instructor/session-insights/${session.id}?code=${session.join_code}`)}
                      >
                        <BarChart3 className="w-4 h-4 text-primary" />
                        View Results
                      </Button>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl">
                          <DropdownMenuItem className="cursor-pointer rounded-lg">Rename Session</DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer rounded-lg text-destructive">Delete Data</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed border-border/60">
              <Presentation className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No sessions found</h3>
              <p className="text-muted-foreground mt-1">Start a new session to see results here.</p>
              <Button 
                variant="outline" 
                className="mt-6 rounded-xl"
                onClick={() => navigate(`/instructor/upload?folder=${encodeURIComponent(title)}`)}
              >
                <Plus className="w-4 h-4 mr-2" /> Create Session
              </Button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default InstructorSubjectDetails;
