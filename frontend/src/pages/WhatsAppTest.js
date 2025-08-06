import React, { useState } from 'react';
import { MessageCircle, Send, Image, FileText, Video, Mic, TestTube } from 'lucide-react';
import api from '../services/api';

const WhatsAppTest = () => {
  const [formData, setFormData] = useState({
    to: '',
    message: '',
    type: 'text',
    mediaUrl: '',
    caption: '',
    filename: '',
    templateName: '',
    templateLanguage: 'en',
    templateParameters: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const testConnection = async () => {
    try {
      setLoading(true);
      setConnectionStatus(null);
      
      const response = await api.post('/whatsapp/test-connection');
      setConnectionStatus({
        success: true,
        message: 'Connection successful!',
        data: response.data.data
      });
    } catch (error) {
      setConnectionStatus({
        success: false,
        message: error.response?.data?.message || 'Connection failed',
        error: error.response?.data?.error
      });
    } finally {
      setLoading(false);
    }
  };

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const response = await api.get('/whatsapp/templates');
      setTemplates(response.data.data || []);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    try {
      setLoading(true);
      setResult(null);

      let response;
      
      if (formData.type === 'template') {
        // Send template message
        const parameters = formData.templateParameters 
          ? formData.templateParameters.split(',').map(p => p.trim()) 
          : [];
          
        response = await api.post('/whatsapp/send-template', {
          to: formData.to,
          templateName: formData.templateName,
          templateLanguage: formData.templateLanguage,
          parameters
        });
      } else if (['image', 'document', 'video', 'audio'].includes(formData.type)) {
        // Send media message
        response = await api.post('/whatsapp/send-media', {
          to: formData.to,
          mediaType: formData.type,
          mediaUrl: formData.mediaUrl,
          caption: formData.caption,
          filename: formData.filename
        });
      } else {
        // Send text message
        response = await api.post('/whatsapp/send-message', {
          to: formData.to,
          message: formData.message,
          type: 'text'
        });
      }

      setResult({
        success: true,
        message: 'Message sent successfully!',
        data: response.data.data
      });

    } catch (error) {
      setResult({
        success: false,
        message: error.response?.data?.message || 'Failed to send message',
        error: error.response?.data?.error
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <MessageCircle className="h-8 w-8 text-green-600" />
          <h1 className="text-2xl font-bold text-gray-900">WhatsApp Messaging Test</h1>
        </div>

        {/* Connection Test */}
        <div className="mb-8 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Connection Test</h2>
            <button
              onClick={testConnection}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <TestTube className="h-4 w-4" />
              {loading ? 'Testing...' : 'Test Connection'}
            </button>
          </div>
          
          {connectionStatus && (
            <div className={`p-3 rounded-lg ${connectionStatus.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <p className="font-medium">{connectionStatus.message}</p>
              {connectionStatus.data && (
                <div className="mt-2 text-sm">
                  <p>Phone: {connectionStatus.data.phoneNumber}</p>
                  <p>Status: {connectionStatus.data.status}</p>
                  {connectionStatus.data.verifiedName && (
                    <p>Verified Name: {connectionStatus.data.verifiedName}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Message Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Send Message</h2>
            
            {/* Recipient */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recipient Phone Number
              </label>
              <input
                type="tel"
                name="to"
                value={formData.to}
                onChange={handleInputChange}
                placeholder="+1234567890"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            {/* Message Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Message Type
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="text">Text Message</option>
                <option value="image">Image</option>
                <option value="document">Document</option>
                <option value="video">Video</option>
                <option value="audio">Audio</option>
                <option value="template">Template Message</option>
              </select>
            </div>

            {/* Text Message */}
            {formData.type === 'text' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  rows="4"
                  placeholder="Enter your message..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            )}

            {/* Media Message Fields */}
            {['image', 'document', 'video', 'audio'].includes(formData.type) && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Media URL
                  </label>
                  <input
                    type="url"
                    name="mediaUrl"
                    value={formData.mediaUrl}
                    onChange={handleInputChange}
                    placeholder="https://example.com/media.jpg"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                
                {formData.type !== 'audio' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Caption (Optional)
                    </label>
                    <input
                      type="text"
                      name="caption"
                      value={formData.caption}
                      onChange={handleInputChange}
                      placeholder="Media caption..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                )}
                
                {formData.type === 'document' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Filename (Optional)
                    </label>
                    <input
                      type="text"
                      name="filename"
                      value={formData.filename}
                      onChange={handleInputChange}
                      placeholder="document.pdf"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                )}
              </>
            )}

            {/* Template Message Fields */}
            {formData.type === 'template' && (
              <>
                <div className="flex gap-2">
                  <button
                    onClick={loadTemplates}
                    disabled={loading}
                    className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
                  >
                    Load Templates
                  </button>
                  {templates.length > 0 && (
                    <span className="px-3 py-2 bg-green-100 text-green-800 rounded-lg text-sm">
                      {templates.length} templates loaded
                    </span>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template Name
                  </label>
                  <select
                    name="templateName"
                    value={formData.templateName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">Select a template...</option>
                    {templates.map(template => (
                      <option key={template.id} value={template.name}>
                        {template.name} ({template.status})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template Language
                  </label>
                  <input
                    type="text"
                    name="templateLanguage"
                    value={formData.templateLanguage}
                    onChange={handleInputChange}
                    placeholder="en"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template Parameters (comma-separated)
                  </label>
                  <input
                    type="text"
                    name="templateParameters"
                    value={formData.templateParameters}
                    onChange={handleInputChange}
                    placeholder="param1, param2, param3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </>
            )}

            {/* Send Button */}
            <button
              onClick={sendMessage}
              disabled={loading || !formData.to || (!formData.message && !formData.mediaUrl && !formData.templateName)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </div>

          {/* Result Panel */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Result</h2>
            
            {result && (
              <div className={`p-4 rounded-lg ${result.success ? 'bg-green-100 border border-green-200' : 'bg-red-100 border border-red-200'}`}>
                <div className={`font-medium ${result.success ? 'text-green-800' : 'text-red-800'}`}>
                  {result.message}
                </div>
                
                {result.data && (
                  <div className="mt-3 text-sm text-gray-700">
                    <div className="bg-white p-3 rounded border">
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(result.data, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
                
                {result.error && (
                  <div className="mt-2 text-sm text-red-600">
                    Error: {result.error}
                  </div>
                )}
              </div>
            )}

            {templates.length > 0 && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-3">Available Templates</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {templates.map(template => (
                    <div key={template.id} className="p-2 bg-white rounded border text-sm">
                      <div className="font-medium">{template.name}</div>
                      <div className="text-gray-600">
                        Status: {template.status} | Language: {template.language} | Category: {template.category}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppTest;
