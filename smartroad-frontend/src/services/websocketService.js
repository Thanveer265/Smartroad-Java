import { useEffect, useRef, useState, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { toast } from 'react-toastify';

export function useWebSocket(onNewReport) {
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const clientRef = useRef(null);
  const reconnectTimerRef = useRef(null);

  const connect = useCallback(() => {
    try {
      const client = new Client({
        webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        onConnect: () => {
          setConnected(true);
          toast.success('🔗 Live feed connected', {
            autoClose: 2000,
            theme: 'dark',
          });

          client.subscribe('/topic/reports', (message) => {
            try {
              const report = JSON.parse(message.body);
              setMessages((prev) => [report, ...prev].slice(0, 50));
              if (onNewReport) {
                onNewReport(report);
              }
            } catch (e) {
              console.error('Failed to parse WebSocket message:', e);
            }
          });
        },
        onDisconnect: () => {
          setConnected(false);
        },
        onStompError: (frame) => {
          console.error('STOMP error:', frame.headers?.message);
          setConnected(false);
        },
        onWebSocketClose: () => {
          setConnected(false);
          toast.warn('📡 Live feed disconnected. Reconnecting...', {
            autoClose: 3000,
            theme: 'dark',
          });
        },
      });

      client.activate();
      clientRef.current = client;
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      reconnectTimerRef.current = setTimeout(connect, 5000);
    }
  }, [onNewReport]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [connect]);

  return { connected, messages };
}

export default useWebSocket;
