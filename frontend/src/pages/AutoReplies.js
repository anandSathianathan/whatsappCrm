import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Bot, 
  Edit2, 
  Trash2, 
  Power, 
  Clock, 
  MessageSquare,
  KeyRound,
  Users,
  AlertCircle
} from 'lucide-react';
import { autoReplyAPI } from '../utils/api';
import toast from 'react-hot-toast';

const AutoReplies = () => {
  const [autoReplies, setAutoReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingReply, setEditingReply] = useState(null);

  useEffect(() => {
    fetchAutoReplies();
  }, []);

  const fetchAutoReplies = async () => {
    try {
      const response = await autoReplyAPI.getAutoReplies();
      setAutoReplies(response.data.autoReplies);
    } catch (error) {
      toast.error('Failed to fetch auto-replies');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReply = () => {
    setEditingReply(null);
    setShowModal(true);
  };

  const handleEditReply = (reply) => {
    setEditingReply(reply);
    setShowModal(true);
  };

  const handleDeleteReply = async (id) => {
    if (!window.confirm('Are you sure you want to delete this auto-reply?')) {
      return;
    }

    try {
      await autoReplyAPI.deleteAutoReply(id);
      setAutoReplies(autoReplies.filter(reply => reply._id !== id));
      toast.success('Auto-reply deleted successfully');
    } catch (error) {
      toast.error('Failed to delete auto-reply');
    }
  };

  const handleToggleReply = async (id) => {
    try {
      const response = await autoReplyAPI.toggleAutoReply(id);
      setAutoReplies(autoReplies.map(reply => 
        reply._id === id ? response.data.autoReply : reply
      ));
      toast.success(response.data.message);
    } catch (error) {
      toast.error('Failed to toggle auto-reply status');
    }
  };

  const getTriggerIcon = (type) => {
    switch (type) {
      case 'first-message':
        return <Users className="h-4 w-4" />;
      case 'keyword':
        return <KeyRound className="h-4 w-4" />;
      case 'off_hours':
        return <Clock className="h-4 w-4" />;
      case 'fallback':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  const getTriggerDescription = (reply) => {
    switch (reply.trigger) {
      case 'first-message':
        return 'Sent to new contacts on their first message';
      case 'keyword':
        return `Keywords: ${reply.triggerCondition.keywords?.join(', ') || 'None'}`;
      case 'off_hours':
        return `Off hours: ${reply.triggerCondition.offHoursStart || '18:00'} - ${reply.triggerCondition.offHoursEnd || '09:00'}`;
      case 'fallback':
        return 'Default response when no other rules match';
      default:
        return 'Unknown trigger type';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Auto-Replies</h1>
          <p className="text-gray-600">Automate responses to common customer queries</p>
        </div>
        <button
          onClick={handleCreateReply}
          className="btn-primary"
        >
          <Plus className="h-5 w-5 mr-2" />
          Create Auto-Reply
        </button>
      </div>

      {/* Auto-reply types info */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">First Message</h3>
              <p className="text-sm text-gray-600">Welcome new contacts</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <KeyRound className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Keywords</h3>
              <p className="text-sm text-gray-600">Respond to specific words</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Clock className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Off Hours</h3>
              <p className="text-sm text-gray-600">Handle after-hours queries</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Fallback</h3>
              <p className="text-sm text-gray-600">Default responses</p>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-replies list */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Your Auto-Replies</h2>
        </div>

        {autoReplies.length === 0 ? (
          <div className="p-6 text-center">
            <Bot className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No auto-replies</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by creating your first auto-reply rule.
            </p>
            <div className="mt-6">
              <button
                onClick={handleCreateReply}
                className="btn-primary"
              >
                <Plus className="h-5 w-5 mr-2" />
                Create Auto-Reply
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {autoReplies.map((reply) => (
              <div key={reply._id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        reply.isActive ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        {getTriggerIcon(reply.trigger)}
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">
                          {reply.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {getTriggerDescription(reply)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">Response:</p>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-sm text-gray-900">{reply.response}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center space-x-4 text-sm text-gray-500">
                      <span>Priority: {reply.priority}</span>
                      <span>Used: {reply.usageCount} times</span>
                      {reply.lastUsedAt && (
                        <span>
                          Last used: {new Date(reply.lastUsedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 ml-6">
                    <button
                      onClick={() => handleToggleReply(reply._id)}
                      className={`p-2 rounded-md ${
                        reply.isActive
                          ? 'text-green-600 hover:bg-green-50'
                          : 'text-gray-400 hover:bg-gray-50'
                      }`}
                      title={reply.isActive ? 'Deactivate' : 'Activate'}
                    >
                      <Power className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleEditReply(reply)}
                      className="p-2 rounded-md text-gray-600 hover:bg-gray-50"
                      title="Edit"
                    >
                      <Edit2 className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteReply(reply._id)}
                      className="p-2 rounded-md text-red-600 hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal for creating/editing auto-replies */}
      {showModal && (
        <AutoReplyModal
          reply={editingReply}
          onClose={() => setShowModal(false)}
          onSave={(savedReply) => {
            if (editingReply) {
              setAutoReplies(autoReplies.map(r => r._id === savedReply._id ? savedReply : r));
            } else {
              setAutoReplies([...autoReplies, savedReply]);
            }
            setShowModal(false);
          }}
        />
      )}
    </div>
  );
};

const AutoReplyModal = ({ reply, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: reply?.name || '',
    triggerType: reply?.triggerType || 'first-message',
    response: reply?.response || '',
    priority: reply?.priority || 1,
    keywords: reply?.triggerCondition?.keywords?.join(', ') || '',
    offHoursStart: reply?.triggerCondition?.offHoursStart || '18:00',
    offHoursEnd: reply?.triggerCondition?.offHoursEnd || '09:00',
    onlyNewLeads: reply?.conditions?.onlyNewLeads || false,
    maxUsesPerLead: reply?.conditions?.maxUsesPerLead || '',
    delaySeconds: reply?.conditions?.delaySeconds || 0,
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const submitData = {
        name: formData.name,
        triggerType: formData.triggerType,
        response: formData.response,
        priority: parseInt(formData.priority),
        triggerCondition: {},
        conditions: {
          onlyNewLeads: formData.onlyNewLeads,
          maxUsesPerLead: formData.maxUsesPerLead ? parseInt(formData.maxUsesPerLead) : null,
          delaySeconds: parseInt(formData.delaySeconds),
        },
      };

      // Add trigger-specific conditions
      if (formData.triggerType === 'keyword') {
        submitData.triggerCondition.keywords = formData.keywords
          .split(',')
          .map(k => k.trim())
          .filter(k => k.length > 0);
      } else if (formData.triggerType === 'off_hours') {
        submitData.triggerCondition.offHoursStart = formData.offHoursStart;
        submitData.triggerCondition.offHoursEnd = formData.offHoursEnd;
        submitData.triggerCondition.timezone = 'Asia/Kolkata';
      }

      let response;
      if (reply) {
        response = await autoReplyAPI.updateAutoReply(reply._id, submitData);
        toast.success('Auto-reply updated successfully');
      } else {
        response = await autoReplyAPI.createAutoReply(submitData);
        toast.success('Auto-reply created successfully');
      }

      onSave(response.data.autoReply);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save auto-reply');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" onClick={onClose}>
          <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
        </div>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-6 pt-6 pb-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {reply ? 'Edit Auto-Reply' : 'Create Auto-Reply'}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="label">Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="input"
                    placeholder="Welcome Message"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label className="label">Trigger Type</label>
                  <select
                    name="triggerType"
                    className="input"
                    value={formData.triggerType}
                    onChange={handleChange}
                  >
                    <option value="first-message">First Message</option>
                    <option value="keyword">Keyword Match</option>
                    <option value="off_hours">Off Hours</option>
                    <option value="fallback">Fallback</option>
                  </select>
                </div>

                {formData.triggerType === 'keyword' && (
                  <div>
                    <label className="label">Keywords (comma-separated)</label>
                    <input
                      type="text"
                      name="keywords"
                      className="input"
                      placeholder="location, address, where"
                      value={formData.keywords}
                      onChange={handleChange}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Enter keywords separated by commas
                    </p>
                  </div>
                )}

                {formData.triggerType === 'off_hours' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Start Time</label>
                      <input
                        type="time"
                        name="offHoursStart"
                        className="input"
                        value={formData.offHoursStart}
                        onChange={handleChange}
                      />
                    </div>
                    <div>
                      <label className="label">End Time</label>
                      <input
                        type="time"
                        name="offHoursEnd"
                        className="input"
                        value={formData.offHoursEnd}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="label">Response Message</label>
                  <textarea
                    name="response"
                    required
                    rows={3}
                    className="input"
                    placeholder="Thank you for contacting us! We'll get back to you soon."
                    value={formData.response}
                    onChange={handleChange}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Priority (1-10)</label>
                    <input
                      type="number"
                      name="priority"
                      min="1"
                      max="10"
                      className="input"
                      value={formData.priority}
                      onChange={handleChange}
                    />
                  </div>
                  <div>
                    <label className="label">Delay (seconds)</label>
                    <input
                      type="number"
                      name="delaySeconds"
                      min="0"
                      max="300"
                      className="input"
                      value={formData.delaySeconds}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="onlyNewLeads"
                      id="onlyNewLeads"
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      checked={formData.onlyNewLeads}
                      onChange={handleChange}
                    />
                    <label htmlFor="onlyNewLeads" className="ml-2 text-sm text-gray-900">
                      Only for new leads
                    </label>
                  </div>

                  <div>
                    <label className="label">Max uses per lead (optional)</label>
                    <input
                      type="number"
                      name="maxUsesPerLead"
                      min="1"
                      className="input"
                      placeholder="Leave empty for unlimited"
                      value={formData.maxUsesPerLead}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 px-6 py-3 flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary disabled:opacity-50"
              >
                {saving ? (
                  <div className="flex items-center">
                    <div className="spinner mr-2"></div>
                    Saving...
                  </div>
                ) : (
                  reply ? 'Update' : 'Create'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AutoReplies;
