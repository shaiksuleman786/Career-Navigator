import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Bot, Send, MessageCircle, Lightbulb, Target, TrendingUp, Sparkles } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useConversations, ConversationWithMessages } from "@/hooks/useConversations";
import { ConversationsDialog } from "@/components/ai-mentor/ConversationsDialog";
import { formatDistanceToNow } from "date-fns";

export default function AIMentor() {
  const { profile } = useProfile();
  const { toast } = useToast();
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showAllConversations, setShowAllConversations] = useState(false);
  
  const {
    conversations,
    currentConversation,
    loading: conversationsLoading,
    createConversation,
    addMessage,
    setCurrentConversation,
    getProgressStats
  } = useConversations();

  const progressStats = getProgressStats();

  const sendMessage = async (message: string) => {
    if (!message.trim()) return;
    
    setIsLoading(true);
    setInputMessage('');

    try {
      let conversationId = currentConversation?.id;
      
      // Create new conversation if none exists
      if (!conversationId) {
        const title = message.length > 50 ? message.slice(0, 47) + '...' : message;
        const newConversation = await createConversation(title);
        conversationId = newConversation?.id;
      }

      if (!conversationId) {
        throw new Error('Failed to create conversation');
      }

      // Add user message
      await addMessage(conversationId, 'user', message);

      // Get AI response - using mock response for now since Gemini API key is not working
      // TODO: Replace with actual AI API call once API key is properly configured

      // Create personalized response based on user profile and message
      let aiResponse = '';

      if (profile) {
        const name = profile.display_name || 'there';
        const experience = profile.experience_level || 'beginner';
        const skills = profile.skills?.join(', ') || 'various skills';

        if (message.toLowerCase().includes('career') || message.toLowerCase().includes('job')) {
          aiResponse = `Hi ${name}! Based on your ${experience} level experience and skills in ${skills}, I'd recommend focusing on roles that leverage your current expertise while building towards more advanced positions. Consider updating your resume to highlight your key achievements and exploring networking opportunities in your field.`;
        } else if (message.toLowerCase().includes('skill') || message.toLowerCase().includes('learn')) {
          aiResponse = `Great question! With your ${experience} background, you might want to focus on these key skills:\n\n• ${skills ? 'Advanced ' + skills.split(', ')[0] : 'Technical proficiency'}\n• Leadership and communication\n• Industry-specific tools\n\nStart with online courses on platforms like Coursera or Udemy to build these competencies.`;
        } else if (message.toLowerCase().includes('interview')) {
          aiResponse = `For technical interviews at your ${experience} level, focus on:\n\n• Behavioral questions about your past projects\n• Technical problem-solving\n• System design (if applicable)\n\nPractice coding problems on LeetCode and prepare stories from your experience that demonstrate your skills.`;
        } else {
          aiResponse = `Thanks for your question! As someone with ${experience} experience in ${skills || 'your field'}, you're in a great position to advance your career. Focus on building practical projects, networking with professionals, and continuously learning new technologies. What specific area would you like to explore further?`;
        }
      } else {
        // Generic response when no profile is available
        aiResponse = `I'd be happy to help with your career development question! Based on what you've asked, here are some practical suggestions:\n\n• Focus on building real-world projects to demonstrate your skills\n• Network with professionals in your target industry\n• Consider online courses to fill any knowledge gaps\n• Update your portfolio/resume regularly\n\nWhat specific aspect of career development interests you most?`;
      }

      // Add AI response
      await addMessage(conversationId, 'assistant', aiResponse);

    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to get AI response",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectConversation = (conversation: ConversationWithMessages) => {
    setCurrentConversation(conversation);
  };

  const startNewConversation = () => {
    setCurrentConversation(null);
  };
  const quickPrompts = [
    "What skills should I focus on for web development?",
    "How can I improve my programming portfolio?", 
    "What career paths are best for my interests?",
    "How do I prepare for technical interviews?"
  ];

  const recentConversations = conversations.slice(0, 3);

  const getConversationPreview = (conversation: ConversationWithMessages) => {
    const lastUserMessage = conversation.messages
      .filter(msg => msg.role === 'user')
      .slice(-1)[0];
    
    return lastUserMessage?.content.slice(0, 60) + 
      (lastUserMessage?.content.length > 60 ? '...' : '') || 
      'New conversation';
  };

  // Dynamic mentor features based on conversation content
  const getDynamicMentorFeatures = () => {
    const messages = currentConversation?.messages || [];
    const userMessages = messages.filter(msg => msg.role === 'user').map(msg => msg.content.toLowerCase());

    // Analyze conversation content
    const hasCareerQuestions = userMessages.some(msg =>
      msg.includes('career') || msg.includes('job') || msg.includes('profession') || msg.includes('work')
    );
    const hasSkillQuestions = userMessages.some(msg =>
      msg.includes('skill') || msg.includes('learn') || msg.includes('study') || msg.includes('programming')
    );
    const hasInterviewQuestions = userMessages.some(msg =>
      msg.includes('interview') || msg.includes('technical') || msg.includes('coding test')
    );
    const hasProjectQuestions = userMessages.some(msg =>
      msg.includes('project') || msg.includes('portfolio') || msg.includes('github')
    );

    const baseFeatures = [
      {
        icon: Target,
        title: "Personalized Guidance",
        description: "Get career advice tailored to your specific goals and background"
      },
      {
        icon: TrendingUp,
        title: "Skill Recommendations",
        description: "Discover which skills to develop next based on industry trends"
      },
      {
        icon: Lightbulb,
        title: "Learning Strategies",
        description: "Receive customized learning plans and study methodologies"
      }
    ];

    // Add dynamic features based on conversation
    if (hasCareerQuestions) {
      baseFeatures.push({
        icon: Target,
        title: "Career Path Analysis",
        description: "Explore different career trajectories and growth opportunities"
      });
    }

    if (hasSkillQuestions) {
      baseFeatures.push({
        icon: TrendingUp,
        title: "Skill Development Plan",
        description: "Get a structured roadmap for acquiring new technical skills"
      });
    }

    if (hasInterviewQuestions) {
      baseFeatures.push({
        icon: Lightbulb,
        title: "Interview Preparation",
        description: "Practice common interview questions and improve your responses"
      });
    }

    if (hasProjectQuestions) {
      baseFeatures.push({
        icon: Sparkles,
        title: "Project Guidance",
        description: "Get help with project ideas, implementation, and best practices"
      });
    }

    // Limit to 6 features max
    return baseFeatures.slice(0, 6);
  };

  const mentorFeatures = getDynamicMentorFeatures();

  // Dynamic conversation insights
  const getConversationInsights = () => {
    const messages = currentConversation?.messages || [];
    if (messages.length === 0) return null;

    const userMessages = messages.filter(msg => msg.role === 'user');
    const assistantMessages = messages.filter(msg => msg.role === 'assistant');

    // Extract key topics from user messages
    const topics = [];
    const allUserText = userMessages.map(msg => msg.content.toLowerCase()).join(' ');

    if (allUserText.includes('javascript') || allUserText.includes('js')) topics.push('JavaScript');
    if (allUserText.includes('react')) topics.push('React');
    if (allUserText.includes('python')) topics.push('Python');
    if (allUserText.includes('career') || allUserText.includes('job')) topics.push('Career Development');
    if (allUserText.includes('interview')) topics.push('Interview Prep');
    if (allUserText.includes('project') || allUserText.includes('portfolio')) topics.push('Project Work');
    if (allUserText.includes('skill') || allUserText.includes('learn')) topics.push('Skill Development');

    return {
      messageCount: messages.length,
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      topics: topics.slice(0, 3), // Limit to 3 topics
      avgResponseLength: assistantMessages.length > 0
        ? Math.round(assistantMessages.reduce((sum, msg) => sum + msg.content.length, 0) / assistantMessages.length)
        : 0
    };
  };

  const conversationInsights = getConversationInsights();

  // Dynamic suggestions based on conversation
  const getDynamicSuggestions = () => {
    if (!conversationInsights || conversationInsights.topics.length === 0) return null;

    const suggestions = [];

    if (conversationInsights.topics.includes('JavaScript') || conversationInsights.topics.includes('React')) {
      suggestions.push({
        title: "Practice React Projects",
        description: "Build a todo app or weather dashboard to apply your React skills",
        action: "Explore React projects"
      });
    }

    if (conversationInsights.topics.includes('Python')) {
      suggestions.push({
        title: "Python Data Science",
        description: "Learn pandas and numpy for data analysis",
        action: "Start data science journey"
      });
    }

    if (conversationInsights.topics.includes('Career Development')) {
      suggestions.push({
        title: "Update Your Resume",
        description: "Highlight your recent projects and skills",
        action: "Review resume tips"
      });
    }

    if (conversationInsights.topics.includes('Interview Prep')) {
      suggestions.push({
        title: "Practice Coding Problems",
        description: "Solve LeetCode problems daily",
        action: "Start coding practice"
      });
    }

    if (conversationInsights.topics.includes('Project Work')) {
      suggestions.push({
        title: "Build a Portfolio Project",
        description: "Create something impressive for your GitHub",
        action: "Plan your next project"
      });
    }

    return suggestions.slice(0, 2); // Limit to 2 suggestions
  };

  const dynamicSuggestions = getDynamicSuggestions();

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                <Bot className="w-8 h-8 text-primary animate-pulse" />
                AI Career Mentor
                <Sparkles className="w-6 h-6 text-primary animate-bounce" />
              </h1>
              <p className="text-muted-foreground mt-2">
                Get instant, personalized career advice powered by advanced AI
              </p>
            </div>
            {currentConversation && (
              <Button 
                variant="outline" 
                onClick={startNewConversation}
                className="bg-primary/10 hover:bg-primary/20 border-primary/20"
              >
                New Conversation
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chat Interface */}
          <div className="lg:col-span-2">
            <Card className="bg-card border-border shadow-card h-[600px] flex flex-col">
              <CardHeader className="border-b border-border">
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <MessageCircle className="w-5 h-5 text-primary" />
                  {currentConversation ? currentConversation.title : 'Start a Conversation'}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-0">
                {/* Chat Messages Area */}
                <div className="flex-1 p-6 space-y-4 h-full flex flex-col">
                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto space-y-4">
                    {/* Welcome Message - only show if no conversation */}
                    {!currentConversation && (
                      <>
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
                            <Bot className="w-5 h-5 text-primary-foreground" />
                          </div>
                          <div className="bg-secondary p-4 rounded-lg max-w-md animate-fade-in">
                            <p className="text-sm text-foreground">
                              Hi {profile?.display_name || 'there'}! 👋 I'm your AI Career Mentor. I'm here to help you navigate your career journey, 
                              develop skills, and achieve your professional goals. What would you like to discuss today?
                            </p>
                          </div>
                        </div>

                        {/* Quick Prompts */}
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-foreground">Quick questions to get started:</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {quickPrompts.map((prompt, index) => (
                              <Button 
                                key={index}
                                variant="outline" 
                                className="text-left h-auto p-3 justify-start hover:bg-primary/10 hover:border-primary/20 transition-all duration-200"
                                onClick={() => sendMessage(prompt)}
                              >
                                <span className="text-xs text-muted-foreground truncate">{prompt}</span>
                              </Button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* Conversation Messages */}
                    {currentConversation?.messages.map((msg, index) => (
                      <div key={index} className={`flex gap-3 animate-slide-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.role === 'assistant' && (
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
                            <Bot className="w-5 h-5 text-primary-foreground" />
                          </div>
                        )}
                         <div className={`p-3 rounded-lg max-w-md transition-all duration-200 hover:shadow-md ${
                          msg.role === 'user' 
                            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                            : 'bg-secondary hover:bg-secondary/80 text-foreground'
                        }`}>
                           <div className="text-sm whitespace-pre-wrap">
                             {msg.content}
                           </div>
                         </div>
                      </div>
                    ))}

                    {isLoading && (
                      <div className="flex items-start gap-3 animate-fade-in">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
                          <Bot className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div className="bg-secondary p-4 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                            <span className="text-sm text-muted-foreground">Thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input Area */}
                  <div className="flex gap-2 border-t border-border pt-4">
                    <Input 
                      placeholder="Ask me anything about your career..."
                      className="flex-1 shadow-sm focus:shadow-md transition-shadow duration-200"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !isLoading && sendMessage(inputMessage)}
                      disabled={isLoading}
                    />
                    <Button 
                      className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all duration-200 hover:shadow-xl hover:shadow-primary/30"
                      onClick={() => sendMessage(inputMessage)}
                      disabled={isLoading || !inputMessage.trim()}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Recent Conversations */}
            <Card className="bg-card border-border shadow-card hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-primary" />
                  Recent Conversations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {conversationsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  </div>
                ) : recentConversations.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No conversations yet</p>
                    <p className="text-xs">Start chatting to see your conversations here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentConversations.map((conversation) => (
                      <div 
                        key={conversation.id} 
                        className={`p-3 rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md border ${
                          currentConversation?.id === conversation.id 
                            ? 'bg-primary/10 border-primary/20 shadow-md shadow-primary/10' 
                            : 'bg-secondary hover:bg-secondary/80 border-transparent'
                        }`}
                        onClick={() => handleSelectConversation(conversation)}
                      >
                        <h4 className="font-medium text-foreground text-sm mb-1 truncate">
                          {conversation.title}
                        </h4>
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                          {getConversationPreview(conversation)}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(conversation.updated_at), { addSuffix: true })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <Button 
                  variant="outline" 
                  className="w-full mt-4 hover:bg-primary/10 hover:border-primary/20 transition-all duration-200"
                  onClick={() => setShowAllConversations(true)}
                  disabled={conversations.length === 0}
                >
                  View All Conversations ({conversations.length})
                </Button>
              </CardContent>
            </Card>

            {/* AI Mentor Features */}
            <Card className="bg-card border-border shadow-card hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  What I Can Help With
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mentorFeatures.map((feature, index) => {
                    const Icon = feature.icon;
                    return (
                      <div key={index} className="flex items-start gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                        <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm">
                          <Icon className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground text-sm mb-1">
                            {feature.title}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Dynamic Progress Stats */}
            <Card className="bg-card border-border shadow-card hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Your Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                    <span className="text-sm text-muted-foreground">Conversations</span>
                    <Badge variant="secondary" className="bg-primary/10 text-primary shadow-sm">
                      {progressStats.totalConversations}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                    <span className="text-sm text-muted-foreground">Messages Sent</span>
                    <Badge variant="secondary" className="bg-primary/10 text-primary shadow-sm">
                      {progressStats.userMessages}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                    <span className="text-sm text-muted-foreground">AI Responses</span>
                    <Badge variant="secondary" className="bg-primary/10 text-primary shadow-sm">
                      {progressStats.assistantMessages}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dynamic Conversation Insights */}
            {conversationInsights && (
              <Card className="bg-card border-border shadow-card hover:shadow-lg transition-shadow duration-200">
                <CardHeader>
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-primary" />
                    Conversation Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                      <span className="text-sm text-muted-foreground">Messages in Chat</span>
                      <Badge variant="secondary" className="bg-primary/10 text-primary shadow-sm">
                        {conversationInsights.messageCount}
                      </Badge>
                    </div>

                    {conversationInsights.topics.length > 0 && (
                      <div className="p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                        <span className="text-sm text-muted-foreground block mb-2">Topics Discussed:</span>
                        <div className="flex flex-wrap gap-1">
                          {conversationInsights.topics.map((topic, index) => (
                            <Badge key={index} variant="outline" className="text-xs bg-primary/5 border-primary/20 text-primary">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center p-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                      <span className="text-sm text-muted-foreground">Avg Response Length</span>
                      <Badge variant="secondary" className="bg-primary/10 text-primary shadow-sm">
                        {conversationInsights.avgResponseLength} chars
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Dynamic Suggestions */}
            {dynamicSuggestions && dynamicSuggestions.length > 0 && (
              <Card className="bg-card border-border shadow-card hover:shadow-lg transition-shadow duration-200">
                <CardHeader>
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Suggested Next Steps
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dynamicSuggestions.map((suggestion, index) => (
                      <div key={index} className="p-3 rounded-lg bg-primary/5 border border-primary/10 hover:bg-primary/10 transition-colors duration-200">
                        <h4 className="font-medium text-foreground text-sm mb-1">
                          {suggestion.title}
                        </h4>
                        <p className="text-xs text-muted-foreground mb-2">
                          {suggestion.description}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7 bg-background hover:bg-secondary"
                          onClick={() => sendMessage(`I want to ${suggestion.action.toLowerCase()}`)}
                        >
                          {suggestion.action}
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Disclaimer */}
        <Card className="mt-8 bg-card border-border shadow-card hover:shadow-lg transition-shadow duration-200">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground text-center">
              💡 <strong>AI Mentor Tip:</strong> The more specific your questions, the better I can help you. 
              Include details about your background, goals, and current challenges for personalized advice.
            </p>
          </CardContent>
        </Card>

        {/* Conversations Dialog */}
        <ConversationsDialog 
          open={showAllConversations}
          onOpenChange={setShowAllConversations}
          conversations={conversations}
          onSelectConversation={handleSelectConversation}
          loading={conversationsLoading}
        />
      </div>
    </Layout>
  );
}