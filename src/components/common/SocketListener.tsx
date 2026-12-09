import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { onSocketReady } from '../../services/socketService';
import { createEventDeduper } from '../../services/realtimeDedup';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import type { Socket } from 'socket.io-client';

const SocketListener = () => {
  const { showToast } = useToast();
  const { user } = useAuth();
  const location = useLocation();
  const path = useRef(location.pathname);
  path.current = location.pathname;
  useEffect(() => {
    if (!user?.id) return;
    const accept = createEventDeduper();
    let attached: Socket | null = null;
    const onMessage = (data: {eventId?:string;kind?:string;senderId?:string}) => {
      if (!['new','reply'].includes(data?.kind || '') || !data?.eventId || data.senderId===user.id || !accept(data.eventId) || path.current.includes('/messages')) return;
      showToast(data.kind==='reply'?'New message reply':'New message received','info');
    };
    const onNotification = (data: {eventId?:string;senderId?:string}) => {
      if (!data?.eventId || data.senderId===user.id || !accept('notification:'+data.eventId) || path.current.includes('/notifications')) return;
      showToast('New notification received','info');
    };
    const detach=()=>{attached?.off('message:changed',onMessage);attached?.off('notification:new',onNotification);};
    const cancel=onSocketReady(s=>{detach();attached=s;s.on('message:changed',onMessage);s.on('notification:new',onNotification);});
    return ()=>{cancel();detach();};
  },[user?.id,showToast]);
  return null;
};
export default SocketListener;
