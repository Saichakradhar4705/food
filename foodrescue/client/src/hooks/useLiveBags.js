import { useState, useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export function useLiveBags() {
  const [liveData, setLiveData] = useState({});
  const [connected, setConnected] = useState(false);
  const [lastUpdatedBagId, setLastUpdatedBagId] = useState(null);
  const eventSourceRef = useRef(null);

  // 1. Local Server-Sent Events (SSE) listener (only connects if backend API is live)
  useEffect(() => {
    let es;
    let cancelled = false;

    async function connectSseIfApiAvailable() {
      try {
        const probe = await fetch('/api/health');
        const contentType = probe.headers.get('content-type') || '';
        if (!probe.ok || !contentType.includes('application/json') || cancelled) {
          return;
        }

        es = new EventSource('/api/bags/live');
        eventSourceRef.current = es;

        es.onopen = () => setConnected(true);

        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'init') {
              const map = {};
              data.bags.forEach(b => { map[b.id] = b; });
              setLiveData(map);
            } else if (data.type === 'update' && data.bag) {
              setLiveData(prev => ({
                ...prev,
                [data.bag.id]: { ...(prev[data.bag.id] || {}), ...data.bag },
              }));
              setLastUpdatedBagId(data.bag.id);
            }
          } catch (e) {
            console.error('SSE parse error:', e);
          }
        };

        es.onerror = () => {
          setConnected(false);
        };
      } catch (err) {
        console.warn('SSE probe skipped (serverless mode):', err?.message || err);
      }
    }

    connectSseIfApiAvailable();

    return () => {
      cancelled = true;
      if (es) es.close();
      setConnected(false);
    };
  }, []);

  // 2. Supabase Realtime listener (Postgres changes)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const channel = supabase
      .channel('realtime-bags-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bags' },
        (payload) => {
          if (payload.new) {
            setLiveData(prev => ({
              ...prev,
              [payload.new.id]: {
                ...(prev[payload.new.id] || {}),
                ...payload.new,
                is_limited: payload.new.quantity_remaining <= 2,
                is_sold_out: payload.new.quantity_remaining === 0,
              },
            }));
            setLastUpdatedBagId(payload.new.id);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { liveData, connected, lastUpdatedBagId };
}
