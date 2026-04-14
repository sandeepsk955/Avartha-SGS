import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Plus, Filter, X, Search, Users, Briefcase, AlertCircle, Clock, MapPin, Video, Check, Edit, Trash2 } from 'lucide-react';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { calendarAPI } from '../../services/api.jsx';

// Event Type Configuration
const EVENT_CONFIG = {
  PROJECT: { color: '#8B5CF6', icon: '📁', label: 'Project' },
  PROJECT_START: { color: '#10B981', icon: '🟢', label: 'Project Start' },
  PROJECT_END: { color: '#EF4444', icon: '🔴', label: 'Project End' },
  SPRINT: { color: '#3B82F6', icon: '🏃', label: 'Sprint' },
  SPRINT_START: { color: '#10B981', icon: '🟢', label: 'Sprint Start' },
  SPRINT_END: { color: '#EF4444', icon: '🔴', label: 'Sprint End' },
  TASK: { color: '#14B8A6', icon: '🧑‍💻', label: 'Task' },
  BUG: { color: '#F97316', icon: '🐞', label: 'Bug' },
  OTHER: { color: '#06B6D4', icon: '📅', label: 'Other' },
};

const STATUS_CONFIG = {
  SCHEDULED: { color: '#3B82F6', label: 'Scheduled' },
  IN_PROGRESS: { color: '#F59E0B', label: 'In Progress' },
  COMPLETED: { color: '#10B981', label: 'Completed' },
  CANCELLED: { color: '#6B7280', label: 'Cancelled' }
};

// User roles for permission control
const USER_ROLES = {
  ADMIN: 'admin',
  SCRUM_MASTER: 'scrum_master',
  DEVELOPER: 'developer',
  TESTER: 'tester',
  CLIENT: 'client'
};

const CalendarDashboard = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState('month');
  const [showFilters, setShowFilters] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [userRole, setUserRole] = useState(USER_ROLES.ADMIN);
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    status: '',
    project: ''
  });

  // Use custom hook for calendar data
  const { events, loading, error, refetch } = useCalendarData(currentDate, view, filters);

  const canEdit = () => {
    return userRole === USER_ROLES.ADMIN || userRole === USER_ROLES.SCRUM_MASTER;
  };

  const canEditEvent = (event) => {
    // Only Admin and Scrum Master can edit calendar events
    if (userRole === USER_ROLES.ADMIN || userRole === USER_ROLES.SCRUM_MASTER) {
      return true;
    }
    // All other roles have view-only access
    return false;
  };

  const navigateDate = (direction) => {
    const newDate = new Date(currentDate);
    if (view === 'month') {
      newDate.setMonth(newDate.getMonth() + direction);
    } else if (view === 'week') {
      newDate.setDate(newDate.getDate() + (7 * direction));
    } else if (view === 'day') {
      newDate.setDate(newDate.getDate() + direction);
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getDateRangeText = () => {
    const options = { month: 'long', year: 'numeric' };
    if (view === 'day') {
      return currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    } else if (view === 'week') {
      const start = getWeekStart(currentDate);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return currentDate.toLocaleDateString('en-US', options);
  };

  const getWeekStart = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header Section */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
                  <p className="text-sm text-gray-600">Manage your schedule and upcoming activities</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${showFilters
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filters</span>
                {Object.values(filters).filter(Boolean).length > 0 && (
                  <span className="px-2 py-0.5 text-xs bg-blue-600 text-white rounded-full">
                    {Object.values(filters).filter(Boolean).length}
                  </span>
                )}
              </button>

              {canEdit() && (
                <button
                  onClick={() => {
                    setSelectedEvent(null);
                    setShowEventModal(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">New Event</span>
                </button>
              )}
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search events..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <select
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Types</option>
                  {Object.entries(EVENT_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>

                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Statuses</option>
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>

                <button
                  onClick={() => setFilters({ search: '', type: '', status: '', project: '' })}
                  className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Calendar Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Navigation */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateDate(-1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={goToToday}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Today
              </button>
              <button
                onClick={() => navigateDate(1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <h2 className="ml-4 text-lg font-semibold text-gray-900">
                {getDateRangeText()}
              </h2>
            </div>

            {/* View Switcher */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
              {['month', 'week', 'day', 'agenda'].map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${view === v
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Calendar View */}
        <div className="mt-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="text-red-500 text-lg font-semibold mb-2">Error loading events</div>
                <div className="text-gray-600 mb-4">{error}</div>
                <button
                  onClick={refetch}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <>
              {view === 'month' && (
                <MonthView
                  currentDate={currentDate}
                  events={events}
                  onEventClick={(e) => { setSelectedEvent(e); setShowEventModal(true); }}
                  onDateClick={(d) => { setSelectedDate(d); setShowDateModal(true); }}
                />
              )}
              {view === 'week' && (
                <WeekView
                  currentDate={currentDate}
                  events={events}
                  onEventClick={(e) => { setSelectedEvent(e); setShowEventModal(true); }}
                />
              )}
              {view === 'day' && (
                <DayView
                  currentDate={currentDate}
                  events={events}
                  onEventClick={(e) => { setSelectedEvent(e); setShowEventModal(true); }}
                  canEdit={canEditEvent}
                  userRole={userRole}
                />
              )}
              {view === 'agenda' && (
                <AgendaView
                  events={events}
                  onEventClick={(e) => { setSelectedEvent(e); setShowEventModal(true); }}
                />
              )}
            </>
          )}
        </div>

        {/* Event Legend */}
        <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Event Types</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-9 gap-4">
            {Object.entries(EVENT_CONFIG).map(([key, config]) => (
              <div key={key} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: config.color }}
                />
                <span className="text-xs">{config.icon}</span>
                <span className="text-xs text-gray-600">{config.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Event Modal */}
      {showEventModal && (
        <EventModal
          event={selectedEvent}
          onClose={() => { setShowEventModal(false); setSelectedEvent(null); }}
          onSave={() => { refetch(); setShowEventModal(false); }}
          canEdit={selectedEvent ? canEditEvent(selectedEvent) : canEdit()}
          userRole={userRole}
        />
      )}

      {/* Date Events Modal */}
      {showDateModal && selectedDate && (
        <DateEventsModal
          date={selectedDate}
          events={events.filter(e =>
            e.start.toDateString() === selectedDate.toDateString()
          )}
          onClose={() => { setShowDateModal(false); setSelectedDate(null); }}
          onEventClick={(e) => {
            setShowDateModal(false);
            setSelectedEvent(e);
            setShowEventModal(true);
          }}
        />
      )}
    </div>
  );
};

// Month View Component
const MonthView = ({ currentDate, events, onEventClick, onDateClick }) => {
  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false
      });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }

    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }

    return days;
  };

  const getEventsForDay = (date) => {
    return events.filter(event =>
      event.start.toDateString() === date.toDateString()
    );
  };

  const days = getDaysInMonth();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
        {weekDays.map(day => (
          <div key={day} className="p-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7">
        {days.map((day, index) => {
          const dayEvents = getEventsForDay(day.date);
          const isToday = day.date.toDateString() === today.toDateString();

          return (
            <div
              key={index}
              onClick={() => onDateClick(day.date)}
              className={`min-h-32 p-2 border-b border-r border-gray-200 transition-colors cursor-pointer hover:bg-gray-50 ${!day.isCurrentMonth ? 'bg-gray-50 opacity-50' : ''
                } ${isToday ? 'bg-blue-50' : ''}`}
            >
              <div className={`text-sm font-semibold mb-1 ${isToday ? 'text-blue-600' : day.isCurrentMonth ? 'text-gray-900' : 'text-gray-400'
                }`}>
                {day.date.getDate()}
              </div>

              <div className="space-y-1">
                {dayEvents.slice(0, 2).map((event, idx) => {
                  const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.TASK;
                  return (
                    <div
                      key={idx}
                      onClick={(e) => { e.stopPropagation(); onEventClick(event); }}
                      className="text-xs px-2 py-1 rounded text-white truncate cursor-pointer hover:shadow-md transition-shadow"
                      style={{ backgroundColor: config.color }}
                    >
                      <span className="mr-1">{config.icon}</span>
                      {event.title}
                    </div>
                  );
                })}
                {dayEvents.length > 2 && (
                  <div className="text-xs text-gray-500 px-2">
                    +{dayEvents.length - 2} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Week View Component
const WeekView = ({ currentDate, events, onEventClick }) => {
  const getWeekDays = () => {
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay());

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const getEventsForDay = (date) => {
    return events.filter(event =>
      event.start.toDateString() === date.toDateString()
    );
  };

  const weekDays = getWeekDays();
  const today = new Date();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="grid grid-cols-7 gap-4 p-4">
        {weekDays.map((day, index) => {
          const dayEvents = getEventsForDay(day);
          const isToday = day.toDateString() === today.toDateString();

          return (
            <div key={index} className={`${isToday ? 'ring-2 ring-blue-500 rounded-lg' : ''}`}>
              <div className={`text-center p-3 rounded-t-lg ${isToday ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
                }`}>
                <div className="text-xs font-semibold uppercase">
                  {day.toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className="text-2xl font-bold mt-1">
                  {day.getDate()}
                </div>
              </div>

              <div className="p-3 space-y-2 min-h-96">
                {dayEvents.map((event, idx) => {
                  const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.TASK;
                  return (
                    <div
                      key={idx}
                      onClick={() => onEventClick(event)}
                      className="p-3 rounded-lg border-l-4 bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      style={{ borderLeftColor: config.color }}
                    >
                      <div className="text-xs text-gray-500 mb-1">
                        {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="flex items-center gap-2">
                        <span>{config.icon}</span>
                        <span className="text-sm font-medium text-gray-900">{event.title}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Day View Component
const DayView = ({ currentDate, events, onEventClick, canEdit, userRole }) => {
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getEventsForHour = (hour) => {
    return events.filter(event =>
      event.start.toDateString() === currentDate.toDateString() &&
      event.start.getHours() === hour
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="max-h-screen overflow-y-auto">
        {hours.map(hour => {
          const hourEvents = getEventsForHour(hour);
          const timeLabel = hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`;

          return (
            <div key={hour} className="flex border-b border-gray-200">
              <div className="w-24 p-4 text-sm font-medium text-gray-500 text-right border-r border-gray-200">
                {timeLabel}
              </div>
              <div className="flex-1 p-4 space-y-2">
                {hourEvents.map((event, idx) => {
                  const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.TASK;
                  const statusConfig = STATUS_CONFIG[event.status];

                  return (
                    <div
                      key={idx}
                      onClick={() => onEventClick(event)}
                      className="p-4 rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer"
                      style={{ backgroundColor: config.color }}
                    >
                      <div className="flex items-start justify-between text-white">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">{config.icon}</span>
                            <h3 className="font-semibold text-lg">{event.title}</h3>
                          </div>
                          <div className="text-sm opacity-90 mb-2">
                            {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} -
                            {event.end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {event.description && (
                            <p className="text-sm opacity-90 mb-2">{event.description}</p>
                          )}
                          <div className="flex items-center gap-3 text-sm">
                            {(event.assignedToDisplay || event.assignedTo) && (
                              <div className="flex items-center gap-1">
                                <Users className="w-4 h-4" />
                                <span>{event.assignedToDisplay || event.assignedTo}</span>
                              </div>
                            )}
                            {(event.projectDisplay || event.project) && (
                              <div className="flex items-center gap-1">
                                <Briefcase className="w-4 h-4" />
                                <span>{event.projectDisplay || event.project}</span>
                              </div>
                            )}
                            {event.isOnline && (
                              <div className="flex items-center gap-1">
                                <Video className="w-4 h-4" />
                                <span>Online</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="ml-4">
                          <span
                            className="px-3 py-1 rounded-full text-xs font-semibold bg-white bg-opacity-20"
                          >
                            {statusConfig.label}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Agenda View Component
const AgendaView = ({ events, onEventClick }) => {
  const sortedEvents = [...events].sort((a, b) => a.start - b.start);

  const groupedEvents = sortedEvents.reduce((acc, event) => {
    const dateKey = event.start.toDateString();
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(event);
    return acc;
  }, {});

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="divide-y divide-gray-200">
        {Object.entries(groupedEvents).map(([dateKey, dayEvents]) => (
          <div key={dateKey} className="p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">
              {new Date(dateKey).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </h3>
            <div className="space-y-2">
              {dayEvents.map((event, idx) => {
                const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.TASK;
                const statusConfig = STATUS_CONFIG[event.status];

                return (
                  <div
                    key={idx}
                    onClick={() => onEventClick(event)}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: config.color }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span>{config.icon}</span>
                        <h4 className="font-medium text-gray-900">{event.title}</h4>
                        <span
                          className="px-2 py-0.5 rounded text-xs font-medium text-white"
                          style={{ backgroundColor: config.color }}
                        >
                          {config.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>
                            {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} -
                            {event.end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {event.isOnline ? (
                          <div className="flex items-center gap-1">
                            <Video className="w-4 h-4" />
                            <span>Online</span>
                          </div>
                        ) : event.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{event.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <span
                      className="px-3 py-1 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: `${statusConfig.color}20`,
                        color: statusConfig.color
                      }}
                    >
                      {statusConfig.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {Object.keys(groupedEvents).length === 0 && (
          <div className="p-8 text-center text-gray-500">
            No events scheduled
          </div>
        )}
      </div>
    </div>
  );
};

// Event Modal Component
const EventModal = ({ event, onClose, onSave, canEdit, userRole }) => {
  const [formData, setFormData] = useState({
    title: event?.title || '',
    type: event?.type || 'TASK',
    start: event?.start || new Date(),
    end: event?.end || new Date(),
    description: event?.description || '',
    status: event?.status || 'SCHEDULED',
    assignedTo: event?.assignedToDisplay || event?.assignedTo || '',
    project: event?.projectDisplay || event?.project || '',
    isOnline: event?.isOnline || false,
    meetingLink: event?.meetingLink || '',
    location: event?.location || ''
  });
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(!event);

  const isCompleted = formData.status === 'COMPLETED';
  const isProjectEvent = formData.type === 'PROJECT_START' || formData.type === 'PROJECT_END';
  const isSprintEvent = formData.type === 'SPRINT_START' || formData.type === 'SPRINT_END';
  const shouldHideDateFields = isProjectEvent || isSprintEvent;
  const isReadOnly = !canEdit || (!isEditing && event) || isProjectEvent;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        event_title: formData.title,
        event_description: formData.description,
        event_type: formData.type,
        start_datetime: formData.start instanceof Date ? formData.start.toISOString() : formData.start,
        end_datetime: formData.end instanceof Date ? formData.end.toISOString() : formData.end,
        status: formData.status,
        is_all_day: false,
      };
      if (formData.assignedTo && !isNaN(Number(formData.assignedTo))) payload.assigned_to = Number(formData.assignedTo);
      if (formData.project && !isNaN(Number(formData.project))) payload.project_id = Number(formData.project);

      if (event) {
        await calendarAPI.updateEvent(event.id, payload);
      } else {
        await calendarAPI.createEvent(payload);
      }
      onSave();
    } catch (error) {
      console.error('Failed to save event:', error);
      alert('Failed to save event');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;

    setLoading(true);
    try {
      await calendarAPI.deleteEvent(event.id);
      onSave();
    } catch (error) {
      console.error('Failed to delete event:', error);
      alert('Failed to delete event');
    } finally {
      setLoading(false);
    }
  };

  const config = EVENT_CONFIG[formData.type] || EVENT_CONFIG.TASK;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div
          className="p-6 border-b-4"
          style={{ borderColor: config.color }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{config.icon}</span>
              <h2 className="text-2xl font-bold text-gray-900">
                {event ? (isEditing ? 'Edit Event' : 'Event Details') : 'Create New Event'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
              Event Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              disabled={isReadOnly}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {/* Type and Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                Event Type <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                disabled={isReadOnly}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                {Object.entries(EVENT_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>{config.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                Status
              </label>
              {event && !isEditing ? (
                <span
                  className="inline-block px-4 py-2 rounded-lg text-white font-semibold"
                  style={{ backgroundColor: STATUS_CONFIG[formData.status].color }}
                >
                  {STATUS_CONFIG[formData.status].label}
                </span>
              ) : (
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  disabled={isReadOnly || isCompleted}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>{config.label}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Date and Time */}
          {!shouldHideDateFields && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                  Start Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={formData.start instanceof Date ? formData.start.toISOString().slice(0, 16) : formData.start}
                  onChange={(e) => setFormData({ ...formData, start: new Date(e.target.value) })}
                  required
                  disabled={isReadOnly}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                  End Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={formData.end instanceof Date ? formData.end.toISOString().slice(0, 16) : formData.end}
                  onChange={(e) => setFormData({ ...formData, end: new Date(e.target.value) })}
                  required
                  disabled={isReadOnly}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              disabled={isReadOnly}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {/* Online/Location Toggle */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isOnline}
                onChange={(e) => setFormData({ ...formData, isOnline: e.target.checked })}
                disabled={isReadOnly}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Online Event</span>
            </label>
          </div>

          {/* Meeting Link or Location */}
          {formData.isOnline ? (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                Meeting Link
              </label>
              <input
                type="url"
                value={formData.meetingLink}
                onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                disabled={isReadOnly}
                placeholder="https://meet.example.com/..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                disabled={isReadOnly}
                placeholder="Conference Room A"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
          )}

          {/* Project and Assigned To */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                Project
              </label>
              <input
                type="text"
                value={formData.project}
                onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                disabled={isReadOnly}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">
                Assigned To
              </label>
              <input
                type="text"
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                disabled={isReadOnly}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Warning for Completed Events */}
          {isCompleted && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                ⚠️ This event is marked as completed and cannot be edited.
              </p>
            </div>
          )}

          {/* Warning for Project Events */}
          {isProjectEvent && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                📁 This is a project calendar event. To edit project details, please go to the Projects page.
              </p>
            </div>
          )}

          {/* Warning for Sprint Events */}
          {isSprintEvent && (
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <p className="text-sm text-purple-800">
                🏃 This is a sprint calendar event. To edit sprint details, please go to the Sprints page.
              </p>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            <div>
              {event && canEdit && !isCompleted && !isProjectEvent && !isSprintEvent && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                {event && !isEditing ? 'Close' : 'Cancel'}
              </button>

              {event && !isEditing && canEdit && !isCompleted && !isProjectEvent && !isSprintEvent && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
              )}

              {(isEditing || !event) && canEdit && !isCompleted && (
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      {event ? 'Update' : 'Create'}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// Date Events Modal
const DateEventsModal = ({ date, events, onClose, onEventClick }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              {date.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-3 max-h-96 overflow-y-auto">
          {events.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No events scheduled</p>
          ) : (
            events.map((event, idx) => {
              const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.TASK;
              return (
                <div
                  key={idx}
                  onClick={() => onEventClick(event)}
                  className="p-4 rounded-lg border-l-4 hover:bg-gray-50 transition-colors cursor-pointer"
                  style={{ borderLeftColor: config.color }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span>{config.icon}</span>
                    <h3 className="font-semibold text-gray-900">{event.title}</h3>
                  </div>
                  <div className="text-sm text-gray-600">
                    {event.start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} -
                    {event.end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="mt-2">
                    <span
                      className="px-2 py-1 rounded text-xs font-medium text-white"
                      style={{ backgroundColor: config.color }}
                    >
                      {config.label}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default CalendarDashboard;
