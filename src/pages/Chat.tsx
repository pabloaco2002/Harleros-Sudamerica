import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Profile, Message } from '../types/types';
import { dataService } from '../services/dataService';
import { Send, MapPin, ShieldCheck, Compass, MessageSquare } from 'lucide-react';

interface ChatProps {
  initialChatWithId?: string;
}

export const Chat: React.FC<ChatProps> = ({ initialChatWithId }) => {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Profile[]>([]);
  const [selectedContact, setSelectedContact] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Load contacts
  useEffect(() => {
    async function loadContacts() {
      if (!user) return;
      try {
        const allProfiles = await dataService.getAllProfiles();
        // Filter out ourselves
        const otherProfiles = allProfiles.filter(p => p.id !== user.id);
        setContacts(otherProfiles);

        // Handle auto-selected contact from parameter
        if (initialChatWithId) {
          const autoSelect = otherProfiles.find(p => p.id === initialChatWithId);
          if (autoSelect) {
            setSelectedContact(autoSelect);
            return;
          }
        }

        // Default to first contact if none selected
        if (otherProfiles.length > 0 && !selectedContact) {
          setSelectedContact(otherProfiles[0]);
        }
      } catch (err) {
        console.error('Error loading contacts:', err);
      }
    }
    loadContacts();
  }, [user, initialChatWithId]);

  // Load messages for selected contact
  useEffect(() => {
    if (!user || !selectedContact) return;
    const currentUserId = user.id;
    const contactId = selectedContact.id;

    async function loadChatMessages() {
      try {
        const history = await dataService.getMessages(currentUserId, contactId);
        setMessages(history);
        scrollToBottom();
      } catch (err) {
        console.error('Error loading messages:', err);
      }
    }

    loadChatMessages();

    // Setup listener for incoming auto-responder messages
    const handleNewMessage = (e: Event) => {
      if (!user) return;
      const customEvent = e as CustomEvent;
      const msg = customEvent.detail as Message;
      
      // If the message is from our active chat partner to us, append it
      if (
        (msg.sender_id === contactId && msg.receiver_id === currentUserId) ||
        (msg.sender_id === currentUserId && msg.receiver_id === contactId)
      ) {
        setMessages(prev => {
          // Prevent duplicates
          if (prev.some(p => p.id === msg.id)) return prev;
          return [...prev, msg];
        });
        setIsTyping(false);
        setTimeout(scrollToBottom, 50);
      }
    };

    window.addEventListener('harley_new_message', handleNewMessage);

    return () => {
      window.removeEventListener('harley_new_message', handleNewMessage);
    };
  }, [user, selectedContact]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedContact || !inputText.trim()) return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      const sent = await dataService.sendMessage(user.id, selectedContact.id, textToSend);
      setMessages(prev => [...prev, sent]);
      setTimeout(scrollToBottom, 50);
      
      // Simulate chat partner typing
      setIsTyping(true);
      setTimeout(() => {
        // Automatically clears if partner replies or after timeout
        setIsTyping(false);
      }, 1500);

    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-12 bg-harley-dark-card border border-white border-opacity-5 p-8 rounded-3xl space-y-4 text-center shadow-2xl">
        <MessageSquare className="w-12 h-12 text-harley-orange mx-auto opacity-40 animate-pulse" />
        <h3 className="font-display font-bold text-xl text-white">Radio Cerrada</h3>
        <p className="text-sm text-harley-silver leading-relaxed">
          Debes acceder al portal con un rider de pruebas en la sección <strong>Mi Garage</strong> para abrir la frecuencia de radio y chatear con la comunidad.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-140px)] flex bg-harley-dark-card rounded-2xl border border-white border-opacity-5 overflow-hidden shadow-2xl">
      
      {/* 📱 SIDEBAR: Contact List */}
      <div className="w-[300px] border-r border-white border-opacity-5 flex flex-col h-full bg-harley-dark bg-opacity-40">
        <div className="p-4 border-b border-white border-opacity-5 bg-harley-dark bg-opacity-50">
          <h3 className="font-display font-bold text-lg text-white">Radio de Asfalto</h3>
          <p className="text-[10px] text-harley-silver mt-0.5">Frecuencia de hermandad activa</p>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {contacts.map(c => {
            const isSelected = selectedContact?.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedContact(c)}
                className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all duration-200 ${
                  isSelected
                    ? 'bg-harley-dark border-harley-orange shadow-glow-orange border-opacity-40 scale-[1.01]'
                    : 'bg-transparent border-transparent hover:bg-white hover:bg-opacity-5'
                }`}
              >
                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-white border-opacity-10 relative">
                  <img src={c.avatar_url} alt={c.username} className="w-full h-full object-cover" />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-harley-dark-card" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white truncate">@{c.username}</h4>
                  <p className="text-[10px] text-harley-silver truncate flex items-center gap-0.5 mt-0.5">
                    🏍️ {c.motorcycle_model}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 💬 MAIN VIEWPORT: Messages Window */}
      <div className="flex-1 flex flex-col h-full bg-harley-dark bg-opacity-20 relative">
        
        {selectedContact ? (
          <>
            {/* Header info */}
            <div className="p-4 bg-harley-dark bg-opacity-50 border-b border-white border-opacity-5 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-white border-opacity-10">
                  <img src={selectedContact.avatar_url} alt={selectedContact.username} className="w-full h-full object-cover" />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <h4 className="text-sm font-bold text-white">@{selectedContact.username}</h4>
                    <span className="inline-flex items-center gap-0.5 px-1 rounded bg-harley-orange/20 border border-harley-orange/20 text-[8px] font-bold text-harley-orange uppercase tracking-wider">
                      <ShieldCheck className="w-2.5 h-2.5" /> Oficial
                    </span>
                  </div>
                  <p className="text-[10px] text-harley-silver flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-harley-orange" /> {selectedContact.city}, {selectedContact.country} • {selectedContact.motorcycle_model}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-harley-silver space-y-2 opacity-55">
                  <Compass className="w-8 h-8 text-harley-orange animate-pulse" />
                  <p className="text-xs">Inicio de frecuencia limpia con @{selectedContact.username}.</p>
                  <p className="text-[10px]">¡Salúdalo para arrancar la conversación y planear rutas!</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isOwnMessage = msg.sender_id === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} animate-fade-in`}
                    >
                      <div className={`max-w-[70%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                        isOwnMessage
                          ? 'bg-gradient-to-r from-harley-orange to-harley-orange-bright text-white rounded-tr-sm shadow-glow-orange'
                          : 'bg-harley-dark-card border border-white border-opacity-5 text-chrome rounded-tl-sm'
                      }`}>
                        <p>{msg.content}</p>
                        <span className="block text-[8px] text-white text-opacity-50 text-right mt-1.5 font-mono">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Typing indicator simulator */}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-harley-dark-card border border-white border-opacity-5 px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-harley-silver rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-harley-silver rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-harley-silver rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Message Input bar */}
            <form onSubmit={handleSendMessage} className="p-4 bg-harley-dark bg-opacity-40 border-t border-white border-opacity-5 flex gap-3">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Hablar con @${selectedContact.username} (Radio de Carretera)...`}
                className="flex-1 bg-harley-dark border border-white border-opacity-5 focus:border-harley-orange rounded-xl px-4 py-3 text-xs text-white placeholder-harley-silver focus:outline-none focus:ring-1 focus:ring-harley-orange focus:ring-opacity-40 transition-colors"
              />
              <button
                type="submit"
                className="p-3 bg-harley-orange hover:bg-harley-orange-bright text-white rounded-xl shadow-glow-orange hover:scale-105 transition-all duration-200"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center text-harley-silver space-y-2">
            <MessageSquare className="w-12 h-12 text-harley-orange opacity-30" />
            <h4 className="font-bold text-white">Selecciona una frecuencia</h4>
            <p className="text-xs max-w-xs mx-auto">Selecciona un rider del listado lateral para comenzar a platicar.</p>
          </div>
        )}

      </div>
    </div>
  );
};
export default Chat;
