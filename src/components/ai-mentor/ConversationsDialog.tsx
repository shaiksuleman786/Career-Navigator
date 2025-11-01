import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { MessageCircle, Clock } from "lucide-react";
import { ConversationWithMessages } from "@/hooks/useConversations";
import { formatDistanceToNow } from "date-fns";

interface ConversationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversations: ConversationWithMessages[];
  onSelectConversation: (conversation: ConversationWithMessages) => void;
  loading: boolean;
}

export const ConversationsDialog = ({ 
  open, 
  onOpenChange, 
  conversations, 
  onSelectConversation, 
  loading 
}: ConversationsDialogProps) => {
  const getPreview = (conversation: ConversationWithMessages) => {
    const lastUserMessage = conversation.messages
      .filter(msg => msg.role === 'user')
      .slice(-1)[0];
    
    return lastUserMessage?.content.slice(0, 100) + 
      (lastUserMessage?.content.length > 100 ? '...' : '') || 
      'No messages yet';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            All Conversations
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No conversations yet</p>
              <p className="text-sm">Start chatting with the AI mentor to see your conversations here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className="p-4 bg-secondary/50 rounded-lg cursor-pointer hover:bg-secondary/80 transition-all duration-200 hover:shadow-md border"
                  onClick={() => {
                    onSelectConversation(conversation);
                    onOpenChange(false);
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-foreground truncate mb-1">
                        {conversation.title}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {getPreview(conversation)}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(conversation.updated_at), { addSuffix: true })}
                        </span>
                        <span>
                          {conversation.messages.length} messages
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-shrink-0"
                    >
                      Open
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};