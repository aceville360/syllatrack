import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

const hexToHSL = (hex) => {
  if (!hex) return null;
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentSchool, setCurrentSchoolState] = useState(null);
  const [userSchools, setUserSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const applySchoolTheme = (school) => {
    if (!school) return;
    const root = document.documentElement;
    if (school.primary_color) {
      const hsl = hexToHSL(school.primary_color);
      if (hsl) root.style.setProperty('--school-primary', hsl);
    }
    if (school.secondary_color) {
      const hsl = hexToHSL(school.secondary_color);
      if (hsl) root.style.setProperty('--school-secondary', hsl);
    }
  };

  const clearSchoolTheme = () => {
    const root = document.documentElement;
    root.style.removeProperty('--school-primary');
    root.style.removeProperty('--school-secondary');
  };

  const setCurrentSchool = useCallback(async (schoolId) => {
    if (!schoolId || schoolId === 'pending_setup') return null;
    try {
      const school = await pb.collection('st_schools').getOne(schoolId, { $autoCancel: false });
      setCurrentSchoolState(school);
      localStorage.setItem('syllatrack_selected_school', schoolId);
      applySchoolTheme(school);
      return school;
    } catch (err) {
      console.error('Failed to set current school:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem('syllatrack_user');
      const storedSchoolId = localStorage.getItem('syllatrack_selected_school');
      
      if (storedUser && pb.authStore.isValid) {
        try {
          const user = JSON.parse(storedUser);
          setCurrentUser(user);
          
          if (user.school_id && user.school_id !== 'pending_setup') {
            const relatedSchools = await pb.collection('st_schools').getFullList({
              filter: `id = "${user.school_id}" || created_by = "${user.id}"`,
              $autoCancel: false
            });
            setUserSchools(relatedSchools);

            if (storedSchoolId) {
              await setCurrentSchool(storedSchoolId);
            } else if (relatedSchools.length === 1) {
              await setCurrentSchool(relatedSchools[0].id);
            } else {
              await setCurrentSchool(user.school_id);
            }
          }
        } catch (error) {
          console.error('Failed to restore user session:', error);
          logout();
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [setCurrentSchool]);

  const login = async (email, password) => {
    try {
      const authData = await pb.collection('st_users').authWithPassword(email, password, { $autoCancel: false });
      let user = authData.record;
      
      // Auto-assign default school if missing
      if (!user.school_id || user.school_id === 'pending_setup') {
        try {
          let defaultSchool;
          const schools = await pb.collection('st_schools').getFullList({ filter: 'name="Sankara"', $autoCancel: false });
          
          if (schools.length > 0) {
            defaultSchool = schools[0];
          } else if (user.role === 'director') {
            defaultSchool = await pb.collection('st_schools').create({
              name: 'Sankara',
              email: 'admin@sankara.school',
              primary_color: '#3b82f6',
              secondary_color: '#1e40af',
              motto: 'Excellence in Education',
              created_by: user.id
            }, { $autoCancel: false });
          }
          
          if (defaultSchool) {
            user = await pb.collection('st_users').update(user.id, { school_id: defaultSchool.id }, { $autoCancel: false });
            pb.authStore.save(authData.token, user);
          } else {
            console.warn('No school assigned and user lacks permissions to create default school.');
          }
        } catch (err) {
          console.error('Failed to assign default school during login:', err);
        }
      }
      
      let relatedSchools = [];
      if (user.school_id && user.school_id !== 'pending_setup') {
        relatedSchools = await pb.collection('st_schools').getFullList({
          filter: `id = "${user.school_id}" || created_by = "${user.id}"`,
          $autoCancel: false
        });
      }

      if (relatedSchools.length > 1) {
        return { 
          requiresSchoolSelection: true, 
          schools: relatedSchools, 
          tempUser: user,
          tempToken: authData.token
        };
      }

      setCurrentUser(user);
      setUserSchools(relatedSchools);
      localStorage.setItem('syllatrack_user', JSON.stringify(user));
      
      if (relatedSchools.length === 1) {
        await setCurrentSchool(relatedSchools[0].id);
      } else if (user.school_id && user.school_id !== 'pending_setup') {
        await setCurrentSchool(user.school_id);
      }

      return { success: true, user };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message || 'Invalid email or password' };
    }
  };

  // Shared post-authentication flow for non-password sign-ins (OTP, OAuth).
  // Takes a freshly authenticated st_users record and runs the same
  // school-assignment + selection logic as login().
  const completeExternalAuth = async (user) => {
    // Auto-assign default school if missing (mirrors login()).
    if (!user.school_id || user.school_id === 'pending_setup') {
      try {
        let defaultSchool;
        const schools = await pb.collection('st_schools').getFullList({ filter: 'name="Sankara"', $autoCancel: false });
        if (schools.length > 0) {
          defaultSchool = schools[0];
        } else if (user.role === 'director') {
          defaultSchool = await pb.collection('st_schools').create({
            name: 'Sankara',
            email: 'admin@sankara.school',
            primary_color: '#3b82f6',
            secondary_color: '#1e40af',
            motto: 'Excellence in Education',
            created_by: user.id
          }, { $autoCancel: false });
        }
        if (defaultSchool) {
          user = await pb.collection('st_users').update(user.id, { school_id: defaultSchool.id }, { $autoCancel: false });
          pb.authStore.save(pb.authStore.token, user);
        }
      } catch (err) {
        console.error('Failed to assign default school during external auth:', err);
      }
    }

    let relatedSchools = [];
    if (user.school_id && user.school_id !== 'pending_setup') {
      relatedSchools = await pb.collection('st_schools').getFullList({
        filter: `id = "${user.school_id}" || created_by = "${user.id}"`,
        $autoCancel: false
      });
    }

    if (relatedSchools.length > 1) {
      return {
        requiresSchoolSelection: true,
        schools: relatedSchools,
        tempUser: user,
        tempToken: pb.authStore.token
      };
    }

    setCurrentUser(user);
    setUserSchools(relatedSchools);
    localStorage.setItem('syllatrack_user', JSON.stringify(user));
    if (relatedSchools.length === 1) {
      await setCurrentSchool(relatedSchools[0].id);
    } else if (user.school_id && user.school_id !== 'pending_setup') {
      await setCurrentSchool(user.school_id);
    }
    return { success: true, user };
  };

  const requestEmailOtp = async (email) => {
    const { otpId } = await pb.collection('st_users').requestOTP(email, { $autoCancel: false });
    return otpId;
  };

  const loginWithOtp = async (otpId, code) => {
    const authData = await pb.collection('st_users').authWithOTP(otpId, code, { $autoCancel: false });
    pb.authStore.save(authData.token, authData.record);
    return completeExternalAuth(authData.record);
  };

  const loginWithOAuth = async (provider) => {
    const authData = await pb.collection('st_users').authWithOAuth2({ provider });
    pb.authStore.save(authData.token, authData.record);
    return completeExternalAuth(authData.record);
  };

  const requestPasswordReset = async (email) => {
    await pb.collection('st_users').requestPasswordReset(email, { $autoCancel: false });
  };

  const confirmPasswordReset = async (token, password, passwordConfirm) => {
    await pb.collection('st_users').confirmPasswordReset(token, password, passwordConfirm, {
      $autoCancel: false,
    });
  };

  const refreshCurrentUser = async () => {
    const authData = await pb.collection('st_users').authRefresh({ $autoCancel: false });
    pb.authStore.save(authData.token, authData.record);
    setCurrentUser(authData.record);
    localStorage.setItem('syllatrack_user', JSON.stringify(authData.record));
    return authData.record;
  };

  const finalizeLogin = async (user, token, schoolId) => {
    pb.authStore.save(token, user);
    setCurrentUser(user);
    localStorage.setItem('syllatrack_user', JSON.stringify(user));
    await setCurrentSchool(schoolId);
    
    const relatedSchools = await pb.collection('st_schools').getFullList({
      filter: `id = "${user.school_id}" || created_by = "${user.id}"`,
      $autoCancel: false
    });
    setUserSchools(relatedSchools);
    
    return { success: true };
  };

  const logout = () => {
    pb.authStore.clear();
    setCurrentUser(null);
    setCurrentSchoolState(null);
    setUserSchools([]);
    clearSchoolTheme();
    localStorage.removeItem('syllatrack_user');
    localStorage.removeItem('syllatrack_selected_school');
    navigate('/');
  };

  const value = {
    currentUser,
    currentSchool,
    userSchools,
    setCurrentSchool,
    schoolId: currentSchool?.id || currentUser?.school_id || null,
    login,
    completeExternalAuth,
    finalizeLogin,
    requestEmailOtp,
    loginWithOtp,
    loginWithOAuth,
    requestPasswordReset,
    confirmPasswordReset,
    refreshCurrentUser,
    logout,
    loading,
    isAuthenticated: !!currentUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};