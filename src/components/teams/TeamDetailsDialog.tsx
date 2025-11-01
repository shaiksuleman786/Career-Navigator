import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Calendar, 
  User,
  Target,
  Settings
} from "lucide-react";
import { Team } from "@/hooks/useTeamsData";

interface TeamDetailsDialogProps {
  team: Team;
  isLeader: boolean;
  children: React.ReactNode;
}

export function TeamDetailsDialog({ team, isLeader, children }: TeamDetailsDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            {team.name}
          </DialogTitle>
          <DialogDescription>
            Team details and member information
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Team Info */}
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-foreground mb-2">Description</h3>
              <p className="text-muted-foreground">
                {team.description || "No description provided"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-foreground mb-1">Team Type</h4>
                <Badge variant="outline" className="capitalize">
                  {team.team_type.replace('_', ' ')}
                </Badge>
              </div>
              <div>
                <h4 className="font-medium text-foreground mb-1">Members</h4>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span>{team.current_members}/{team.max_members}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-foreground mb-1">Created</h4>
              <div className="flex items-center gap-1 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>{new Date(team.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            {team.skills_focus.length > 0 && (
              <div>
                <h4 className="font-medium text-foreground mb-2">Skills Focus</h4>
                <div className="flex flex-wrap gap-1">
                  {team.skills_focus.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Team Actions */}
          {isLeader && (
            <div className="border-t pt-4">
              <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Team Management
              </h4>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  Edit Team
                </Button>
                <Button variant="outline" size="sm">
                  Manage Members
                </Button>
                <Button variant="outline" size="sm">
                  Team Settings
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}