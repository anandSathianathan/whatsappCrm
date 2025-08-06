import React, { createContext, useContext, useState, useEffect } from 'react';
import { messageAPI, leadAPI } from '../utils/api';
import toast from 'react-hot-toast';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Fetch recent notifications (new messages, leads, etc.)
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      
      // Get recent messages and leads to create notifications
      const [messagesResponse, leadsResponse] = await Promise.all([
        messageAPI.getInbox({ limit: 10 }),
        leadAPI.getLeads({ limit: 5, status: 'new' })
      ]);

      const recentNotifications = [];

      // Add new lead notifications
      if (leadsResponse.data.leads) {
        leadsResponse.data.leads.forEach(lead => {
          const createdAt = new Date(lead.createdAt);
          const now = new Date();
          const diffHours = (now - createdAt) / (1000 * 60 * 60);
          
          // Only show leads created in the last 24 hours
          if (diffHours <= 24) {
            recentNotifications.push({
              id: `lead-${lead._id}`,
              type: 'new_lead',
              title: 'New Lead',
              message: `New lead: ${lead.name || 'Unknown'} (${lead.phone})`,
              timestamp: lead.createdAt,
              data: lead,
              isRead: false,
              icon: '👤'
            });
          }
        });
      }

      // Add new message notifications
      if (messagesResponse.data.messages) {
        messagesResponse.data.messages
          .filter(msg => msg.direction === 'inbound')
          .slice(0, 5)
          .forEach(message => {
            const createdAt = new Date(message.timestamp);
            const now = new Date();
            const diffHours = (now - createdAt) / (1000 * 60 * 60);
            
            // Only show messages from the last 6 hours
            if (diffHours <= 6) {
              recentNotifications.push({
                id: `message-${message._id}`,
                type: 'new_message',
                title: 'New Message',
                message: `New message from ${message.leadId?.name || 'Unknown'}: ${message.content?.text?.substring(0, 50) || 'Media message'}${message.content?.text?.length > 50 ? '...' : ''}`,
                timestamp: message.timestamp,
                data: message,
                isRead: false,
                icon: '💬'
              });
            }
          });
      }

      // Sort by timestamp (newest first)
      recentNotifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setNotifications(recentNotifications);
      setUnreadCount(recentNotifications.filter(n => !n.isRead).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, isRead: true }
          : notification
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, isRead: true }))
    );
    setUnreadCount(0);
  };

  // Clear all notifications
  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  // Auto-refresh notifications every 5 minutes
  useEffect(() => {
    fetchNotifications();
    
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000); // 5 minutes
    
    return () => clearInterval(interval);
  }, []);

  const value = {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    clearAll
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
