import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

axios.defaults.withCredentials = true;
if (import.meta.env.VITE_API_URL) {
  axios.defaults.baseURL = import.meta.env.VITE_API_URL;
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({
    settings: {
      brandName: 'PDI 360 points',
      tagline: 'Your Car PDI Expert — Precision Pre-Delivery & Used Car Inspection',
      supportEmail: 'carinspection360points@gmail.com',
      supportPhone: '+91 97113 12556',
      whatsappNumber: '919711312556',
      headquartersAddress: '1, Najafgarh Extension, Najafgarh, Delhi, 110043',
      locations: [
        'Delhi', 'Gurugram', 'Noida', 'Greater Noida', 'Ghaziabad', 'Faridabad',
        'Rohtak', 'Hisar', 'Rewari', 'Ballabhgarh', 'Hodal', 'Palwal',
        'Karnal', 'Sonipat', 'Panipat', 'Jaipur', 'Chandigarh', 'Meerut',
        'Mumbai - Virar', 'Mumbai - Vasai', 'Mumbai - Mira Road', 'Mumbai - Borivali',
        'Mumbai - Andheri', 'Mumbai - Bandra', 'Mumbai - Dadar', 'Mumbai Central',
        'Mumbai - Ghatkopar', 'Mumbai - Muland', 'Mumbai - CSMT',
        'Satna', 'Indore', 'Dewas', 'Jabalpur', 'Khandwa', 'Gwalior', 'Ujjain',
        'Other / Outstation',
      ],
      vehicleBrands: ['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Toyota', 'Kia', 'Honda', 'BMW', 'Mercedes-Benz'],
      faqs: [],
      testimonials: [],
    },
    packages: [],
    categories: [],
    coupons: [],
  });

  const refreshConfig = useCallback(async () => {
    try {
      const res = await axios.get('/api/public/config');
      if (res.data) {
        setConfig((prev) => ({
          settings: res.data.settings || prev.settings,
          packages: res.data.packages || [],
          categories: res.data.categories || [],
          coupons: res.data.coupons || [],
        }));
      }
    } catch (_) {
      // ignore initial config failure
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await axios.get('/api/auth/me');
      setUser(res.data.user || null);
    } catch (_) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshConfig();
  }, [refreshUser, refreshConfig]);

  const login = async (credentials) => {
    const res = await axios.post('/api/auth/login', credentials);
    setUser(res.data.user);
    return res.data.user;
  };

  const signup = async (payload) => {
    const res = await axios.post('/api/auth/signup', payload);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await axios.post('/api/auth/logout');
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        config,
        refreshConfig,
        refreshUser,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
