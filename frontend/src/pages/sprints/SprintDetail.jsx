import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { sprintsAPI, tasksAPI } from '../../services/api';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Calendar, Target, CheckCircle, Clock,
  Play, CheckSquare, Edit, AlertCircle, TrendingUp,
  ListTodo, Bug, Users, TrendingDown, Zap, Sparkles
} from 'lucide-react';

const TASKS_PAGE_SIZE = 5;
const BUGS_PAGE_SIZE = 5;

const SprintDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sprint, setSprint] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tasks');

  // ✅ tasks pagination
  const [tasks, setTasks] = useState([]);
  const [tasksTotal, setTasksTotal] = useState(0);
  const [tasksHasMore, setTasksHasMore] = useState(false);
  const [tasksLoadingMore, setTasksLoadingMore] = useState(false);

  // ✅ bugs pagination
  const [bugs, setBugs] = useState([]);
  const [bugsTotal, setBugsTotal] = useState(0);
  const [bugsHasMore, setBugsHasMore] = useState(false);
  const [bugsLoadingMore, setBugsLoadingMore] = useState(false);

  // ========== TIME CALCULATION UTILITIES ==========

  // Calculate planned end date based on created_at + estimated_hours
  const calculatePlannedEndDate = (createdAt, estimatedHours) => {
    if (!createdAt || !estimatedHours) return null;
    const startDate = new Date(createdAt);
    const endDate = new Date(startDate.getTime() + estimatedHours * 60 * 60 * 1000);
    return endDate;
  };

  // Calculate actual hours taken from created_at to completed_at
  const calculateActualHours = (createdAt, completedAt) => {
    if (!createdAt || !completedAt) return null;
    const start = new Date(createdAt);
    const end = new Date(completedAt);
    const diffMs = end - start;
    return Math.round(diffMs / (1000 * 60 * 60)); // Convert to hours
  };

  // Format time difference in a human-readable way
  const formatTimeDifference = (hours) => {
    if (!hours && hours !== 0) return '';
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    if (days > 0) {
      return `${days}d ${remainingHours}h`;
    }
    return `${remainingHours}h`;
  };

  // Get extra time taken (positive) or time saved (negative)
  const getExtraTime = (estimatedHours, actualHours) => {
    if (!estimatedHours || !actualHours) return null;
    return actualHours - estimatedHours;
  };

  // Format date for display
  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  useEffect(() => {
    fetchSprintData();
  }, [id]);

  const fetchSprintData = async () => {
    try {
      setLoading(true);

      const [sprintRes, statsRes] = await Promise.all([
        sprintsAPI.getOne(id),
        sprintsAPI.getStats(id),
      ]);

      setSprint(sprintRes.data);
      setStats(statsRes.data);

      // initial page for tasks & bugs
      await loadInitialTasks();
      await loadInitialBugs();
    } catch (error) {
      console.error('Error fetching sprint data:', error);
      toast.error('Failed to load sprint data');
    } finally {
      setLoading(false);
    }
  };

  // ---------- TASKS PAGINATION ----------
  const loadInitialTasks = async () => {
    try {
      const res = await sprintsAPI.getTasks(id, {
        skip: 0,
        limit: TASKS_PAGE_SIZE,
      });

      const data = res.data || {};
      const items = data.tasks || [];
      const total = data.count ?? items.length;
      console.log('Initial tasks loaded:', items, res.data);
      setTasks(items);
      setTasksTotal(total);
      setTasksHasMore(items.length < total);
    } catch (err) {
      console.error('Error loading tasks:', err);
      toast.error('Failed to load sprint tasks');
      setTasks([]);
      setTasksTotal(0);
      setTasksHasMore(false);
    }
  };

  const loadMoreTasks = async () => {
    try {
      setTasksLoadingMore(true);
      const res = await sprintsAPI.getTasks(id, {
        skip: tasks.length,
        limit: TASKS_PAGE_SIZE,
      });

      const data = res.data || {};
      const newItems = data.tasks || [];
      const total = data.count ?? tasksTotal;

      setTasksTotal(total);
      setTasks(prev => {
        const combined = [...prev, ...newItems];
        setTasksHasMore(combined.length < total);
        return combined;
      });
    } catch (err) {
      console.error('Error loading more tasks:', err);
      toast.error('Failed to load more tasks');
    } finally {
      setTasksLoadingMore(false);
    }
  };

  // ---------- BUGS PAGINATION ----------
  const loadInitialBugs = async () => {
    try {
      const res = await sprintsAPI.getBugs(id, {
        skip: 0,
        limit: BUGS_PAGE_SIZE,
      });

      const data = res.data || {};
      const items = data.bugs || [];
      const total = data.count ?? items.length;

      setBugs(items);
      setBugsTotal(total);
      setBugsHasMore(items.length < total);
    } catch (err) {
      console.error('Error loading bugs:', err);
      toast.error('Failed to load sprint bugs');
      setBugs([]);
      setBugsTotal(0);
      setBugsHasMore(false);
    }
  };

  const loadMoreBugs = async () => {
    try {
      setBugsLoadingMore(true);
      const res = await sprintsAPI.getBugs(id, {
        skip: bugs.length,
        limit: BUGS_PAGE_SIZE,
      });

      const data = res.data || {};
      const newItems = data.bugs || [];
      const total = data.count ?? bugsTotal;

      setBugsTotal(total);
      setBugs(prev => {
        const combined = [...prev, ...newItems];
        setBugsHasMore(combined.length < total);
        return combined;
      });
    } catch (err) {
      console.error('Error loading more bugs:', err);
      toast.error('Failed to load more bugs');
    } finally {
      setBugsLoadingMore(false);
    }
  };

  const handleStartSprint = async () => {
    try {
      await sprintsAPI.start(id);
      toast.success('🚀 Sprint started successfully!');
      fetchSprintData();
    } catch (error) {
      console.error('Error starting sprint:', error);
      toast.error(error.response?.data?.detail || 'Failed to start sprint');
    }
  };

  const handleCompleteSprint = async () => {
    try {
      const result = await sprintsAPI.complete(id);
      const incompleteCount = result.data?.incomplete_tasks_count || 0;

      if (incompleteCount > 0) {
        toast.success(`🎉 Sprint completed! ${incompleteCount} incomplete tasks moved to backlog.`);
      } else {
        toast.success('🎉 Sprint completed successfully!');
      }

      fetchSprintData();
    } catch (error) {
      console.error('Error completing sprint:', error);
      toast.error(error.response?.data?.detail || 'Failed to complete sprint');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'planned':
      case 'planning':
        return 'bg-gradient-to-r from-slate-500 to-gray-600 text-white shadow-lg';
      case 'active':
        return 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white shadow-lg';
      case 'completed':
        return 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg';
      default:
        return 'bg-gradient-to-r from-slate-500 to-gray-600 text-white shadow-lg';
    }
  };

  const getTaskStatusColor = (status) => {
    const colors = {
      'todo': 'bg-gray-100 text-gray-800 ring-1 ring-gray-200',
      'in_progress': 'bg-blue-100 text-blue-800 ring-1 ring-blue-200',
      'ready_for_testing': 'bg-yellow-100 text-yellow-800 ring-1 ring-yellow-200',
      'testing': 'bg-purple-100 text-purple-800 ring-1 ring-purple-200',
      'completed': 'bg-green-100 text-green-800 ring-1 ring-green-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      'low': 'text-gray-600 bg-gray-50 border-gray-200',
      'medium': 'text-yellow-700 bg-yellow-50 border-yellow-200',
      'high': 'text-orange-700 bg-orange-50 border-orange-200',
      'critical': 'text-red-700 bg-red-50 border-red-200',
    };
    return colors[priority] || 'text-gray-600';
  };

  const calculateProgress = () => {
    // Use combined totals (tasks + bugs) if available, fallback to tasks only
    if (!stats) return 0;

    const totalItems = stats.total_items || stats.total_tasks || 0;
    const completedItems = stats.completed_items || stats.completed_tasks || 0;

    if (totalItems === 0) return 0;
    return Math.round((completedItems / totalItems) * 100);
  };
  const isAdmin = user?.role === 'admin' || user?.role === 'scrum_master';

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading sprint details...</p>
      </div>
    );
  }

  if (!sprint) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Sprint not found</h3>
        <div className="mt-6">
          <Link to="/sprints" className="text-[#FF3C1F] hover:text-[#E63516] font-semibold">
            ← Back to Sprints
          </Link>
        </div>
      </div>
    );
  }

  const progress = calculateProgress();

  return (
    <div className="space-y-6 pb-8">
      {/* Enhanced Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>

        <div className="relative">
          <Link
            to="/sprints"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sprints
          </Link>

          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h1 className="text-4xl font-bold text-slate-900">{sprint.name}</h1>
                <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide ${getStatusColor(sprint.status)}`}>
                  {sprint.status}
                </span>
              </div>
              {sprint.description && (
                <p className="text-base text-slate-600 mb-3">{sprint.description}</p>
              )}
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                  <Calendar className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-bold text-emerald-700">{new Date(sprint.start_date).toLocaleDateString()}</span>
                </div>
                <span className="text-slate-400 font-bold">→</span>
                <div className="inline-flex items-center gap-2 px-3 py-2 bg-rose-50 border border-rose-100 rounded-lg">
                  <Calendar className="h-4 w-4 text-rose-600" />
                  <span className="text-sm font-bold text-rose-700">{new Date(sprint.end_date).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {(sprint.status === 'planned' || sprint.status === 'planning') && isAdmin && (
                <button
                  onClick={handleStartSprint}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
                >
                  <Play className="h-4 w-4" />
                  Start Sprint
                </button>
              )}

              {sprint.status === 'active' && isAdmin && (
                <button
                  onClick={handleCompleteSprint}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
                >
                  <CheckCircle className="h-4 w-4" />
                  Complete Sprint
                </button>
              )}

              <Link
                to={`/sprints/${sprint.id}/board`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF3C1F] hover:bg-[#E63516] text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
              >
                <Target className="h-4 w-4" />
                View Board
              </Link>

              <Link
                to={`/sprints/${sprint.id}/burndown`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
              >
                <TrendingDown className="h-4 w-4" />
                Burndown
              </Link>

              {isAdmin && (
                <button
                  onClick={() => navigate(`/sprints/edit/${sprint.id}`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border-2 border-slate-300 text-slate-700 bg-white hover:bg-slate-50 rounded-xl font-bold transition-all"
                >
                  <Edit className="h-4 w-4" />
                  Edit
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-bold text-slate-700">Sprint Progress (Tasks + Bugs)</span>
              </div>
              <span className="text-4xl font-black text-slate-900">{progress}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden shadow-inner mb-3">
              <div
                className="bg-gradient-to-r from-[#FF3C1F] to-red-600 h-4 rounded-full transition-all duration-700 shadow-lg"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-600">
                {(stats?.completed_items || stats?.completed_tasks || 0)} items completed
              </span>
              <span className="font-semibold text-slate-600">
                {(stats?.total_items || stats?.total_tasks || 0)} total items
              </span>
            </div>
            <div className="flex items-center justify-center gap-4 text-xs text-slate-500 mt-2 font-medium">
              <span>{stats?.total_tasks || 0} tasks</span>
              <span className="text-slate-300">•</span>
              <span>{stats?.total_bugs || 0} bugs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 overflow-hidden">
        <nav className="flex border-b-2 border-slate-100">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`flex-1 py-4 px-6 font-bold text-sm flex items-center justify-center gap-2 transition-all ${activeTab === 'tasks'
                ? 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            <ListTodo className="h-5 w-5" />
            Tasks ({tasksTotal})
          </button>
          <button
            onClick={() => setActiveTab('bugs')}
            className={`flex-1 py-4 px-6 font-bold text-sm flex items-center justify-center gap-2 transition-all ${activeTab === 'bugs'
                ? 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            <Bug className="h-5 w-5" />
            Bugs ({bugsTotal})
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex-1 py-4 px-6 font-bold text-sm flex items-center justify-center gap-2 transition-all ${activeTab === 'stats'
                ? 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            <TrendingUp className="h-5 w-5" />
            Statistics
          </button>
        </nav>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              {tasks.length === 0 ? (
                <div className="text-center py-16">
                  <div className="inline-flex p-5 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl mb-4">
                    <ListTodo className="h-16 w-16 text-slate-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">No tasks in this sprint</h3>
                  <p className="text-slate-600">Tasks will appear here when they are assigned to this sprint.</p>
                </div>
              ) : (
                tasks.map((task) => {
                  const plannedEndDate = calculatePlannedEndDate(task.created_at, task.estimated_hours);
                  const isCompleted = task.status === 'completed';
                  const actualHours = isCompleted ? calculateActualHours(task.created_at, task.completed_at) : calculateActualHours(task.created_at, new Date());
                  const extraTime = isCompleted ? getExtraTime(task.estimated_hours, actualHours) : null;

                  return (
                    <div
                      key={task.id}
                      className="bg-gradient-to-br from-white to-slate-50 shadow-sm hover:shadow-md rounded-lg p-3 border border-slate-200 hover:border-slate-300 transition-all"
                    >
                      {/* Line 1: Title, Status, Priority */}
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Link
                            to={`/tasks/${task.id}`}
                            state={{
                              from: `/sprints/${sprint.id}`,
                              fromLabel: `${sprint.name}`
                            }}
                            className="text-sm font-semibold text-slate-900 hover:text-[#FF3C1F] transition-colors truncate"
                          >
                            {task.title}
                          </Link>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase ${getTaskStatusColor(task.status)}`}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${getPriorityColor(task.priority)}`}>
                            {task.priority.toUpperCase()}
                          </span>
                          {task.assigned_user && (
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg">
                              <Users className="h-4 w-4 text-indigo-600" />
                              <span className="text-xs font-semibold text-indigo-700">{task.assigned_user.name}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Line 2: Time Tracking - All Inline */}
                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span className="text-blue-600 font-semibold">Started:</span>
                        <span className="text-slate-700">{formatDate(task.created_at)}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-orange-600 font-semibold">Planned:</span>
                        <span className="text-slate-700">{plannedEndDate ? formatDate(plannedEndDate) : 'N/A'} ({task.estimated_hours}h)</span>
                        {isCompleted && task.completed_at ? (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="text-green-600 font-semibold">Completed:</span>
                            <span className="text-slate-700">{formatDate(task.completed_at)} ({actualHours}h)</span>
                            <span className="text-slate-300">•</span>
                            {extraTime > 0 ? (
                              <span className="font-bold text-red-600">+{formatTimeDifference(extraTime)} over</span>
                            ) : extraTime < 0 ? (
                              <span className="font-bold text-green-600">{formatTimeDifference(Math.abs(extraTime))} under</span>
                            ) : (
                              <span className="font-bold text-blue-600">On time</span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="font-bold text-orange-600">
                              In Progress: {formatTimeDifference(actualHours)}
                              {task.estimated_hours && actualHours > task.estimated_hours && (
                                <span className="text-red-600"> (+{formatTimeDifference(actualHours - task.estimated_hours)} over)</span>
                              )}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {tasksHasMore && (
                <div className="flex justify-center mt-4">
                  <button
                    onClick={loadMoreTasks}
                    disabled={tasksLoadingMore}
                    className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {tasksLoadingMore ? (
                      <>
                        <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>See more tasks</>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'bugs' && (
            <div className="space-y-4">
              {bugs.length === 0 ? (
                <div className="text-center py-16">
                  <div className="inline-flex p-5 bg-gradient-to-br from-red-50 to-amber-50 rounded-3xl mb-4">
                    <Bug className="h-16 w-16 text-red-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    No bugs in this sprint
                  </h3>
                  <p className="text-slate-600">
                    Bugs will appear here when they are added to this sprint.
                  </p>
                </div>
              ) : (
                bugs.map((bug) => {
                  // Calculate time taken or time in progress
                  const isCompleted = bug.bug_workflow_status === 'completed';
                  const endDate = isCompleted ? bug.completed_at : new Date();
                  const timeTaken = calculateActualHours(bug.bug_reported_date, endDate);
                  const daysInProgress = Math.floor(timeTaken / 24);
                  const hoursInProgress = timeTaken % 24;

                  return (
                    <div
                      key={bug.id}
                      className="bg-gradient-to-br from-white to-amber-50/30 shadow-sm hover:shadow-md rounded-lg p-3 border border-amber-200 hover:border-amber-300 transition-all"
                    >
                      {/* Line 1: Title, Status, Priority, Severity */}
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 truncate">{bug.title}</h3>
                          <span className="text-xs font-bold text-slate-600 uppercase px-2 py-0.5 bg-white rounded border border-amber-300">
                            {bug.bug_workflow_status}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold text-red-700 bg-red-50 border border-red-200">
                            {bug.priority.toUpperCase()}
                          </span>
                          {/* <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold text-orange-700 bg-orange-50 border border-orange-200">
                            {bug.severity.toUpperCase()}
                          </span> */}
                          {bug.in_progress_by_name && (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 border border-indigo-200 rounded">
                              <Users className="h-3 w-3 text-indigo-600" />
                              <span className="text-xs font-medium text-indigo-700">{bug.in_progress_by_name}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Line 2: Time Tracking - All Inline */}
                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span className="text-red-600 font-semibold">Reported:</span>
                        <span className="text-slate-700">{formatDate(bug.bug_reported_date)}</span>

                        {isCompleted ? (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="text-green-600 font-semibold">Completed:</span>
                            <span className="text-slate-700">{formatDate(bug.completed_at)}</span>
                            <span className="text-slate-300">•</span>
                            <span className="font-bold text-blue-600">
                              Took {daysInProgress > 0 ? `${daysInProgress}d ${hoursInProgress}h` : `${hoursInProgress}h`}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="font-bold text-orange-600">
                              In Progress({bug.status}): {daysInProgress > 0 ? `${daysInProgress}d ${hoursInProgress}h` : `${hoursInProgress}h`} (Not completed yet)
                            </span>
                          </>
                        )}

                        {bug.reported_by_name && (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="text-purple-600 font-semibold">By:</span>
                            <span className="text-slate-700">{bug.reported_by_name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {bugsHasMore && (
                <div className="flex justify-center mt-4">
                  <button
                    onClick={loadMoreBugs}
                    disabled={bugsLoadingMore}
                    className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {bugsLoadingMore ? (
                      <>
                        <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>See more bugs</>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'stats' && stats && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {/* Stats Cards */}
              <div className="bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-lg border-2 border-slate-100 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-slate-100 rounded-xl">
                    <ListTodo className="h-6 w-6 text-slate-600" />
                  </div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total</p>
                </div>
                <p className="text-4xl font-black text-slate-900">{stats.total_tasks}</p>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl shadow-lg border-2 border-emerald-100 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-emerald-100 rounded-xl">
                    <CheckCircle className="h-6 w-6 text-emerald-600" />
                  </div>
                  <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Completed</p>
                </div>
                <p className="text-4xl font-black text-emerald-700">{stats.completed_tasks}</p>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl shadow-lg border-2 border-blue-100 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-blue-100 rounded-xl">
                    <Clock className="h-6 w-6 text-blue-600" />
                  </div>
                  <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">In Progress</p>
                </div>
                <p className="text-4xl font-black text-blue-700">{stats.in_progress_tasks}</p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl shadow-lg border-2 border-purple-100 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-purple-100 rounded-xl">
                    <Target className="h-6 w-6 text-purple-600" />
                  </div>
                  <p className="text-xs font-bold text-purple-600 uppercase tracking-wider">Testing</p>
                </div>
                <p className="text-4xl font-black text-purple-700">{stats.testing_tasks}</p>
              </div>

              {/* Task Types Breakdown */}
              <div className="sm:col-span-2 bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-lg border-2 border-slate-100 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#FF3C1F]" />
                  Task Types
                </h3>
                <div className="space-y-3">
                  {Object.entries(stats.task_types || {}).map(([type, count]) => (
                    <div key={type} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100">
                      <span className="text-sm font-bold text-slate-700 capitalize">
                        {type.replace('_', ' ')}
                      </span>
                      <span className="text-lg font-black text-slate-900">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Breakdown */}
              <div className="sm:col-span-2 bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-lg border-2 border-slate-100 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Zap className="h-5 w-5 text-[#FF3C1F]" />
                  Status Breakdown
                </h3>
                <div className="space-y-3">
                  {Object.entries(stats.task_statuses || {}).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100">
                      <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold ${getTaskStatusColor(status)}`}>
                        {status.replace('_', ' ')}
                      </span>
                      <span className="text-lg font-black text-slate-900">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SprintDetails;