import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';

// Loads GET `path` for the signed-in user; returns { data, error, loading, reload }.
export default function useApiData(path, initial = null) {
  const { currentUser } = useAuth();
  const [state, setState] = useState({ data: initial, error: null, loading: true });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api(currentUser, 'get', path);
      setState({ data, error: null, loading: false });
    } catch (error) {
      setState((s) => ({ ...s, error: error.message, loading: false }));
    }
  }, [currentUser, path]);

  useEffect(() => {
    if (currentUser) load();
  }, [currentUser, load]);

  return { ...state, reload: load, setData: (data) => setState((s) => ({ ...s, data })) };
}
