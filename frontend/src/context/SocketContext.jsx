import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchNotifications,
  pushRealtimeNotification,
  resetNotifications,
} from '../redux/slices/notificationsSlice';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const { token, user } = useSelector((state) => state.auth);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!token || !user) {
      dispatch(resetNotifications());
      return undefined;
    }

    dispatch(fetchNotifications());

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
    const client = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    client.on('notification:new', (notification) => {
      dispatch(pushRealtimeNotification(notification));
      toast.info(`${notification.title}: ${notification.message}`);
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setSocket(null);
    };
  }, [token, user?._id, dispatch]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
