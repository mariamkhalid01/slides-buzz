import React from "react";
import { Folder, MoreVertical, Calendar, Presentation } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SubjectCardProps {
  id: string;
  name: string;
  sessionCount: number;
  lastSessionDate?: string;
  onViewSessions: () => void;
}

const SubjectCard: React.FC<SubjectCardProps> = ({
  name,
  sessionCount,
  lastSessionDate,
  onViewSessions,
}) => {
  return (
    <Card className="group relative overflow-hidden border-border/40 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 bg-card/50 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="p-3 rounded-2xl bg-primary/10 text-primary group-hover:scale-110 transition-transform duration-300">
            <Folder className="w-6 h-6 fill-current" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 rounded-xl">
              <DropdownMenuItem className="cursor-pointer rounded-lg">Rename</DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer rounded-lg text-destructive">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors duration-300">
              {name}
            </h3>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Presentation className="w-3.5 h-3.5" />
                <span>{sessionCount} sessions</span>
              </div>
              {lastSessionDate && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(lastSessionDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          <Button 
            className="w-full justify-between group/btn bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl h-11 px-4 shadow-lg shadow-primary/20"
            onClick={onViewSessions}
          >
            <span>View Sessions</span>
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center group-hover/btn:translate-x-1 transition-transform duration-300">
              <Presentation className="w-3.5 h-3.5" />
            </div>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SubjectCard;
