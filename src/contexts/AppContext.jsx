import React, { createContext, useContext, useState, useEffect } from 'react';
import { useProfile } from '../hooks/useProfile';

const AppContext = createContext();

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const { profile } = useProfile();
  const [aiTools, setAiTools] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [internships, setInternships] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch data from database
  const fetchUpdates = async () => {
    try {
      const API_BASE = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE || 'http://localhost:4000');
      const response = await fetch(`${API_BASE}/api/updates`);

      if (response.ok) {
        const data = await response.json();
        setAiTools(data.aiTools || []);
        setJobs(data.jobs || []);
        setInternships(data.internships || []);
        setScholarships(data.scholarships || []);
      }
    } catch (error) {
      console.error('Error fetching updates:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    if (!profile?.user_id) return;

    try {
      const API_BASE = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE || 'http://localhost:4000');
      const response = await fetch(`${API_BASE}/api/notifications?userId=${profile.user_id}`);

      if (response.ok) {
        const data = await response.json();
        // Combine API notifications with static notifications
        const apiNotifications = data.notifications || [];
        const staticNotifications = getStaticNotifications();
        setNotifications([...staticNotifications, ...apiNotifications]);
      } else {
        // If API fails, use only static notifications
        const staticNotifications = getStaticNotifications();
        setNotifications(staticNotifications);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      // Fallback to static notifications
      const staticNotifications = getStaticNotifications();
      setNotifications(staticNotifications);
    }
  };

  // Static notifications for colleges, GATE, and NEAT exams
  const getStaticNotifications = () => {
    return [
      {
        id: 'college-admissions-2025',
        title: 'College Admissions 2025',
        message: 'Applications are now open for undergraduate admissions in various government colleges across Jammu & Kashmir. Last date to apply: December 31, 2025.',
        read: false,
        created_at: new Date('2025-09-15').toISOString(),
        type: 'college'
      },
      {
        id: 'gate-exam-2026',
        title: 'GATE 2026 Registration Open',
        message: 'Graduate Aptitude Test in Engineering (GATE) 2026 registration has started. Exam dates: February 7-8, 2026 and February 14-15, 2026.',
        read: false,
        created_at: new Date('2025-09-10').toISOString(),
        type: 'exam'
      },
      {
        id: 'neat-exam-2025',
        title: 'NEAT 2025 Results',
        message: 'National Eligibility cum Entrance Test (NEAT) 2025 results have been declared. Check your results on the official website.',
        read: false,
        created_at: new Date('2025-09-05').toISOString(),
        type: 'exam'
      },
      {
        id: 'jk-govt-colleges-info-2025',
        title: 'Government Colleges in J&K 2025',
        message: '148 government colleges are now available on our platform. Explore college details, courses, and admission information for 2025.',
        read: false,
        created_at: new Date('2025-08-20').toISOString(),
        type: 'college'
      },
      {
        id: 'scholarship-opportunities-2025',
        title: 'Scholarship Opportunities 2025',
        message: 'Multiple scholarship programs are available for meritorious students in 2025. Apply before the deadline approaches.',
        read: false,
        created_at: new Date('2025-08-15').toISOString(),
        type: 'scholarship'
      },
      {
        id: 'ai-career-workshop-2025',
        title: 'AI Career Development Workshop 2025',
        message: 'Join our free AI career workshop on December 15, 2025. Learn about AI job opportunities and skill development.',
        read: false,
        created_at: new Date('2025-11-01').toISOString(),
        type: 'exam'
      },
      {
        id: 'internship-drive-2025',
        title: 'Tech Internship Drive 2025',
        message: 'Major tech companies are conducting internship drives. Register now for opportunities at Google, Microsoft, and Amazon.',
        read: false,
        created_at: new Date('2025-10-15').toISOString(),
        type: 'exam'
      }
    ];
  };

  // Load data on mount and when profile changes
  useEffect(() => {
    fetchUpdates();
  }, []);

  useEffect(() => {
    if (profile?.user_id) {
      fetchNotifications();
    }
  }, [profile?.user_id]);

  // Poll for updates every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUpdates();
      if (profile?.user_id) {
        fetchNotifications();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [profile?.user_id]);

  const addEntry = async (category, entry) => {
    // Use profile user_id if available, otherwise use a test user ID for development
    const userId = profile?.user_id || 'test-user-dev';

    // In development mode, skip API call and go straight to local state
    if (import.meta.env.DEV) {
      console.log('Development mode: Adding entry to local state');

      const newEntry = {
        id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        created_at: new Date().toISOString(),
        ...entry
      };

      // Add to appropriate local state array
      switch (category) {
        case 'aiTools':
          setAiTools(prev => [...prev, newEntry]);
          break;
        case 'jobs':
          setJobs(prev => [...prev, newEntry]);
          break;
        case 'internships':
          setInternships(prev => [...prev, newEntry]);
          break;
        case 'scholarships':
          setScholarships(prev => [...prev, newEntry]);
          break;
        default:
          console.warn('Unknown category:', category);
          return false;
      }

      return true;
    }

    // Production mode: Try API call first, then fallback to local state
    try {
      const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
      const response = await fetch(`${API_BASE}/api/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category,
          userId,
          ...entry
        })
      });

      if (response.ok) {
        console.log('Entry added successfully');
        // Refresh data after adding
        await fetchUpdates();
        if (profile?.user_id) {
          await fetchNotifications();
        }
        return true;
      } else {
        console.error('Failed to add entry:', response.status, response.statusText);
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error('API call failed');
      }
    } catch (error) {
      console.error('Error adding entry:', error);
      // Fallback: Add entry to local state when API fails
      console.log('Adding entry to local state as fallback');

      const newEntry = {
        id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        created_at: new Date().toISOString(),
        ...entry
      };

      // Add to appropriate local state array
      switch (category) {
        case 'aiTools':
          setAiTools(prev => [...prev, newEntry]);
          break;
        case 'jobs':
          setJobs(prev => [...prev, newEntry]);
          break;
        case 'internships':
          setInternships(prev => [...prev, newEntry]);
          break;
        case 'scholarships':
          setScholarships(prev => [...prev, newEntry]);
          break;
        default:
          console.warn('Unknown category:', category);
          return false;
      }

      return true;
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      const API_BASE = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE || 'http://localhost:4000');
      await fetch(`${API_BASE}/api/notifications/${notificationId}/read`, {
        method: 'PUT'
      });

      // Update local state
      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId ? { ...notif, read: true } : notif
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const getCategoryData = (category) => {
    switch (category) {
      case 'aiTools':
        return aiTools;
      case 'jobs':
        return jobs;
      case 'internships':
        return internships;
      case 'scholarships':
        return scholarships;
      default:
        return [];
    }
  };

  const getCategoryCount = (category) => {
    return getCategoryData(category).length;
  };

  const getUnreadNotificationsCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const value = {
    aiTools,
    jobs,
    internships,
    scholarships,
    notifications,
    loading,
    addEntry,
    getCategoryData,
    getCategoryCount,
    getUnreadNotificationsCount,
    markNotificationAsRead,
    refreshData: fetchUpdates
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};