import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalLeads: 0,
    activeLeads: 0,
    totalMessages: 0,
    autoRepliesSent: 0,
    subscriptionStatus: 'trial',
    subscriptionDaysLeft: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [autoReplyStats, setAutoReplyStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch dashboard stats
      const [
        leadsResponse,
        messagesResponse,
        userResponse,
        subscriptionResponse,
        autoReplyStatsResponse
      ] = await Promise.all([
        api.get('/leads/stats'),
        api.get('/messages/stats'),
        api.get('/users/profile'),
        api.get('/subscriptions/status'),
        api.get('/auto-replies/stats')
      ]);

      setStats({
        totalLeads: leadsResponse.data.totalLeads || 0,
        activeLeads: leadsResponse.data.qualifiedLeads || 0, // Use qualifiedLeads as activeLeads
        totalMessages: messagesResponse.data.totalMessages || 0,
        autoRepliesSent: autoReplyStatsResponse.data.totalAutoReplies || 0,
        subscriptionStatus: subscriptionResponse.data.plan || 'free',
        subscriptionDaysLeft: subscriptionResponse.data.daysRemaining || 0
      });

      // Fetch recent activity
      const activityResponse = await api.get('/messages?limit=10&sort=-timestamp');
      setRecentActivity(activityResponse.data.messages || []);

      // Set auto-reply stats
      setAutoReplyStats(autoReplyStatsResponse.data.autoReplyBreakdown || []);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getSubscriptionStatusColor = (status) => {
    switch (status) {
      case 'basic':
      case 'pro':
      case 'enterprise':
        return 'text-green-600 bg-green-100';
      case 'trial':
        return 'text-blue-600 bg-blue-100';
      case 'expired':
        return 'text-red-600 bg-red-100';
      case 'free':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">Overview of your WhatsApp CRM performance</p>
      </div>

      {/* Subscription Status Alert */}
      {stats.subscriptionStatus === 'trial' && stats.subscriptionDaysLeft <= 3 && (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-800">
                Your trial expires in {stats.subscriptionDaysLeft} days. 
                <button className="ml-2 font-medium underline hover:text-yellow-900">
                  Upgrade now
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Leads</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Leads</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.activeLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Messages</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalMessages}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Auto-Replies Sent</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.autoRepliesSent}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Subscription Status */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Subscription Status</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-600">Current Plan</span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSubscriptionStatusColor(stats.subscriptionStatus)}`}>
                {stats.subscriptionStatus.charAt(0).toUpperCase() + stats.subscriptionStatus.slice(1)}
              </span>
            </div>
            {stats.subscriptionStatus === 'trial' && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">Days Remaining</span>
                <span className="text-sm font-semibold text-gray-900">{stats.subscriptionDaysLeft}</span>
              </div>
            )}
            <button className="w-full mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-200">
              {stats.subscriptionStatus === 'trial' || stats.subscriptionStatus === 'free' ? 'Upgrade Plan' : 'Manage Subscription'}
            </button>
          </div>
        </div>

        {/* Auto-Reply Performance */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Auto-Reply Performance</h2>
          <div className="space-y-3">
            {autoReplyStats.length > 0 ? (
              autoReplyStats.slice(0, 5).map((reply, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">{reply.autoReplyName}</p>
                    <p className="text-xs text-gray-500 capitalize">{reply.triggerType.replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">{reply.usageCount}</p>
                    <p className="text-xs text-gray-500">uses</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No auto-replies configured yet</p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`w-2 h-2 rounded-full ${activity.direction === 'inbound' ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.direction === 'inbound' ? 'Received' : 'Sent'} message
                      {activity.isAutoReply && <span className="ml-1 text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">Auto-reply</span>}
                    </p>
                    <p className="text-xs text-gray-500">{formatDate(activity.timestamp)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600 max-w-xs truncate">{activity.content?.text || 'Media message'}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">No recent activity</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
