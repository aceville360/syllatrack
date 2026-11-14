import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import parentPocketbase from '@/lib/parentPocketbase';
import { registerParent } from '@/lib/parentApi';

const ParentAuthContext = createContext(null);

export const useParentAuth = () => {
  const context = useContext(ParentAuthContext);
  if (!context) throw new Error('useParentAuth must be used within ParentAuthProvider');
  return context;
};

export const ParentAuthProvider = ({ children }) => {
  const [parent, setParent] = useState(
    parentPocketbase.authStore.isValid ? parentPocketbase.authStore.record : null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      if (!parentPocketbase.authStore.isValid) {
        setLoading(false);
        return;
      }
      try {
        const auth = await parentPocketbase.collection('st_parents').authRefresh();
        setParent(auth.record);
      } catch {
        parentPocketbase.authStore.clear();
        setParent(null);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  const login = useCallback(async (email, password) => {
    const auth = await parentPocketbase.collection('st_parents').authWithPassword(email, password);
    setParent(auth.record);
    return auth.record;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await registerParent(payload);
    return result;
  }, []);

  const logout = useCallback(() => {
    parentPocketbase.authStore.clear();
    setParent(null);
  }, []);

  const updateParent = useCallback((record) => {
    setParent(record);
  }, []);

  return (
    <ParentAuthContext.Provider
      value={{ parent, loading, login, register, logout, updateParent, isAuthenticated: Boolean(parent) }}
    >
      {children}
    </ParentAuthContext.Provider>
  );
};
