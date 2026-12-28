import React, { useState } from 'react';
import { Bell, CheckCheck, Trash2, Info, CheckCircle, AlertTriangle, XCircle, Clock, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../hooks/useAuth';
import { createNotificationApi } from '../../api/notificationApi';

const Notifications: React.FC = () => {
  const { showToast } = useToast();
  const { user } = useAuth();
  const { notifications, markRead, markAllRead, clearNotification } = useData();
  const canSend = user?.role === 'admin' || user?.role === 'super-admin' || user?.role === 'super_admin';
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendTitle, setSendTitle] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [sendType, setSendType] = useState<'info' | 'success' | 'warning' | 'error'>('info');
  const [sendRole, setSendRole] = useState<'all' | 'student' | 'teacher' | 'admin'>('all');
  const [isSending, setIsSending] = useState(false);

  const handleSendNotification = async () => {
    if (!sendTitle.trim() || !sendMessage.trim()) {
      showToast('Please enter title and message', 'error');
      return;
    }
    setIsSending(true);
    try {
      await createNotificationApi({
        title: sendTitle.trim(),
        message: sendMessage.trim(),
        type: sendType,
        role: sendRole,
      });
      showToast('Notification sent!', 'success');
      setShowSendModal(false);
      setSendTitle('');
      setSendMessage('');
      setSendType('info');
      setSendRole('all');
    } catch (error: any) {
      showToast(error?.response?.data?.message || 'Failed to send notification', 'error');
    } finally {
      setIsSending(false);
    }
  };
  const unreadCount=notifications.filter(n=>!n.read).length;
  const handleMarkAll=async()=>{if(!user?.id)return;try{await markAllRead(user.id);showToast('All notifications marked as read','success');}catch{showToast('Failed to mark all as read','error');}};
  const handleClear=async(id:string)=>{try{await clearNotification(id);showToast('Notification removed','info');}catch{showToast('Failed to remove notification','error');}};
  const handleMarkRead=async(id:string)=>{try{await markRead(id);}catch{showToast('Failed to mark notification as read','error');}};

  const getIcon = (type: string) => {
    const iconClass = "w-5 h-5";
    switch (type) {
      case 'success': return <CheckCircle className={`${iconClass} text-gray-700`} />;
      case 'warning': return <AlertTriangle className={`${iconClass} text-gray-700`} />;
      case 'error': return <XCircle className={`${iconClass} text-gray-700`} />;
      default: return <Info className={`${iconClass} text-gray-700`} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 text-sm mt-1">
            You have {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canSend && (
            <Button onClick={() => setShowSendModal(true)} icon={<Plus className="w-4 h-4" />}>
              Send Notification
            </Button>
          )}
          {unreadCount > 0 && (
            <Button variant="outline" onClick={handleMarkAll} icon={<CheckCheck className="w-4 h-4" />}>
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      <div className="max-w-3xl">
        {notifications.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No notifications yet</p>
            <p className="text-gray-400 text-sm mt-1">We'll notify you when something important happens</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map(notif => {
              const isRead = notif.read;
              return (
                <div
                  key={notif.id}
                  onClick={() => !isRead && handleMarkRead(notif.id)}
                  className={`relative p-4 rounded-xl border transition-all duration-200 group cursor-pointer ${isRead
                      ? 'bg-white border-gray-200 hover:border-gray-300'
                      : 'bg-gray-50 border-gray-300 shadow-sm'
                    }`}
                >
                  {!isRead && (
                    <span className="absolute top-4 right-4 w-1.5 h-1.5 bg-black rounded-full" />
                  )}

                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-full bg-gray-100 shrink-0">
                      {getIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0 pr-8">
                      <h4 className={`text-sm ${isRead ? 'font-medium' : 'font-bold'} text-gray-900`}>
                        {notif.title}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                        {notif.message}
                      </p>
                      <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(notif.createdAt).toLocaleString()}</span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => { e.stopPropagation(); handleClear(notif.id); }}
                      className="absolute bottom-4 right-4 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <Modal isOpen={showSendModal} onClose={() => setShowSendModal(false)} title="Send Notification" size="md">
        <div className="space-y-4">
          <Input
            label="Title"
            placeholder="Notification title"
            value={sendTitle}
            onChange={(e) => setSendTitle(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Message</label>
            <textarea
              className="input-field min-h-[100px]"
              placeholder="Write notification message..."
              value={sendMessage}
              onChange={(e) => setSendMessage(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Type</label>
              <select
                className="input-field"
                value={sendType}
                onChange={(e) => setSendType(e.target.value as any)}
              >
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Target Role</label>
              <select
                className="input-field"
                value={sendRole}
                onChange={(e) => setSendRole(e.target.value as any)}
              >
                <option value="all">All Users</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={handleSendNotification} isLoading={isSending} className="flex-1">
              Send
            </Button>
            <Button variant="secondary" onClick={() => setShowSendModal(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Notifications;