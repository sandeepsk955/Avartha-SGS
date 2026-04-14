import axios from 'axios';
// const API_URL = 'http://127.0.0.1:5000';
const API_URL = 'http://127.0.0.1:8000';
// const API_URL = 'https://avartab.techoptima.ai';

const api = axios.create({
  baseURL: API_URL,
});

console.log("🔍 Axios Base URL in use:", api.defaults.baseURL);

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// api.js - Update error interceptor

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const message = error.response?.data?.detail;
      
      // Show different message for multi-device login
      if (message?.includes('another device')) {
        alert('You have been logged in from another device. Please login again.');
      }
      
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    // 🆕 Handle account lock (403)
    if (error.response?.status === 403) {
      const detail = error.response?.data?.detail;
      if (detail?.locked_until) {
        // Account is locked
        alert(`Account locked. ${detail.message}`);
      }
    }
    return Promise.reject(error);
  }
);

// Authentication
export const authAPI = {
  login: (email, password) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);
    return api.post('/auth/login', formData);
  },
  register: (data) => api.post('/auth/register', data),
  getClients: () => api.get('/auth/clients'),

  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  update: (id, data) => api.put(`/auth/users/${id}`, data),
  delete: (id) => api.delete(`/auth/users/${id}`),
  // 🆕 ADD THIS: Logout endpoint
  logout: () => api.post('/auth/logout'),
};

// Projects
export const projectsAPI = {
  
  // getAll: () => api.get('/projects'),
  getAll: (params = {}) => api.get('/projects', { params }),

  getOne: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  getReport: (id) => api.get(`/projects/${id}/report`),

  // New method to get projects for calendar display
  getForCalendar: (params = {}) => api.get('/projects/calendar', { params }),

};

// Users API (convenience wrapper)
export const usersAPI = {
  getAll: (params = {}) => api.get('/auth/users', { params }),
  getOne: (id) => api.get(`/auth/users/${id}`),
};



export const clientAPI = {
  // Dashboard Overview
  getDashboard: () => api.get("/client/dashboard"),

  // Projects linked to client
  getProjects: () => api.get("/client/projects"),

  // Sprints for a client (optional project filter)
  getSprints: (projectId) =>
    api.get(`/client/sprints${projectId ? `?project_id=${projectId}` : ""}`),
  // Feedback management
  getFeedbacks: () => api.get("/client/feedback"),
  createFeedback: (data) => api.post("/client/feedback", data),
  getAll: () => api.get("/client/all-feedbacks"), // Admin / PO only

};



// Tasks API - Updated for new workflow
export const tasksAPI = {
  getAll: (params = {}) => {
    // Convert params object to query string
    const queryParams = new URLSearchParams();
    Object.keys(params).forEach(key => {
      if (params[key] !== null && params[key] !== undefined) {
        queryParams.append(key, params[key]);
      }
    });
    return api.get(`/tasks?${queryParams.toString()}`);
  },
  getOne: (id) => api.get(`/tasks/${id}`),
  getMyTasks: () => api.get('/tasks/my-tasks'),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
  getComments: (id) => api.get(`/tasks/${id}/comments`),
  addComment: (id, data) => api.post(`/tasks/${id}/comments`, data),
  assign: (taskId, userId) => api.put(`/tasks/${taskId}/assign/${userId}`),
  getByUserStory: (storyId, sprintId = null) => {
    const params = sprintId ? `?sprint_id=${sprintId}` : '';
    return api.get(`/tasks/by-user-story/${storyId}${params}`);
  },
};

// // Sprints
// export const sprintsAPI = {
//   getAll: (params) => api.get('/sprints', { params }),
//   getOne: (id) => api.get(`/sprints/${id}`),
//   create: (data) => api.post('/sprints', data),
//   updateBugInSprint: (sprintId, bugId, data) => 
//     api.patch(`/sprints/${sprintId}/bugs/${bugId}/board-status`, data),
//   update: (id, data) => api.put(`/sprints/${id}`, data),
//   delete: (id) => api.delete(`/sprints/${id}`),
//   getTasks: (id) => api.get(`/sprints/${id}/tasks`),
//   getBugs: (id) => api.get(`/sprints/${id}/bugs`),
//   getStats: (id) => api.get(`/sprints/${id}/stats`),
//   start: (id) => api.post(`/sprints/${id}/start`),
//   complete: (id) => api.post(`/sprints/${id}/complete`),
  
// };

// // Sprints
// export const sprintsAPI = {
//   getAll: (params) => api.get('/sprints', { params }),
//   getOne: (id) => api.get(`/sprints/${id}`),
//   create: (data) => api.post('/sprints', data),
//   updateBugInSprint: (sprintId, bugId, data) =>
//     api.patch(`/sprints/${sprintId}/bugs/${bugId}/board-status`, data),
//   update: (id, data) => api.put(`/sprints/${id}`, data),
//   delete: (id) => api.delete(`/sprints/${id}`),
//   getTasks: (id, params = {}) => api.get(`/sprints/${id}/tasks`, { params }),
//   getBugs: (id, params = {}) => api.get(`/sprints/${id}/bugs`, { params }),
//   getStats: (id) => api.get(`/sprints/${id}/stats`),
//   start: (id) => api.post(`/sprints/${id}/start`),
//   complete: (id) => api.post(`/sprints/${id}/complete`),
// };

// Sprints
export const sprintsAPI = {
  getAll: (params) => api.get('/sprints', { params }),
  getOne: (id) => api.get(`/sprints/${id}`),
  create: (data) => api.post('/sprints', data),
  updateBugInSprint: (sprintId, bugId, data) =>
    api.patch(`/sprints/${sprintId}/bugs/${bugId}/board-status`, data),
  update: (id, data) => api.put(`/sprints/${id}`, data),
  delete: (id) => api.delete(`/sprints/${id}`),
  getTasks: (id, params = {}) => api.get(`/sprints/${id}/tasks`, { params }),
  getBugs: (id, params = {}) => api.get(`/sprints/${id}/bugs`, { params }),
  getStats: (id) => api.get(`/sprints/${id}/stats`),
  start: (id) => api.post(`/sprints/${id}/start`),
  complete: (id) => api.post(`/sprints/${id}/complete`),
  
  // 🆕 NEW: Remove task/bug from sprint
  removeTask: (sprintId, taskId) => api.delete(`/sprints/${sprintId}/tasks/${taskId}`),
  removeBug: (sprintId, bugId) => api.delete(`/sprints/${sprintId}/bugs/${bugId}`),
};
// Calendar API removed
// ===================== BUGS API =====================
export const bugsAPI = {
  getAll: (role, params = {}) => {
    return api.get('/bugs/', {
      params: {
        role,
        ...params
      }
    });
  },
  
  // 🆕 NEW: Get dashboard stats
  getDashboardStats: () => {
    return api.get('/bugs/dashboard/stats');
  },
  // Inside bugsAPI object
getComments: (bugId) => {
  return api.get(`/bugs/${bugId}/comments`);
},
  update: (id, data) => {
    return api.put(`/bugs/${id}/status`, data);
  },
  
  start: (id) => {
    return api.post(`/bugs/${id}/start`);
  },
  
  updateBugInSprint: (sprintId, bugId, data) => 
    api.patch(`/sprints/${sprintId}/bugs/${bugId}/board-status`, data),
  
  updateComment: (id, data) => {
    return api.patch(`/bugs/${id}/dev-comment`, data);
  },
  
  downloadBugReport: (projectId, config) => {
    return api.get(`/bugs/reports/download/${projectId}`, config);
  },
  
  create: (formData) => {
    return api.post('/bugs', formData, { 
      headers: { 'Content-Type': 'multipart/form-data' } 
    });
  },
  
  uploadSheet: (formData) => {
    return api.post('/bugs/upload-sheet', formData, { 
      headers: { 'Content-Type': 'multipart/form-data' } 
    });
  },
  
  delete: (id) => {
    return api.delete(`/bugs/${id}`);
  },
  
  getAvailableProjectBugs: (projectId, page = 1) =>
    api.get(`/bugs/${projectId}/available-bugs?page=${page}&limit=10`),
  
  edit: (id, formData) => {
    return api.put(`/bugs/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const reportsAPI = {
  getBugSummary: () => api.get("/bugs/reports"),
  downloadBugReport: (projectId, config = {}) =>
    api.get(`/bugs/reports/download/${projectId}`, config),
};


// ========== NEW API ENDPOINTS BELOW ========== //

// Sub-tasks - NEW
// export const subtasksAPI = {
//   create: (parentTaskId, data) => api.post(`/subtasks?parent_task_id=${parentTaskId}`, data),
//   getByTask: (taskId) => api.get(`/subtasks/task/${taskId}`),
//   update: (id, data) => api.put(`/subtasks/${id}`, data),
//   delete: (id) => api.delete(`/subtasks/${id}`)
// };
export const subtasksAPI = {
  getMy: () => api.get('/subtasks/my'),
  getByTask: (taskId) => api.get(`/subtasks/task/${taskId}`),
  create: (data) => api.post('/subtasks/', data),
  update: (id, data) => api.put(`/subtasks/${id}`, data),
  delete: (id) => api.delete(`/subtasks/${id}`),
};

// Activity Log - NEW
export const activityAPI = {
  getByTask: (taskId) => api.get(`/activity/task/${taskId}`),
  getByUser: (userId, limit = 50) => api.get(`/activity/user/${userId}?limit=${limit}`)
};

// Dashboard - NEW
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats')
};

// export const featuresAPI = {
//   getAll: (params) => api.get('/features', { params }),
//   create: (data) => api.post('/features', data),
//   update: (id, data) => api.put(`/features/${id}`, data),
//   delete: (id) => api.delete(`/features/${id}`)
// };


export const featuresAPI = {
  getAll: (params) => api.get('/features', { params }),
  create: (data) => api.post('/features', data),
  update: (id, data) => api.put(`/features/${id}`, data),
  delete: (id) => api.delete(`/features/${id}`)
};

// export const epicsAPI = {
//   getAll: (params) => api.get('/epics', { params }),
//   create: (data) => api.post('/epics', data),
//   update: (id, data) => api.put(`/epics/${id}`, data),
//   delete: (id) => api.delete(`/epics/${id}`)
// };

export const epicsAPI = {
  getAll: (params) => api.get('/epics', { params }),
  create: (data) => api.post('/epics', data),
  update: (id, data) => api.put(`/epics/${id}`, data),
  delete: (id) => api.delete(`/epics/${id}`)
};

export const storiesAPI = {
  create: (data) => api.post('/user-stories/', data),
  getAll: (params) => api.get('/user-stories/', { params }),
  getOne: (id) => api.get(`/user-stories/${id}`),
  update: (id, data) => api.put(`/user-stories/${id}`, data),
  approve: (id) => api.post(`/user-stories/${id}/approve`),
  reject: (id, reason) => api.post(`/user-stories/${id}/reject`, reason)
};
// ✅ ADD this new API export
export const backlogsAPI = {
  getAll: (params) => api.get('/product-backlog/', { params }),
  create: (data) => api.post('/product-backlog/', data),
  approve: (id) => api.post(`/product-backlog/${id}/approve`),
  reject: (id, data) => api.post(`/product-backlog/${id}/reject`, data),
  update: (id, data) => api.put(`/product-backlog/${id}`, data),
  delete: (id) => api.delete(`/product-backlog/${id}`)
};


// Sprint Backlog API - Updated for new workflow
export const sprintBacklogAPI = {
  // Get sprint backlog items (user stories in sprint)
  getSprintBacklog: (sprintId, skip = 0, limit = 10) =>
  api.get(`/sprint-backlog/sprint/${sprintId}?skip=${skip}&limit=${limit}`),

  
  // Add user story to sprint
  addStoryToSprint: (sprintId, storyId) => 
    api.post(`/sprint-backlog/sprint/${sprintId}/add-story/${storyId}`),
  
  // Remove user story from sprint
  removeStoryFromSprint: (sprintId, storyId) => 
    api.delete(`/sprint-backlog/sprint/${sprintId}/remove-story/${storyId}`),
  
  // Get available stories for a project (not in any sprint)
  getAvailableStories: (skip = 0, limit = 10) =>
  api.get(`/sprint-backlog/available-stories?skip=${skip}&limit=${limit}`),

  
  // Update sprint backlog item status
  updateStatus: (itemId, status) => 
    api.put(`/sprint-backlog/item/${itemId}/status`, { status }),
  
  addBugToSprint: (sprintId, bugId, data) =>
  api.post(`/sprint-backlog/sprint/${sprintId}/add-bug/${bugId}`, data),

removeBugFromSprint: (sprintId, bugId) =>
  api.delete(`/sprint-backlog/sprint/${sprintId}/remove-bug/${bugId}`),


  getAvailableBugFixes: (projectId) => 
    api.get(`/sprint-backlog/available-bug-fixes?project_id=${projectId}`),
  getSprintBugFixes: (sprintId, skip = 0, limit = 10) =>
  api.get(`/sprint-backlog/sprint/${sprintId}/bug-fixes?skip=${skip}&limit=${limit}`),
 // Get tasks for a specific story not in any sprint
  getAvailableTasksForStory: (storyId, skip = 0, limit = 10) =>
    api.get(`/sprint-backlog/story/${storyId}/available-tasks?skip=${skip}&limit=${limit}`),
  
  // Add task to sprint
  addTaskToSprint: (sprintId, taskId) =>
    api.post(`/sprint-backlog/sprint/${sprintId}/add-task/${taskId}`),
  
  // Remove task from sprint
  removeTaskFromSprint: (sprintId, taskId) =>
    api.delete(`/sprint-backlog/sprint/${sprintId}/remove-task/${taskId}`),
  
  // Get all tasks in sprint
  getSprintTasks: (sprintId, skip = 0, limit = 10) =>
    api.get(`/sprint-backlog/sprint/${sprintId}/tasks?skip=${skip}&limit=${limit}`),

};

// Add this section to your existing api.js file

// ===================== NOTIFICATIONS API =====================
export const notificationsAPI = {
  // Get all notifications for current user
  getAll: (params = {}) => {
    return api.get('/notifications', { params });
  },
  
  // Get notification statistics
  getStats: () => {
    return api.get('/notifications/stats');
  },
  
  // Get unread notification count
  getUnreadCount: () => {
    return api.get('/notifications/unread-count');
  },
  
  // Mark a single notification as read
  markAsRead: (notificationId) => {
    return api.patch(`/notifications/${notificationId}/read`);
  },
  
  // Mark all notifications as read
  markAllAsRead: () => {
    return api.patch('/notifications/read-all');
  },
  
  // Delete a notification
  delete: (notificationId) => {
    return api.delete(`/notifications/${notificationId}`);
  },
  // Clear all notifications
  clearAll: () => {
    return api.delete('/notifications/clear-all');
  },
  // WebSocket connection URL
  getWebSocketUrl: (token) => {
    const wsUrl = process.env.REACT_APP_WS_URL || 'wss://avartab.techoptima.ai';
    return `${wsUrl}/notifications/ws?token=${token}`;
  },
};
// Calendar API
export const calendarAPI = {
  getEvents: (params = {}) => api.get('/calendar/events', { params }),
  getOne: (id) => api.get(`/calendar/events/${id}`),
  createEvent: (data) => api.post('/calendar/events', data),
  updateEvent: (id, data) => api.put(`/calendar/events/${id}`, data),
  deleteEvent: (id) => api.delete(`/calendar/events/${id}`),
};

// WebSocket Manager for Notifications
class NotificationWebSocket {
  constructor() {
    this.ws = null;
    this.listeners = new Set();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
  }

  connect(token, onMessage, onError) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    const wsUrl = notificationsAPI.getWebSocketUrl(token);

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('✅ Notification WebSocket connected');
        this.reconnectAttempts = 0;
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 Notification received:', data);
          
          if (data.type === 'connection') {
            console.log('Connection confirmed');
            return;
          }
          
          // Call all registered listeners
          this.listeners.forEach(listener => {
            try {
              listener(data);
            } catch (err) {
              console.error('Error in notification listener:', err);
            }
          });
          
          // Call the main onMessage callback
          if (onMessage) {
            onMessage(data);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        if (onError) {
          onError(error);
        }
      };

      this.ws.onclose = () => {
        console.log('🔌 WebSocket disconnected');
        this.attemptReconnect(token, onMessage, onError);
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      if (onError) {
        onError(error);
      }
    }
  }

  attemptReconnect(token, onMessage, onError) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect(token, onMessage, onError);
      }, this.reconnectDelay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  addListener(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.listeners.clear();
    this.reconnectAttempts = 0;
  }

  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

// Export singleton instance
export const notificationWS = new NotificationWebSocket();
export default api;





