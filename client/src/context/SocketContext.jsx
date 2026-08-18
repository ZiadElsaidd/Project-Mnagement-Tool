import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [liveNotifications, setLiveNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Initialize socket connection
    const socketInstance = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  useEffect(() => {
    if (socket && user) {
      // Join user's personal notification room
      socket.emit('join_user', user.id);

      const handleNotification = (notif) => {
        setLiveNotifications((prev) => [
          {
            id: 'live-' + Date.now(),
            title: notif.title,
            message: notif.message,
            createdAt: new Date().toISOString(),
            isRead: false
          },
          ...prev
        ]);
        setUnreadCount((count) => count + 1);

        // Subtle browser sound or banner could be triggered here
      };

      socket.on('notification', handleNotification);

      return () => {
        socket.off('notification', handleNotification);
      };
    }
  }, [socket, user]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        liveNotifications,
        setLiveNotifications,
        unreadCount,
        setUnreadCount
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
