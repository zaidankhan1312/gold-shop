// src/hooks/useLivePrices.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { createLivePriceStream } from '../services/superAdminApi';

const RECONNECT_DELAY_MS = 5_000;
const MAX_RECONNECTS     = 10;

export function useLivePrices() {
  const [prices,      setPrices]      = useState(null);
  const [connected,   setConnected]   = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error,       setError]       = useState(null);

  const esRef           = useRef(null);
  const reconnectCount  = useRef(0);
  const reconnectTimer  = useRef(null);
  const unmounted       = useRef(false);

  const connect = useCallback(() => {
    if (unmounted.current) return;
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    const es = createLivePriceStream();
    esRef.current = es;

    es.onopen = () => {
      if (unmounted.current) return;
      console.log('✅ SSE onopen fired — readyState:', es.readyState);
      setConnected(true);
      setError(null);
      reconnectCount.current = 0;
    };

    es.onmessage = (event) => {
      if (unmounted.current) return;
      // Set connected=true here too — onopen is unreliable in some browsers
      // If a message arrives we are definitely connected
      setConnected(true);
      reconnectCount.current = 0;
      try {
        const data = JSON.parse(event.data);
        if (data.error) {
          setError(data.error);
          return;
        }
        setPrices(data);
        setLastUpdated(new Date());
        setError(null);
      } catch (e) {
        console.error('SSE parse error:', e);
      }
    };

    es.onerror = (event) => {
      if (unmounted.current) return;
      console.error('❌ SSE error — readyState:', es.readyState);
      setConnected(false);
      es.close();
      esRef.current = null;

      if (reconnectCount.current < MAX_RECONNECTS) {
        reconnectCount.current += 1;
        const delay = RECONNECT_DELAY_MS * Math.min(reconnectCount.current, 4);
        reconnectTimer.current = setTimeout(connect, delay);
      } else {
        setError('Live feed disconnected. Refresh the page to reconnect.');
      }
    };
  }, []);

  useEffect(() => {
    unmounted.current = false;
    connect();
    return () => {
      unmounted.current = true;
      clearTimeout(reconnectTimer.current);
      esRef.current?.close();
    };
  }, [connect]);

  return { prices, connected, lastUpdated, error };
}