import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Team {
  id: string;
  name: string;
  description: string;
  max_members: number;
  current_members: number;
  team_type: string;
  skills_focus: string[];
  created_by: string;
  created_at: string;
}

export interface TeamJoinRequest {
  id: string;
  team_id: string;
  user_id: string;
  status: string;
  message: string;
  requested_at: string;
  responded_at: string | null;
  teams: Team;
  profiles: {
    display_name: string;
    avatar_url: string;
  };
}

export const useTeamsData = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [userTeams, setUserTeams] = useState<Team[]>([]);
  const [joinRequests, setJoinRequests] = useState<TeamJoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchTeamsData();
  }, []);

  const fetchTeamsData = async () => {
    try {
      // Fetch all teams
      const { data: allTeams, error: teamsError } = await supabase
        .from('teams')
        .select('*')
        .order('created_at', { ascending: false });

      if (teamsError) throw teamsError;

      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        // Fetch user's teams
        const { data: memberData, error: memberError } = await supabase
          .from('team_members')
          .select(`
            teams (*)
          `)
          .eq('user_id', user.id);

        if (memberError) throw memberError;

        // Fetch join requests for teams the user owns
        const userOwnedTeams = allTeams?.filter(team => team.created_by === user.id) || [];
        
        let requests = [] as any[];
        if (userOwnedTeams.length > 0) {
          const { data: requestsData, error: requestsError } = await supabase
            .from('team_join_requests')
            .select(`*`)
            .eq('status', 'pending')
            .in('team_id', userOwnedTeams.map(team => team.id));

          if (requestsError) throw requestsError;

          // Fetch related teams separately
          const teamIds = Array.from(new Set((requestsData || []).map(r => r.team_id)));
          let teamsMap: Record<string, Team> = {};
          if (teamIds.length > 0) {
            const { data: reqTeams, error: reqTeamsErr } = await supabase
              .from('teams')
              .select('*')
              .in('id', teamIds);
            if (reqTeamsErr) throw reqTeamsErr;
            (reqTeams || []).forEach(t => { teamsMap[t.id] = t as Team; });
          }
          // Fetch requester profiles separately (no FK in DB)
          const requesterIds = Array.from(new Set((requestsData || []).map(r => r.user_id)));
          let profilesMap: Record<string, { display_name: string; avatar_url: string | null }> = {};
          if (requesterIds.length > 0) {
            const { data: profs, error: profsErr } = await supabase
              .from('profiles')
              .select('user_id, display_name, avatar_url')
              .in('user_id', requesterIds);
            if (profsErr) throw profsErr;
            (profs || []).forEach(p => {
              profilesMap[p.user_id] = { display_name: p.display_name || 'Anonymous User', avatar_url: p.avatar_url };
            });
          }

          requests = (requestsData || []).map(r => ({
            ...r,
            teams: teamsMap[r.team_id],
            profiles: profilesMap[r.user_id] || { display_name: 'Anonymous User', avatar_url: null },
          }));
        }

        setUserTeams(memberData?.map(m => m.teams).filter(Boolean) || []);
        setJoinRequests(requests || []);
      }

      setTeams(allTeams || []);
    } catch (error) {
      console.error('Error fetching teams data:', error);
      toast({
        title: "Error",
        description: "Failed to load teams data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const joinTeam = async (teamId: string, message: string = '') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Check if user already has a pending request for this team
      const { data: existingRequest } = await supabase
        .from('team_join_requests')
        .select('id, status')
        .eq('team_id', teamId)
        .eq('user_id', user.id)
        .single();

      if (existingRequest) {
        if (existingRequest.status === 'pending') {
          toast({
            title: "Already Requested",
            description: "You already have a pending join request for this team.",
            variant: "destructive",
          });
          return;
        } else if (existingRequest.status === 'accepted') {
          toast({
            title: "Already Member",
            description: "You are already a member of this team.",
            variant: "destructive",
          });
          return;
        }
      }

      const { error } = await supabase
        .from('team_join_requests')
        .insert({
          team_id: teamId,
          user_id: user.id,
          message,
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Join request sent!",
      });
    } catch (error) {
      console.error('Error joining team:', error);
      toast({
        title: "Error",
        description: "Failed to send join request",
        variant: "destructive",
      });
    }
  };

  const handleJoinRequest = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      const { data: request, error: reqErr } = await supabase
        .from('team_join_requests')
        .select('*')
        .eq('id', requestId)
        .maybeSingle();

      if (reqErr) throw reqErr;
      if (!request) throw new Error('Request not found');

      // Fetch team row for current_members
      const { data: teamRow, error: teamErr } = await supabase
        .from('teams')
        .select('*')
        .eq('id', request.team_id)
        .single();
      if (teamErr) throw teamErr;

      // Update request status
      const { error: updateError } = await supabase
        .from('team_join_requests')
        .update({
          status: action === 'accept' ? 'accepted' : 'rejected',
          responded_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (updateError) throw updateError;

      // If accepted, add user to team and update count
      if (action === 'accept') {
        const { error: memberError } = await supabase
          .from('team_members')
          .insert({
            team_id: request.team_id,
            user_id: request.user_id,
            role: 'member',
          });
        if (memberError) throw memberError;

        const { error: countError } = await supabase
          .from('teams')
          .update({ current_members: (teamRow?.current_members || 0) + 1 })
          .eq('id', request.team_id);
        if (countError) throw countError;
      }

      // Remove request from state
      setJoinRequests(prev => prev.filter(req => req.id !== requestId));

      toast({
        title: 'Success',
        description: `Request ${action}ed successfully`,
      });
    } catch (error) {
      console.error('Error handling join request:', error);
      toast({
        title: 'Error',
        description: 'Failed to handle request',
        variant: 'destructive',
      });
    }
  };

  return {
    teams,
    userTeams,
    joinRequests,
    loading,
    joinTeam,
    handleJoinRequest,
    refetch: fetchTeamsData,
  };
};