import { useState, useEffect, useCallback, useRef } from 'react';
import { calendarAPI, projectsAPI, usersAPI, sprintsAPI } from '../services/api.jsx';

// Types that should not be visible in the calendar UI
const HIDDEN_EVENT_TYPES = ['DEADLINE', 'LEAVE', 'DEPLOYMENT', 'MEETING', 'ATTENDANCE'];

// Map server CalendarResponse -> client event shape expected by UI
const mapServerEventToClient = (e) => {
  const type = e.event_type || 'OTHER';
  // Completely hide certain types from the calendar
  if (HIDDEN_EVENT_TYPES.includes(type)) return null;

  return {
    id: e.calendar_id,
    title: e.event_title || '',
    description: e.event_description || '',
    type,
    start: e.start_datetime ? new Date(e.start_datetime) : new Date(),
    end: e.end_datetime ? new Date(e.end_datetime) : new Date(),
    status: e.status || 'SCHEDULED',
    assignedTo: e.assigned_to ?? null,
    project: e.project_id ?? null,
    sprint_id: e.sprint_id ?? null,
    task_id: e.task_id ?? null,
    bug_id: e.bug_id ?? null,
    isOnline: e.meeting_link ? true : false,
    meetingLink: e.meeting_link || '',
    location: e.location || ''
  };
};

// Helpers to extract display names from various API responses
const extractUserName = (user) => {
  if (!user) return null;
  return user.name || user.full_name || (user.first_name || user.last_name ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : null) || null;
};

const extractProjectName = (proj) => {
  if (!proj) return null;
  return proj.name || proj.project_name || proj.title || null;
};

const extractSprintName = (s) => {
  if (!s) return null;
  return s.name || s.sprint_name || s.title || null;
};

// Transform projects into calendar events (separate start and end events)
const transformProjectsToEvents = (projectsData) => {
  return projectsData
    .filter(project => project.start_date && project.end_date)
    .flatMap(project => {
      const projectTitle = project.title || project.name || 'Untitled Project';
      const projectDescription = project.description || '';
      const projectStatus = project.status === 'completed' ? 'COMPLETED' : 
                          project.status === 'active' || project.status === 'in_progress' ? 'IN_PROGRESS' : 
                          'SCHEDULED';
      
      return [
        // Project Start Event
        {
          id: `project-start-${project.id}`,
          title: `${projectTitle} - Start`,
          description: projectDescription,
          type: 'PROJECT_START',
          start: new Date(project.start_date),
          end: new Date(project.start_date),
          status: projectStatus,
          assignedTo: null,
          project: project.id,
          sprint_id: null,
          task_id: null,
          bug_id: null,
          isOnline: false,
          meetingLink: '',
          location: '',
          assignedToDisplay: null,
          projectDisplay: projectTitle,
          sprintDisplay: null,
        },
        // Project End Event
        {
          id: `project-end-${project.id}`,
          title: `${projectTitle} - End`,
          description: projectDescription,
          type: 'PROJECT_END',
          start: new Date(project.end_date),
          end: new Date(project.end_date),
          status: projectStatus,
          assignedTo: null,
          project: project.id,
          sprint_id: null,
          task_id: null,
          bug_id: null,
          isOnline: false,
          meetingLink: '',
          location: '',
          assignedToDisplay: null,
          projectDisplay: projectTitle,
          sprintDisplay: null,
        }
      ];
    });
};

// Transform sprints into calendar events (separate start and end events)
const transformSprintsToEvents = (calendarEvents) => {
  return calendarEvents
    .filter(event => event.type === 'SPRINT' && event.start && event.end)
    .flatMap(event => {
      const sprintTitle = event.title || 'Untitled Sprint';
      const sprintDescription = event.description || '';
      const sprintStatus = event.status || 'SCHEDULED';
      
      return [
        // Sprint Start Event
        {
          id: `sprint-start-${event.id}`,
          title: `${sprintTitle} - Start`,
          description: sprintDescription,
          type: 'SPRINT_START',
          start: event.start,
          end: event.start,
          status: sprintStatus,
          assignedTo: event.assignedTo,
          project: event.project,
          sprint_id: event.sprint_id,
          task_id: event.task_id,
          bug_id: event.bug_id,
          isOnline: event.isOnline,
          meetingLink: event.meetingLink,
          location: event.location,
          assignedToDisplay: event.assignedToDisplay,
          projectDisplay: event.projectDisplay,
          sprintDisplay: event.sprintDisplay,
        },
        // Sprint End Event
        {
          id: `sprint-end-${event.id}`,
          title: `${sprintTitle} - End`,
          description: sprintDescription,
          type: 'SPRINT_END',
          start: event.end,
          end: event.end,
          status: sprintStatus,
          assignedTo: event.assignedTo,
          project: event.project,
          sprint_id: event.sprint_id,
          task_id: event.task_id,
          bug_id: event.bug_id,
          isOnline: event.isOnline,
          meetingLink: event.meetingLink,
          location: event.location,
          assignedToDisplay: event.assignedToDisplay,
          projectDisplay: event.projectDisplay,
          sprintDisplay: event.sprintDisplay,
        }
      ];
    });
};

export const useCalendarData = (currentDate, view, filters) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Simple in-memory caches to avoid repeated lookups
  const userCache = useRef({});
  const projectCache = useRef({});
  const sprintCache = useRef({});
  
  // Cache for events to avoid refetching
  const eventsCache = useRef(new Map());
  const projectsCache = useRef(null);
  const lastFetchParams = useRef(null);

  // Build params based on current view
  const buildApiParams = useCallback(() => {
    const params = {};
    if (view === 'month') {
      params.view = 'monthly';
      params.reference_date = currentDate.toISOString().split('T')[0];
    } else if (view === 'week') {
      params.view = 'weekly';
      params.reference_date = currentDate.toISOString().split('T')[0];
    } else if (view === 'day') {
      const start = new Date(currentDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(currentDate);
      end.setHours(23, 59, 59, 999);
      params.start = start.toISOString();
      params.end = end.toISOString();
    }
    
    // include simple filters if set
    if (filters.type) params.event_type = filters.type;
    if (filters.project && !isNaN(Number(filters.project))) params.project_id = Number(filters.project);
    
    return params;
  }, [currentDate, view, filters]);

  // Enrich events with display names
  const enrichEventsWithNames = useCallback(async (eventsList) => {
    const userIds = new Set();
    const projectIds = new Set();
    const sprintIds = new Set();

    eventsList.forEach(ev => {
      if (ev.assignedTo && typeof ev.assignedTo === 'number') userIds.add(ev.assignedTo);
      if (ev.project && typeof ev.project === 'number') projectIds.add(ev.project);
      if (ev.sprint_id && typeof ev.sprint_id === 'number') sprintIds.add(ev.sprint_id);
    });

    // Fetch missing users
    const userPromises = [];
    userIds.forEach(id => {
      if (!userCache.current[id]) userPromises.push(usersAPI.getOne(id).then(r => ({ id, name: extractUserName(r.data) })).catch(() => ({ id, name: null })));
    });

    const projectPromises = [];
    projectIds.forEach(id => {
      if (!projectCache.current[id]) projectPromises.push(projectsAPI.getOne(id).then(r => ({ id, name: extractProjectName(r.data) })).catch(() => ({ id, name: null })));
    });

    const sprintPromises = [];
    sprintIds.forEach(id => {
      if (!sprintCache.current[id]) sprintPromises.push(sprintsAPI.getOne(id).then(r => ({ id, name: extractSprintName(r.data) })).catch(() => ({ id, name: null })));
    });

    const results = await Promise.allSettled([...userPromises, ...projectPromises, ...sprintPromises]);
    results.forEach(res => {
      if (res.status === 'fulfilled' && res.value) {
        const { id, name } = res.value;
        if (userIds.has(id) && name) userCache.current[id] = name;
        if (projectIds.has(id) && name) projectCache.current[id] = name;
        if (sprintIds.has(id) && name) sprintCache.current[id] = name;
      }
    });

    // Map events to include display names
    return eventsList.map(ev => ({
      ...ev,
      assignedToDisplay: (typeof ev.assignedTo === 'number' ? (userCache.current[ev.assignedTo] || `User ${ev.assignedTo}`) : ev.assignedTo) || null,
      projectDisplay: (typeof ev.project === 'number' ? (projectCache.current[ev.project] || `Project ${ev.project}`) : ev.project) || null,
      sprintDisplay: (typeof ev.sprint_id === 'number' ? (sprintCache.current[ev.sprint_id] || `Sprint ${ev.sprint_id}`) : ev.sprint_id) || null,
    }));
  }, []);

  // Load events with caching
  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const apiParams = buildApiParams();
      const cacheKey = JSON.stringify(apiParams);
      
      // Check if we have cached events for these params
      if (eventsCache.current.has(cacheKey)) {
        const cachedEvents = eventsCache.current.get(cacheKey);
        setEvents(cachedEvents);
        setLoading(false);
        return;
      }

      // Fetch projects if not cached
      if (!projectsCache.current) {
        const projectsResp = await projectsAPI.getAll({ limit: 1000 });
        projectsCache.current = projectsResp.data || [];
      }

      // Fetch calendar events
      const calendarResp = await calendarAPI.getEvents(apiParams);
      const calendarData = calendarResp.data || [];

      // Map calendar events
      const mappedCalendarEvents = calendarData
        .map(mapServerEventToClient)
        .filter(Boolean); // drop hidden event types

      // Transform projects into calendar events
      const projectEvents = transformProjectsToEvents(projectsCache.current);

      // Transform sprints into separate start and end events
      const sprintEvents = transformSprintsToEvents(mappedCalendarEvents);

      // Combine all events: calendar events (excluding original SPRINT), project events, and sprint events
      const nonSprintCalendarEvents = mappedCalendarEvents.filter(event => event.type !== 'SPRINT');
      const allEvents = [...nonSprintCalendarEvents, ...projectEvents, ...sprintEvents];
      
      // Enrich events with display names
      const enriched = await enrichEventsWithNames(allEvents);
      
      // Cache the results
      eventsCache.current.set(cacheKey, enriched);
      setEvents(enriched);
      
    } catch (error) {
      console.error('Failed to load events:', error);
      setError(error.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [buildApiParams, enrichEventsWithNames]);

  // Clear cache when needed
  const clearCache = useCallback(() => {
    eventsCache.current.clear();
    projectsCache.current = null;
    userCache.current = {};
    projectCache.current = {};
    sprintCache.current = {};
  }, []);

  // Auto-load when dependencies change
  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // Apply filters to events
  const filteredEvents = events.filter(event => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      if (!event.title.toLowerCase().includes(searchLower) && 
          !(event.description && event.description.toLowerCase().includes(searchLower))) {
        return false;
      }
    }

    if (filters.type && event.type !== filters.type) {
      return false;
    }

    if (filters.status && event.status !== filters.status) {
      return false;
    }

    if (filters.project && event.project !== filters.project) {
      return false;
    }

    return true;
  });

  return {
    events: filteredEvents,
    loading,
    error,
    loadEvents,
    clearCache,
    refetch: loadEvents
  };
};
