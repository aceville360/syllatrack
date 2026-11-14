import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useParentAuth } from '@/contexts/ParentAuthContext';

const ParentProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useParentAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/parent/login" replace state={{ from: location.pathname }} />;
  }

  return children;
};

export default ParentProtectedRoute;
