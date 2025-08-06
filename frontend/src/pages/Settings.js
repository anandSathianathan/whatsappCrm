import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Settings = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    whatsappPhoneNumberId: '',
    whatsappAccessToken: '',
    whatsappWebhookUrl: '',
    businessName: '',
    businessDescription: '',
    timezone: 'UTC',
    notificationSettings: {
      emailNotifications: true,
      newLeadAlerts: true,
      autoReplyReports: true,
      systemUpdates: false
    }
  });

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users/profile');
      const userData = response.data;
      
      setUser(userData);
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        whatsappPhoneNumberId: userData.whatsappPhoneNumberId || userData.whatsappConfig?.phoneNumberId || '',
        whatsappPhoneNumber: userData.whatsappConfig?.phoneNumber || '',
        whatsappAccessToken: userData.whatsappAccessToken || userData.whatsappConfig?.apiKey || '',
        whatsappWebhookUrl: userData.whatsappWebhookUrl || userData.whatsappConfig?.webhookUrl || '',
        whatsappVerifyToken: userData.whatsappConfig?.verifyToken || '',
        whatsappIsActive: userData.whatsappConfig?.isActive || false,
        businessName: userData.businessName || '',
        businessDescription: userData.businessDescription || '',
        timezone: userData.timezone || 'UTC',
        notificationSettings: {
          emailNotifications: userData.notificationSettings?.emailNotifications ?? true,
          newLeadAlerts: userData.notificationSettings?.newLeadAlerts ?? true,
          autoReplyReports: userData.notificationSettings?.autoReplyReports ?? true,
          systemUpdates: userData.notificationSettings?.systemUpdates ?? false
        }
      });
    } catch (error) {
      console.error('Error fetching user profile:', error);
      toast.error('Failed to load user profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      await api.patch('/users/profile', {
        name: formData.name,
        businessName: formData.businessName,
        businessDescription: formData.businessDescription,
        timezone: formData.timezone,
        notificationSettings: formData.notificationSettings
      });
      
      toast.success('Profile updated successfully');
      fetchUserProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWhatsApp = async () => {
    try {
      setSaving(true);
      await api.patch('/users/whatsapp-config', {
        whatsappPhoneNumberId: formData.whatsappPhoneNumberId,
        phoneNumber: formData.whatsappPhoneNumber,
        whatsappAccessToken: formData.whatsappAccessToken,
        whatsappWebhookUrl: formData.whatsappWebhookUrl,
        verifyToken: formData.whatsappVerifyToken,
        isActive: formData.whatsappIsActive
      });
      
      toast.success('WhatsApp configuration updated successfully');
      fetchUserProfile();
    } catch (error) {
      console.error('Error updating WhatsApp config:', error);
      toast.error('Failed to update WhatsApp configuration');
    } finally {
      setSaving(false);
    }
  };

  const testWhatsAppConnection = async () => {
    try {
      setSaving(true);
      const response = await api.post('/whatsapp/test-connection');
      
      if (response.data.success) {
        toast.success('WhatsApp connection successful!');
      } else {
        toast.error(response.data.error || 'WhatsApp connection failed');
      }
    } catch (error) {
      console.error('Error testing WhatsApp connection:', error);
      toast.error('Failed to test WhatsApp connection');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'profile', name: 'Profile', icon: '👤' },
    { id: 'whatsapp', name: 'WhatsApp', icon: '💬' },
    { id: 'notifications', name: 'Notifications', icon: '🔔' },
    { id: 'subscription', name: 'Subscription', icon: '💳' }
  ];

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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Settings</h1>
        <p className="text-gray-600">Manage your account and application settings</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                    <input
                      type="email"
                      value={formData.email}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
                      placeholder="Your email address"
                    />
                    <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Business Name</label>
                    <input
                      type="text"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Your business name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
                    <select
                      value={formData.timezone}
                      onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">Eastern Time</option>
                      <option value="America/Chicago">Central Time</option>
                      <option value="America/Denver">Mountain Time</option>
                      <option value="America/Los_Angeles">Pacific Time</option>
                      <option value="Europe/London">London</option>
                      <option value="Europe/Paris">Paris</option>
                      <option value="Asia/Tokyo">Tokyo</option>
                      <option value="Asia/Mumbai">Mumbai</option>
                    </select>
                  </div>
                </div>
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Business Description</label>
                  <textarea
                    value={formData.businessDescription}
                    onChange={(e) => setFormData({ ...formData, businessDescription: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Describe your business..."
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleSaveProfile}
                    disabled={saving}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* WhatsApp Tab */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">WhatsApp Configuration</h2>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-yellow-800">
                        You need to configure WhatsApp Cloud API credentials to send and receive messages.
                        <a href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started" target="_blank" rel="noopener noreferrer" className="ml-1 underline">
                          Learn how to get these credentials →
                        </a>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number ID</label>
                    <input
                      type="text"
                      value={formData.whatsappPhoneNumberId}
                      onChange={(e) => setFormData({ ...formData, whatsappPhoneNumberId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter your WhatsApp Phone Number ID"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      The Phone Number ID from your WhatsApp Business Account.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Business Phone Number</label>
                    <input
                      type="tel"
                      value={formData.whatsappPhoneNumber}
                      onChange={(e) => setFormData({ ...formData, whatsappPhoneNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="+1234567890"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Your business phone number in international format (e.g., +1234567890).
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Access Token</label>
                    <input
                      type="password"
                      value={formData.whatsappAccessToken}
                      onChange={(e) => setFormData({ ...formData, whatsappAccessToken: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter your WhatsApp Access Token"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Your WhatsApp Business API access token.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Webhook URL</label>
                    <input
                      type="url"
                      value={formData.whatsappWebhookUrl}
                      onChange={(e) => setFormData({ ...formData, whatsappWebhookUrl: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://yourdomain.com/webhook/whatsapp"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      This URL will receive WhatsApp webhooks. Make sure it's publicly accessible.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Webhook Verify Token</label>
                    <input
                      type="text"
                      value={formData.whatsappVerifyToken}
                      onChange={(e) => setFormData({ ...formData, whatsappVerifyToken: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter a verification token"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      A verification token for webhook security (create your own secure string).
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">WhatsApp Integration Status</h3>
                      <p className="text-sm text-gray-500">Enable or disable WhatsApp messaging</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.whatsappIsActive}
                        onChange={(e) => setFormData({ ...formData, whatsappIsActive: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                    </label>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={handleSaveWhatsApp}
                    disabled={saving}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Configuration'}
                  </button>
                  <button
                    onClick={testWhatsAppConnection}
                    disabled={saving || !formData.whatsappAccessToken || !formData.whatsappPhoneNumberId}
                    className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition duration-200 disabled:opacity-50"
                  >
                    {saving ? 'Testing...' : 'Test Connection'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Notification Preferences</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">Email Notifications</h3>
                      <p className="text-sm text-gray-500">Receive general email notifications</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.notificationSettings.emailNotifications}
                        onChange={(e) => setFormData({
                          ...formData,
                          notificationSettings: {
                            ...formData.notificationSettings,
                            emailNotifications: e.target.checked
                          }
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">New Lead Alerts</h3>
                      <p className="text-sm text-gray-500">Get notified when new leads are created</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.notificationSettings.newLeadAlerts}
                        onChange={(e) => setFormData({
                          ...formData,
                          notificationSettings: {
                            ...formData.notificationSettings,
                            newLeadAlerts: e.target.checked
                          }
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">Auto-Reply Reports</h3>
                      <p className="text-sm text-gray-500">Weekly reports on auto-reply performance</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.notificationSettings.autoReplyReports}
                        onChange={(e) => setFormData({
                          ...formData,
                          notificationSettings: {
                            ...formData.notificationSettings,
                            autoReplyReports: e.target.checked
                          }
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">System Updates</h3>
                      <p className="text-sm text-gray-500">Notifications about system maintenance and updates</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.notificationSettings.systemUpdates}
                        onChange={(e) => setFormData({
                          ...formData,
                          notificationSettings: {
                            ...formData.notificationSettings,
                            systemUpdates: e.target.checked
                          }
                        })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleSaveProfile}
                    disabled={saving}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Subscription Tab */}
          {activeTab === 'subscription' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Subscription Details</h2>
                
                {user && (
                  <div className="bg-gray-50 rounded-lg p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-sm font-medium text-gray-700 mb-2">Current Plan</h3>
                        <p className="text-lg font-semibold text-gray-900 capitalize">
                          {user.subscriptionStatus || 'Trial'}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-gray-700 mb-2">Status</h3>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.subscriptionStatus === 'active' ? 'bg-green-100 text-green-800' :
                          user.subscriptionStatus === 'trial' ? 'bg-blue-100 text-blue-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {user.subscriptionStatus === 'active' ? 'Active' :
                           user.subscriptionStatus === 'trial' ? 'Trial' : 'Expired'}
                        </span>
                      </div>
                      {user.subscriptionStatus === 'trial' && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-2">Trial Days Remaining</h3>
                          <p className="text-lg font-semibold text-gray-900">
                            {user.subscriptionDaysLeft || 0} days
                          </p>
                        </div>
                      )}
                      {user.subscriptionExpiresAt && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-2">
                            {user.subscriptionStatus === 'trial' ? 'Trial Expires' : 'Next Billing'}
                          </h3>
                          <p className="text-lg font-semibold text-gray-900">
                            {new Date(user.subscriptionExpiresAt).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h3 className="text-sm font-medium text-gray-700 mb-4">Available Plans</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="border border-gray-200 rounded-lg p-4">
                          <h4 className="font-semibold text-gray-900">Monthly Plan</h4>
                          <p className="text-2xl font-bold text-gray-900 mt-2">₹499<span className="text-sm font-normal text-gray-500">/month</span></p>
                          <ul className="mt-4 space-y-2 text-sm text-gray-600">
                            <li>✓ Unlimited auto-replies</li>
                            <li>✓ 1000 messages/month</li>
                            <li>✓ Basic analytics</li>
                            <li>✓ Email support</li>
                          </ul>
                          <button className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200">
                            {user.subscriptionStatus === 'trial' ? 'Upgrade to Monthly' : 'Switch to Monthly'}
                          </button>
                        </div>

                        <div className="border border-blue-200 rounded-lg p-4 bg-blue-50">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-gray-900">Yearly Plan</h4>
                            <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">Best Value</span>
                          </div>
                          <p className="text-2xl font-bold text-gray-900 mt-2">₹4,999<span className="text-sm font-normal text-gray-500">/year</span></p>
                          <p className="text-sm text-green-600 font-medium">Save ₹989 (17% off)</p>
                          <ul className="mt-4 space-y-2 text-sm text-gray-600">
                            <li>✓ Unlimited auto-replies</li>
                            <li>✓ 10,000 messages/month</li>
                            <li>✓ Advanced analytics</li>
                            <li>✓ Priority support</li>
                            <li>✓ Custom integrations</li>
                          </ul>
                          <button className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition duration-200">
                            {user.subscriptionStatus === 'trial' ? 'Upgrade to Yearly' : 'Switch to Yearly'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
