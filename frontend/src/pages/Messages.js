import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, MessageCircle, Phone, User, Clock, Check, CheckCheck, AlertCircle } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Messages = () => {
  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [messageLoading, setMessageLoading] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    console.log('Messages component mounted, fetching conversations...');
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedLead) {
      fetchMessages(selectedLead._id);
    }
  }, [selectedLead]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Filter conversations based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredConversations(conversations);
    } else {
      const filtered = conversations.filter(conversation => 
        conversation.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conversation.phone?.includes(searchTerm) ||
        conversation.whatsappNumber?.includes(searchTerm) ||
        conversation.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredConversations(filtered);
    }
  }, [conversations, searchTerm]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      console.log('Fetching conversations...');
      
      // System/business phone numbers to exclude (add your business WhatsApp number here)
      const systemNumbers = ['system', 'whatsapp', 'business']; // Add your actual business number
      
      // Try to get WhatsApp config to identify business number
      let businessNumber = null;
      try {
        const configResponse = await api.get('/whatsapp/config');
        businessNumber = configResponse.data?.phoneNumberId || configResponse.data?.businessNumber;
        if (businessNumber) {
          systemNumbers.push(businessNumber);
          console.log('Added business number to system numbers:', businessNumber);
        }
      } catch (error) {
        console.log('Could not fetch WhatsApp config:', error.message);
      }
      
      // First try to get leads
      let leads = [];
      try {
        const leadsResponse = await api.get('/leads');
        leads = leadsResponse.data.leads || leadsResponse.data || [];
        console.log('Leads fetched:', leads.length);
      } catch (error) {
        console.error('Error fetching leads:', error);
        // If leads fetch fails, still continue to try messages
        if (error.response?.status === 401) {
          toast.error('Please log in to view conversations');
          return;
        }
      }
      
      // Also try to get messages
      let messages = [];
      try {
        const messagesResponse = await api.get('/messages');
        messages = messagesResponse.data.messages || messagesResponse.data || [];
        console.log('Messages fetched:', messages.length);
      } catch (error) {
        console.error('Error fetching messages:', error);
        // If messages fetch fails, still continue with leads
        if (error.response?.status === 401) {
          toast.error('Please log in to view messages');
          return;
        }
      }
      
      // Build conversations from leads and messages
      const conversationMap = new Map();
      
      // Add leads as potential conversations
      leads.forEach(lead => {
        if (lead && (lead.phone || lead.whatsappNumber)) {
          const conversation = {
            ...lead,
            lastMessage: '',
            lastMessageAt: lead.lastContactDate || lead.updatedAt || new Date().toISOString(),
            unreadCount: 0,
            whatsappNumber: lead.whatsappNumber || lead.phone
          };
          conversationMap.set(lead._id, conversation);
          console.log('Added lead to conversations:', lead.name || lead._id);
        }
      });
      
      // Update with actual message data
      messages.forEach(message => {
        if (!message) return;
        
        const leadId = message.leadId || message.lead?._id;
        // Get the customer's phone number (not the system number)
        const phoneNumber = message.direction === 'inbound' ? message.from : message.to;
        
        console.log(`Processing message: direction=${message.direction}, from=${message.from}, to=${message.to}, phoneNumber=${phoneNumber}`);
        
        // Skip if this is a system message, invalid phone number, or system phone number
        if (!phoneNumber || 
            phoneNumber === 'system' || 
            !phoneNumber.match(/\d/) ||
            systemNumbers.some(sysNum => phoneNumber.includes(sysNum))) {
          console.log(`Skipping message: invalid or system number (${phoneNumber})`);
          return;
        }
        
        // Find conversation by leadId first
        let conversation = null;
        if (leadId && conversationMap.has(leadId)) {
          conversation = conversationMap.get(leadId);
        } else {
          // Try to find by phone number
          for (let [id, conv] of conversationMap) {
            if (conv.phone === phoneNumber || conv.whatsappNumber === phoneNumber) {
              conversation = conv;
              break;
            }
          }
        }
        
        if (conversation) {
          // Update with latest message info
          const messageTime = new Date(message.createdAt || message.timestamp);
          const currentTime = new Date(conversation.lastMessageAt);
          
          if (!conversation.lastMessageAt || messageTime > currentTime) {
            conversation.lastMessage = message.content || message.text || 'Media message';
            conversation.lastMessageAt = message.createdAt || message.timestamp;
          }
          
          // Count unread messages (inbound messages that are not read)
          if (message.direction === 'inbound' && message.status !== 'read') {
            conversation.unreadCount = (conversation.unreadCount || 0) + 1;
          }
        } else if (phoneNumber && !leadId && message.direction === 'inbound') {
          // Only create conversation from inbound messages (customer initiated)
          // Don't create conversations from outbound messages to unknown numbers
          
          // Check if we already have a conversation with this phone number
          const existingConv = Array.from(conversationMap.values()).find(conv => 
            conv.phone === phoneNumber || conv.whatsappNumber === phoneNumber
          );
          
          if (!existingConv) {
            const messageId = `msg_${phoneNumber.replace(/\D/g, '')}_${Date.now()}`;
            const newConversation = {
              _id: messageId,
              name: message.whatsappData?.profile_name || message.senderName || `Contact ${phoneNumber}`,
              phone: phoneNumber,
              whatsappNumber: phoneNumber,
              lastMessage: message.content || message.text || 'Media message',
              lastMessageAt: message.createdAt || message.timestamp,
              unreadCount: message.direction === 'inbound' && message.status !== 'read' ? 1 : 0,
              status: 'new',
              email: ''
            };
            conversationMap.set(messageId, newConversation);
            console.log('Created new conversation from inbound message:', newConversation.name, phoneNumber);
          } else {
            console.log('Conversation already exists for phone number:', phoneNumber);
          }
        }
      });
      
      // Convert to array and sort by last message time
      const conversationsArray = Array.from(conversationMap.values())
        .filter(conv => {
          // Filter out any invalid conversations or system numbers
          if (!conv || !conv._id) return false;
          
          const phone = conv.phone || conv.whatsappNumber;
          if (!phone) return false;
          
          // Check if this phone number is in system numbers
          const isSystemNumber = systemNumbers.some(sysNum => 
            phone.includes(sysNum) || sysNum.includes(phone)
          );
          
          if (isSystemNumber) {
            console.log('Filtering out system number conversation:', phone);
            return false;
          }
          
          return true;
        })
        .sort((a, b) => {
          const dateA = new Date(a.lastMessageAt || 0);
          const dateB = new Date(b.lastMessageAt || 0);
          return dateB - dateA;
        });
      
      console.log('Final conversations array:', conversationsArray.length);
      setConversations(conversationsArray);
      
      // If no conversations found, show a helpful message
      if (conversationsArray.length === 0) {
        console.log('No conversations found. Leads:', leads.length, 'Messages:', messages.length);
        // Check if we have data but no valid conversations
        if (leads.length > 0 || messages.length > 0) {
          console.log('Debug: We have data but no valid conversations');
          console.log('Sample lead:', leads[0]);
          console.log('Sample message:', messages[0]);
        }
      }
      
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast.error('Failed to fetch conversations');
      setConversations([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (leadId) => {
    try {
      setMessageLoading(true);
      // Try multiple endpoints to get messages
      let messages = [];
      
      try {
        // Try by leadId first
        const response = await api.get(`/messages?leadId=${leadId}&sort=createdAt`);
        messages = response.data.messages || response.data || [];
      } catch (error) {
        console.log('Lead messages not found, trying by phone...');
      }
      
      // If no messages found by leadId, try by phone number
      if (messages.length === 0 && selectedLead?.whatsappNumber) {
        try {
          const phoneResponse = await api.get(`/messages?phone=${selectedLead.whatsappNumber}&sort=createdAt`);
          messages = phoneResponse.data.messages || phoneResponse.data || [];
        } catch (error) {
          console.log('Phone messages not found');
        }
      }
      
      // If still no messages, get all messages and filter
      if (messages.length === 0) {
        try {
          const allResponse = await api.get('/messages?sort=createdAt');
          const allMessages = allResponse.data.messages || allResponse.data || [];
          messages = allMessages.filter(msg => 
            msg.leadId === leadId || 
            msg.lead?._id === leadId ||
            msg.from === selectedLead?.whatsappNumber ||
            msg.to === selectedLead?.whatsappNumber ||
            msg.from === selectedLead?.phone ||
            msg.to === selectedLead?.phone
          );
        } catch (error) {
          console.error('Error fetching all messages:', error);
        }
      }
      
      setMessages(messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Failed to fetch messages');
    } finally {
      setMessageLoading(false);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedLead || sending) return;

    try {
      setSending(true);
      const phoneNumber = selectedLead.whatsappNumber || selectedLead.phone;
      
      if (!phoneNumber) {
        toast.error('No phone number available for this contact');
        return;
      }

      const response = await api.post('/whatsapp/send-message', {
        to: phoneNumber.replace(/\D/g, ''), // Clean phone number
        message: newMessage.trim(),
        leadId: selectedLead._id
      });

      if (response.data.success) {
        setNewMessage('');
        // Add the message to local state immediately for better UX
        const newMsg = {
          _id: `temp_${Date.now()}`,
          content: newMessage.trim(),
          direction: 'outbound',
          status: 'sent',
          timestamp: new Date().toISOString(),
          createdAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, newMsg]);
        
        // Refresh messages and conversations
        setTimeout(() => {
          fetchMessages(selectedLead._id);
          fetchConversations();
        }, 1000);
        
        toast.success('Message sent successfully');
      } else {
        toast.error(response.data.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to send message';
      toast.error(errorMessage);
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length >= 10) {
      return `+${cleaned.slice(0, -10)} (${cleaned.slice(-10, -7)}) ${cleaned.slice(-7, -4)}-${cleaned.slice(-4)}`;
    }
    return phone;
  };

  const getMessageStatusIcon = (status) => {
    switch (status) {
      case 'sent':
        return <Check className="w-3 h-3 text-gray-400" />;
      case 'delivered':
        return <CheckCheck className="w-3 h-3 text-gray-400" />;
      case 'read':
        return <CheckCheck className="w-3 h-3 text-blue-500" />;
      case 'failed':
        return <AlertCircle className="w-3 h-3 text-red-500" />;
      default:
        return <Clock className="w-3 h-3 text-gray-300" />;
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MessageCircle className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
              <p className="text-sm text-gray-600">WhatsApp conversations with your leads</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">
              {filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={() => {
                console.log('Manual refresh clicked');
                fetchConversations();
              }}
              className="px-3 py-1 text-xs bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Conversations List */}
        <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
          {/* Search Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {searchTerm && (
                <button
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
          
          {/* Conversations */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <MessageCircle className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                {searchTerm ? (
                  <div>
                    <p className="text-sm font-medium">No conversations found</p>
                    <p className="text-xs mt-1">Try adjusting your search terms</p>
                    <p className="text-xs mt-2 text-gray-400">
                      Searching in {conversations.length} total conversations
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium">No conversations yet</p>
                    <p className="text-xs mt-1">Messages will appear here when you start chatting with leads</p>
                    <button
                      onClick={fetchConversations}
                      className="mt-3 px-4 py-2 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                    >
                      Refresh Conversations
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredConversations.map((conversation) => (
                  <div
                    key={conversation._id}
                    onClick={() => setSelectedLead(conversation)}
                    className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors duration-150 ${
                      selectedLead?._id === conversation._id 
                        ? 'bg-blue-50 border-r-2 border-blue-500' 
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-gray-900 truncate">
                              {conversation.name || 'Unknown Contact'}
                            </h3>
                            <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                              {conversation.lastMessageAt && formatTime(conversation.lastMessageAt)}
                            </span>
                          </div>
                          <div className="flex items-center mt-1">
                            <Phone className="w-3 h-3 text-gray-400 mr-1 flex-shrink-0" />
                            <p className="text-sm text-gray-600 truncate">
                              {formatPhoneNumber(conversation.whatsappNumber || conversation.phone)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-500 truncate flex-1">
                        {conversation.lastMessage || 'No messages yet'}
                      </p>
                      <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                        {conversation.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-500 rounded-full">
                            {conversation.unreadCount}
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
                          conversation.status === 'new' ? 'bg-blue-100 text-blue-800' :
                          conversation.status === 'contacted' ? 'bg-yellow-100 text-yellow-800' :
                          conversation.status === 'qualified' ? 'bg-purple-100 text-purple-800' :
                          conversation.status === 'converted' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {conversation.status?.charAt(0)?.toUpperCase() + conversation.status?.slice(1) || 'New'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Messages View */}
        <div className="flex-1 flex flex-col bg-white">
          {selectedLead ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {selectedLead.name || 'Unknown Contact'}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Phone className="w-4 h-4 mr-1" />
                          {formatPhoneNumber(selectedLead.whatsappNumber || selectedLead.phone)}
                        </div>
                        {selectedLead.email && (
                          <div className="flex items-center">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            {selectedLead.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                      selectedLead.status === 'new' ? 'bg-blue-100 text-blue-800' :
                      selectedLead.status === 'contacted' ? 'bg-yellow-100 text-yellow-800' :
                      selectedLead.status === 'qualified' ? 'bg-purple-100 text-purple-800' :
                      selectedLead.status === 'converted' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedLead.status?.charAt(0).toUpperCase() + selectedLead.status?.slice(1) || 'Unknown'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                {messageLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-500 py-12">
                    <MessageCircle className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No messages yet</h3>
                    <p className="text-sm">Start the conversation by sending a message below!</p>
                  </div>
                ) : (
                  messages.map((message, index) => {
                    const isOutbound = message.direction === 'outbound';
                    const showAvatar = index === 0 || messages[index - 1]?.direction !== message.direction;
                    
                    return (
                      <div
                        key={message._id}
                        className={`flex ${isOutbound ? 'justify-end' : 'justify-start'} ${
                          showAvatar ? 'mt-4' : 'mt-1'
                        }`}
                      >
                        <div className={`flex items-end space-x-2 max-w-xs lg:max-w-md ${
                          isOutbound ? 'flex-row-reverse space-x-reverse' : ''
                        }`}>
                          {showAvatar && (
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isOutbound 
                                ? 'bg-blue-500 text-white' 
                                : 'bg-gray-300 text-gray-600'
                            }`}>
                              <User className="w-4 h-4" />
                            </div>
                          )}
                          
                          <div className={`rounded-2xl px-4 py-2 max-w-full ${
                            isOutbound
                              ? 'bg-blue-500 text-white rounded-br-md'
                              : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md shadow-sm'
                          } ${!showAvatar ? (isOutbound ? 'mr-10' : 'ml-10') : ''}`}>
                            <p className="text-sm leading-relaxed">
                              {message.content || message.text || 'Media message'}
                            </p>
                            
                            <div className={`flex items-center justify-between mt-2 text-xs ${
                              isOutbound ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              <span className="flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                {formatTime(message.timestamp || message.createdAt)}
                              </span>
                              
                              <div className="flex items-center space-x-1 ml-2">
                                {message.isAutoReply && (
                                  <span className="px-1.5 py-0.5 text-xs bg-orange-100 text-orange-700 rounded font-medium">
                                    Auto
                                  </span>
                                )}
                                {isOutbound && getMessageStatusIcon(message.status)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="px-6 py-4 border-t border-gray-200 bg-white">
                <form onSubmit={sendMessage} className="flex items-end space-x-3">
                  <div className="flex-1">
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      rows={1}
                      className="w-full px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      style={{ minHeight: '44px', maxHeight: '120px' }}
                      disabled={sending}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage(e);
                        }
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending || !newMessage.trim()}
                    className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {sending ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center text-gray-500 max-w-md">
                <MessageCircle className="mx-auto h-20 w-20 text-gray-300 mb-6" />
                <h3 className="text-xl font-medium text-gray-900 mb-3">Select a conversation</h3>
                <p className="text-sm leading-relaxed">
                  Choose a conversation from the left sidebar to start messaging with your leads.
                  You can search for specific contacts using the search bar above.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;
