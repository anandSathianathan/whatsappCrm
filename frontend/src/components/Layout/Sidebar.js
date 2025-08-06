import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  MessageSquare, 
  Bot, 
  Settings, 
  CreditCard,
  X,
  MessageCircle,
  TestTube
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Leads', href: '/leads', icon: Users },
  { name: 'Messages', href: '/messages', icon: MessageSquare },
  { name: 'Auto-Replies', href: '/auto-replies', icon: Bot },
  { name: 'WhatsApp Test', href: '/whatsapp-test', icon: TestTube },
  { name: 'Subscription', href: '/subscription', icon: CreditCard },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const Sidebar = ({ sidebarOpen, setSidebarOpen }) => {
  const location = useLocation();
  const { user, subscription } = useAuth();

  const isActive = (href) => location.pathname === href;

  return (
    <>
      {/* Mobile sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-gray-800 to-gray-900 shadow-lg transform transition-transform duration-300 ease-in-out lg:hidden ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <MessageCircle className="h-8 w-8 text-green-400" />
            <span className="text-xl font-bold text-white">WhatsApp CRM</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <SidebarContent isActive={isActive} user={user} subscription={subscription} />
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 lg:block lg:w-64 lg:bg-gradient-to-b lg:from-gray-800 lg:to-gray-900 lg:shadow-lg">
        <div className="flex items-center h-16 px-4 border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <MessageCircle className="h-8 w-8 text-green-400" />
            <span className="text-xl font-bold text-white">WhatsApp CRM</span>
          </div>
        </div>
        <SidebarContent isActive={isActive} user={user} subscription={subscription} />
      </div>
    </>
  );
};

const SidebarContent = ({ isActive, user, subscription }) => {
  return (
    <div className="flex flex-col h-full">
      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`sidebar-item ${isActive(item.href) ? 'active' : ''}`}
            >
              <Icon className="h-5 w-5 mr-3" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User info and subscription status */}
      <div className="p-4 border-t border-gray-700">
        {/* Subscription status */}
        {subscription && (
          <div className="mb-4 p-3 bg-gray-700 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-white">
                {subscription.planType === 'trial' ? 'Free Trial' : 
                 subscription.planType === 'monthly' ? 'Monthly Plan' : 'Yearly Plan'}
              </span>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${subscription.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {subscription.status}
              </span>
            </div>
            {subscription.daysRemaining > 0 && (
              <p className="text-xs text-gray-300">
                {subscription.daysRemaining} days remaining
              </p>
            )}
          </div>
        )}

        {/* User info */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-white">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {user?.name}
            </p>
            <p className="text-xs text-gray-300 truncate">
              {user?.email}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
