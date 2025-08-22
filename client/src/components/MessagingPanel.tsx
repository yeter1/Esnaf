import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { MessageCircle, Send, X, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Chat, Message } from "@shared/schema";

interface ExtendedMessage extends Message {
  senderName?: string;
}

export default function MessagingPanel() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();

  // Load user chats
  const { data: chats, isLoading: chatsLoading, error: chatsError } = useQuery({
    queryKey: ['/api/chats'],
    enabled: isOpen && !!user,
    refetchInterval: 5000, // Poll every 5 seconds for new chats
  });

  // Load messages for selected chat
  const { data: messages, isLoading: messagesLoading, error: messagesError } = useQuery({
    queryKey: ['/api/chats', selectedChatId, 'messages'],
    enabled: isOpen && !!selectedChatId,
    refetchInterval: 3000, // Poll every 3 seconds for new messages
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async ({ chatId, businessId, body }: { chatId?: string; businessId: string; body: string }) => {
      const endpoint = chatId ? `/api/chats/${businessId}/messages` : `/api/chats/${businessId}/messages`;
      await apiRequest('POST', endpoint, { body });
    },
    onSuccess: () => {
      setNewMessage("");
      // Invalidate messages to show the new message immediately
      queryClient.invalidateQueries({ queryKey: ['/api/chats', selectedChatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chats'] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Oturum Kapalı",
          description: "Tekrar giriş yapılıyor...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      
      toast({
        title: "Hata",
        description: "Mesaj gönderilemedi.",
        variant: "destructive",
      });
    },
  });

  // Handle chat errors
  useEffect(() => {
    if (chatsError && isUnauthorizedError(chatsError as Error)) {
      toast({
        title: "Oturum Kapalı",
        description: "Tekrar giriş yapılıyor...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [chatsError, toast]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedChatId) return;

    const selectedChat = chats?.find((chat: Chat) => chat.id === selectedChatId);
    if (!selectedChat) return;

    const businessId = user?.role === 'business' ? selectedChat.businessId : selectedChat.businessId;

    sendMessageMutation.mutate({
      chatId: selectedChatId,
      businessId,
      body: newMessage.trim(),
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (createdAt: string) => {
    return new Date(createdAt).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getUnreadMessageCount = () => {
    // This is a simplified count - in a real app, you'd track read/unread status
    return chats?.length || 0;
  };

  const selectedChat = chats?.find((chat: Chat) => chat.id === selectedChatId);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button 
          size="lg"
          className="fixed bottom-4 right-4 z-40 bg-primary text-white rounded-full p-4 shadow-lg hover:bg-blue-700 hover:scale-105 transition-all relative"
        >
          <MessageCircle className="h-6 w-6" />
          {getUnreadMessageCount() > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {getUnreadMessageCount()}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      
      <SheetContent side="right" className="w-full sm:w-96 p-0">
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="p-4 border-b bg-gray-50">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Mesajlarım</h2>
              <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 flex">
            {/* Chat List */}
            <div className={`${selectedChatId ? 'hidden sm:block' : ''} w-full sm:w-48 border-r bg-gray-50`}>
              <div className="p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Sohbetler</h3>
                
                {chatsLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="bg-white p-3 rounded-lg animate-pulse">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                      </div>
                    ))}
                  </div>
                ) : chats && chats.length > 0 ? (
                  <div className="space-y-2">
                    {chats.map((chat: Chat) => (
                      <Card 
                        key={chat.id}
                        className={`cursor-pointer transition-colors p-3 ${
                          selectedChatId === chat.id ? 'bg-primary text-white' : 'hover:bg-gray-100'
                        }`}
                        onClick={() => setSelectedChatId(chat.id)}
                      >
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {user?.role === 'business' ? 'Müşteri' : 'İşletme'}
                            </p>
                            <p className={`text-xs truncate ${
                              selectedChatId === chat.id ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              Son mesaj...
                            </p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <MessageCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Henüz mesajınız yok</p>
                  </div>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className={`${!selectedChatId ? 'hidden sm:flex' : ''} flex-1 flex flex-col`}>
              {selectedChatId ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b bg-white">
                    <div className="flex items-center space-x-3">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="sm:hidden"
                        onClick={() => setSelectedChatId(null)}
                      >
                        ←
                      </Button>
                      <User className="h-5 w-5 text-gray-500" />
                      <div>
                        <h3 className="font-medium">
                          {user?.role === 'business' ? 'Müşteri' : 'İşletme'}
                        </h3>
                        <p className="text-xs text-gray-500">Aktif</p>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <ScrollArea className="flex-1 p-4">
                    {messagesLoading ? (
                      <div className="space-y-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xs p-3 rounded-lg animate-pulse ${
                              i % 2 === 0 ? 'bg-blue-200' : 'bg-gray-200'
                            }`}>
                              <div className="h-4 bg-gray-300 rounded mb-1"></div>
                              <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : messages && messages.length > 0 ? (
                      <div className="space-y-4">
                        {messages.map((message: Message) => {
                          const isOwnMessage = 
                            (user?.role === 'business' && message.senderRole === 'business') ||
                            (user?.role !== 'business' && message.senderRole === 'customer');

                          return (
                            <div 
                              key={message.id} 
                              className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                            >
                              <div className={`max-w-xs p-3 rounded-lg ${
                                isOwnMessage 
                                  ? 'bg-primary text-white' 
                                  : 'bg-gray-100 text-gray-900'
                              }`}>
                                <p className="text-sm">{message.body}</p>
                                <p className={`text-xs mt-1 ${
                                  isOwnMessage ? 'text-blue-100' : 'text-gray-500'
                                }`}>
                                  {formatMessageTime(message.createdAt!)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                        <div ref={messagesEndRef} />
                      </div>
                    ) : (
                      <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                          <MessageCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm text-gray-500">Henüz mesaj yok</p>
                          <p className="text-xs text-gray-400">İlk mesajı gönderin!</p>
                        </div>
                      </div>
                    )}
                  </ScrollArea>

                  {/* Message Input */}
                  <div className="p-4 border-t bg-white">
                    <div className="flex space-x-2">
                      <Input
                        placeholder="Mesajınızı yazın..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        disabled={sendMessageMutation.isPending}
                      />
                      <Button 
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || sendMessageMutation.isPending}
                        size="sm"
                        className="px-3"
                      >
                        {sendMessageMutation.isPending ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Mesajlaşmaya Başlayın</h3>
                    <p className="text-gray-500">Bir sohbet seçin veya yeni bir mesaj başlatın</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
