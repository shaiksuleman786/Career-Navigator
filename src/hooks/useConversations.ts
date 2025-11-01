import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Conversation {
  id: string;
  title: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  role: string;
  content: string;
  created_at: string;
}

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

export const useConversations = () => {
  const [conversations, setConversations] = useState<ConversationWithMessages[]>([]);
  const [currentConversation, setCurrentConversation] = useState<ConversationWithMessages | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Fetch conversations
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.user.id)
        .order('updated_at', { ascending: false });

      if (conversationsError) throw conversationsError;

      // Fetch messages for each conversation
      const conversationsWithMessages: ConversationWithMessages[] = [];
      
      for (const conversation of conversationsData || []) {
        const { data: messagesData, error: messagesError } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: true });

        conversationsWithMessages.push({
          ...conversation,
          messages: messagesData || []
        });
      }

      setConversations(conversationsWithMessages);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast({
        title: "Error",
        description: "Failed to fetch conversations",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createConversation = async (title: string, firstMessage?: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data: conversation, error } = await supabase
        .from('conversations')
        .insert({
          title,
          user_id: user.user.id
        })
        .select()
        .single();

      if (error) throw error;

      let messages: Message[] = [];
      if (firstMessage) {
        const { data: messageData, error: messageError } = await supabase
          .from('messages')
          .insert({
            conversation_id: conversation.id,
            user_id: user.user.id,
            role: 'user',
            content: firstMessage
          })
          .select()
          .single();

        if (!messageError && messageData) {
          messages = [messageData];
        }
      }

      const newConversation: ConversationWithMessages = {
        ...conversation,
        messages
      };

      setConversations(prev => [newConversation, ...prev]);
      setCurrentConversation(newConversation);
      
      return newConversation;
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast({
        title: "Error",
        description: "Failed to create conversation",
        variant: "destructive",
      });
      return null;
    }
  };

  const addMessage = async (conversationId: string, role: string, content: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data: message, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          user_id: user.user.id,
          role,
          content
        })
        .select()
        .single();

      if (error) throw error;

      // Update conversations state
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? { ...conv, messages: [...conv.messages, message] }
          : conv
      ));

      // Update current conversation if it matches
      if (currentConversation?.id === conversationId) {
        setCurrentConversation(prev => prev ? {
          ...prev,
          messages: [...prev.messages, message]
        } : null);
      }

      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);

      return message;
    } catch (error) {
      console.error('Error adding message:', error);
      toast({
        title: "Error",
        description: "Failed to add message",
        variant: "destructive",
      });
      return null;
    }
  };

  const getProgressStats = () => {
    const totalConversations = conversations.length;
    const totalMessages = conversations.reduce((acc, conv) => acc + conv.messages.length, 0);
    const userMessages = conversations.reduce((acc, conv) => 
      acc + conv.messages.filter(msg => msg.role === 'user').length, 0
    );
    const assistantMessages = conversations.reduce((acc, conv) => 
      acc + conv.messages.filter(msg => msg.role === 'assistant').length, 0
    );

    return {
      totalConversations,
      totalMessages,
      userMessages,
      assistantMessages
    };
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  return {
    conversations,
    currentConversation,
    loading,
    createConversation,
    addMessage,
    setCurrentConversation,
    fetchConversations,
    getProgressStats
  };
};