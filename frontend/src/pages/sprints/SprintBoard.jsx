import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { sprintsAPI, tasksAPI } from '../../services/api';
import toast from 'react-hot-toast';
import {
  ArrowLeft, User, Clock, Target, AlertCircle,
  CheckCircle, PlayCircle, ListTodo, Eye, Lock, AlertTriangle, Zap, Bug, X, Filter, Sparkles, Trash2, Rocket, Users
} from 'lucide-react';
import BugDetailsModal from '../bugs/Bugdetailsmodal';
const PAGE_SIZE = 10;

const SprintBoard = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sprint, setSprint] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedTask, setDraggedTask] = useState(null);
  const [showTip, setShowTip] = useState(true);
  const [deletingItem, setDeletingItem] = useState(null);

  const [taskSkip, setTaskSkip] = useState(0);
  const [bugSkip, setBugSkip] = useState(0);
  const [taskTotal, setTaskTotal] = useState(0);
  const [bugTotal, setBugTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedBug, setSelectedBug] = useState(null);

  // Filters
  const [filters, setFilters] = useState({
    assignedUser: '',
    status: ''
  });

  // Dynamic columns based on role
  const getColumns = () => {
    const baseColumns = [
      { id: 'todo', title: 'To Do', icon: ListTodo, color: 'from-slate-500 to-gray-600' },
      { id: 'in_progress', title: 'In Progress', icon: PlayCircle, color: 'from-blue-500 to-cyan-600' },
    ];

    const deploymentCol = { id: 'deployment', title: 'Deployment', icon: Zap, color: 'from-violet-500 to-purple-600' };
    const testingFailedCol = { id: 'testing_failed', title: 'Testing Failed', icon: AlertTriangle, color: 'from-red-500 to-rose-600' };
    const productionCol = { id: 'production', title: 'Production', icon: Rocket, color: 'from-green-500 to-emerald-600' };

    // Developer view
    if (user?.role === 'developer') {
      return [
        ...baseColumns,
        testingFailedCol,
        deploymentCol,
        { id: 'ready_for_testing', title: 'Ready for Testing', icon: AlertCircle, color: 'from-amber-500 to-orange-600' },
        { id: 'testing', title: 'Testing', icon: Eye, color: 'from-purple-500 to-indigo-600' },
        { id: 'completed', title: 'Completed', icon: CheckCircle, color: 'from-emerald-500 to-green-600' },
        productionCol
      ];
    }

    // Tester/Admin view
    return [
      ...baseColumns,
      testingFailedCol,
      deploymentCol,
      { id: 'ready_for_testing', title: 'Ready for Testing', icon: AlertCircle, color: 'from-amber-500 to-orange-600' },
      { id: 'testing', title: 'Testing', icon: Eye, color: 'from-purple-500 to-indigo-600' },
      { id: 'completed', title: 'Completed', icon: CheckCircle, color: 'from-emerald-500 to-green-600' },
      productionCol
    ];
  };

  const columns = getColumns();

  useEffect(() => {
    fetchSprintData();
  }, [id]);

  const handleBugClick = (bug) => {
    setSelectedBug(bug);
  };

  // Auto-hide tip
  useEffect(() => {
    if (sprint && sprint.status === 'active') {
      const interval = setInterval(() => {
        setShowTip(prev => !prev);
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [sprint]);

  const canDragDrop = () => {
    if (user?.role === 'admin' || user?.role === 'scrum_master') return true;
    if ((user?.role === 'developer' || user?.role === 'tester') && sprint?.status === 'active') return true;
    return false;
  };

  const isSprintLocked = () => {
    return sprint?.status !== 'active';
  };

  const canDeleteItems = () => {
    return user?.role === 'admin' || user?.role === 'scrum_master' || user?.role === 'tester';
  };

  const handleDragStart = (e, task) => {
    if (!canDragDrop()) {
      e.preventDefault();
      return;
    }
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    if (!canDragDrop()) {
      e.dataTransfer.dropEffect = 'none';
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const fetchSprintData = async () => {
    try {
      setLoading(true);

      const [sprintRes, tasksRes, bugsRes] = await Promise.all([
        sprintsAPI.getOne(id),
        sprintsAPI.getTasks(id, { skip: 0, limit: PAGE_SIZE }),
        sprintsAPI.getBugs(id, { skip: 0, limit: PAGE_SIZE }),
      ]);
      setSprint(sprintRes.data);
      console.log("2222222222222222222", tasksRes)
      const taskPayload = tasksRes.data || {};
      const bugPayload = bugsRes.data || {};

      const rawTasks = taskPayload.tasks || [];
      const rawBugs = bugPayload.bugs || [];
      console.log("rawTasks, rawBugs", rawTasks, rawBugs)

      const totalTasks = taskPayload.count ?? rawTasks.length;
      const totalBugs = bugPayload.count ?? rawBugs.length;

      setTaskTotal(totalTasks);
      setBugTotal(totalBugs);
      setTaskSkip(rawTasks.length);
      setBugSkip(rawBugs.length);
      setHasMore(
        rawTasks.length < totalTasks || rawBugs.length < totalBugs
      );

      // 🆕 Map tasks with team_testers
      const tasksWithUniqueId = rawTasks.map(task => ({
        ...task,
        unique_id: `task-${task.id}`,
        item_type: 'task',
        original_id: task.id,
        assigned_to_name: task.assigned_user?.name || null,
        team_testers: task.team_testers || [],  // 🆕 ADD TEAM TESTERS
      }));

      // 🆕 Map bugs with team_testers
      const bugsWithUniqueId = rawBugs
        .filter(bug => bug.sprint_id)
        .map(bug => {
          const assignedName = bug.in_progress_by_name || null;

          return {
            ...bug,
            unique_id: `bug-${bug.id}`,
            item_type: 'bug',
            original_id: bug.id,
            type: 'bug',
            status: bug.status,
            bug_workflow_status: bug.bug_workflow_status,
            assigned_to_name: assignedName,
            reported_by_name: bug.reported_by_name || null,
            story_points: null,
            estimated_hours: null,
            priority: bug.priority || 'medium',
            title: bug.title,
            description: bug.description || '',
            team_testers: bug.team_testers || [],  // 🆕 ADD TEAM TESTERS
          };
        });

      setTasks([...tasksWithUniqueId, ...bugsWithUniqueId]);
    } catch (error) {
      console.error('Error fetching sprint data:', error);
      toast.error('Failed to load sprint data');
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    try {
      setLoadingMore(true);

      const [tasksRes, bugsRes] = await Promise.all([
        taskSkip < taskTotal
          ? sprintsAPI.getTasks(id, { skip: taskSkip, limit: PAGE_SIZE })
          : Promise.resolve({ data: { tasks: [], count: taskTotal } }),
        bugSkip < bugTotal
          ? sprintsAPI.getBugs(id, { skip: bugSkip, limit: PAGE_SIZE })
          : Promise.resolve({ data: { bugs: [], count: bugTotal } }),
      ]);

      const taskPayload = tasksRes.data || {};
      const bugPayload = bugsRes.data || {};

      const newTasksRaw = taskPayload.tasks || [];
      const newBugsRaw = bugPayload.bugs || [];

      const newTasks = newTasksRaw.map(task => ({
        ...task,
        unique_id: `task-${task.id}`,
        item_type: 'task',
        original_id: task.id,
        assigned_to_name: task.assigned_user?.name || null,
        team_testers: task.team_testers || [],  // 🆕 ADD TEAM TESTERS
      }));

      const newBugs = newBugsRaw
        .filter(bug => bug.sprint_id)
        .map(bug => ({
          ...bug,
          unique_id: `bug-${bug.id}`,
          item_type: 'bug',
          original_id: bug.id,
          type: 'bug',
          status: bug.status,
          bug_workflow_status: bug.bug_workflow_status,
          assigned_to_name: bug.in_progress_by_name || null,
          story_points: null,
          estimated_hours: null,
          priority: bug.priority || 'medium',
          title: bug.title,
          description: bug.description || '',
          team_testers: bug.team_testers || [],  // 🆕 ADD TEAM TESTERS
        }));

      setTasks(prev => [...prev, ...newTasks, ...newBugs]);

      const newTaskSkip = taskSkip + newTasksRaw.length;
      const newBugSkip = bugSkip + newBugsRaw.length;

      setTaskSkip(newTaskSkip);
      setBugSkip(newBugSkip);

      setHasMore(
        newTaskSkip < taskTotal || newBugSkip < bugTotal
      );
    } catch (err) {
      console.error('Error loading more board items:', err);
      toast.error('Failed to load more items');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleDrop = async (e, newStatus) => {
    e.preventDefault();

    if (!canDragDrop()) {
      toast.error('Sprint must be active to move tasks');
      setDraggedTask(null);
      return;
    }

    if (!draggedTask || draggedTask.status === newStatus) {
      setDraggedTask(null);
      return;
    }

    if (user?.role === 'developer' && newStatus === 'testing') {
      toast.error('Only testers and admins can move tasks to Testing');
      setDraggedTask(null);
      return;
    }

    if (user?.role === 'developer' && newStatus === 'testing_failed') {
      toast.error('Only testers and admins can move tasks to Testing Failed');
      setDraggedTask(null);
      return;
    }

    if (user?.role === 'developer' && newStatus === 'production') {
      toast.error('Only testers and admins can move tasks to Production');
      setDraggedTask(null);
      return;
    }

    if (user?.role === 'developer' && newStatus === 'completed') {
      toast.error('Only testers and admins can move tasks to Completed');
      setDraggedTask(null);
      return;
    }

    if (newStatus === 'testing_failed' && user?.role !== 'tester' && user?.role !== 'admin') {
      toast.error('Only testers can move tasks to Testing Failed');
      setDraggedTask(null);
      return;
    }

    if (newStatus === 'production' && user?.role !== 'tester' && user?.role !== 'admin' && user?.role !== 'scrum_master') {
      toast.error('Only testers and admins and scrum_master can move items to Production');
      setDraggedTask(null);
      return;
    }

    try {
      const isBug = draggedTask.item_type === 'bug';
      const actualId = draggedTask.original_id || draggedTask.id;

      if (isBug) {
        await sprintsAPI.updateBugInSprint(id, actualId, { status: newStatus });
      } else {
        await tasksAPI.update(actualId, { status: newStatus });
      }

      setTasks(prevTasks =>
        prevTasks.map(task =>
          task.unique_id === draggedTask.unique_id
            ? { ...task, status: newStatus }
            : task
        )
      );

      const itemType = isBug ? 'Bug' : 'Task';
      toast.success(`${itemType} moved to ${newStatus.replace(/_/g, ' ')}`);
    } catch (error) {
      console.error('Error updating status:', error);
      const errorMsg = error.response?.data?.detail || 'Failed to update status';
      toast.error(errorMsg);
    } finally {
      setDraggedTask(null);
    }
  };

  const [confirmDelete, setConfirmDelete] = useState(null);

  const handleDeleteItem = (item) => {
    setConfirmDelete(item);
  };

  const confirmRemove = async () => {
    const item = confirmDelete;
    const itemType = item.item_type === 'bug' ? 'Bug' : 'Task';
    const actualId = item.original_id || item.id;

    try {
      if (item.item_type === 'bug') {
        await sprintsAPI.removeBug(id, actualId);
      } else {
        await sprintsAPI.removeTask(id, actualId);
      }

      setTasks(prev => prev.filter(t => t.unique_id !== item.unique_id));

      toast.success(`${itemType} removed successfully`);
    } catch (err) {
      toast.error("Failed to remove item.");
    } finally {
      setConfirmDelete(null);
    }
  };

  const getTasksByStatus = (status) => {
    let filtered = tasks.filter(task => task.status === status);

    if (filters.assignedUser) {
      filtered = filtered.filter(task =>
        task.assigned_to_name?.toLowerCase().includes(filters.assignedUser.toLowerCase())
      );
    }

    if (filters.status) {
      filtered = filtered.filter(task => task.status === filters.status);
    }

    return filtered;
  };

  const getUniqueUsers = () => {
    const users = new Set();

    tasks.forEach(task => {
      if (task.assigned_to_name) {
        users.add(task.assigned_to_name);
      }

      if (task.item_type === 'bug' && task.reported_by_name) {
        users.add(task.reported_by_name);
      }
    });

    return Array.from(users).sort();
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const clearFilters = () => {
    setFilters({ assignedUser: '', status: '' });
  };

  const getPriorityColor = (priority) => {
    const colors = {
      'low': 'border-gray-300 bg-gray-50',
      'medium': 'border-yellow-400 bg-yellow-50',
      'high': 'border-orange-400 bg-orange-50',
      'critical': 'border-red-500 bg-red-50',
    };
    return colors[priority] || 'border-gray-300';
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'bug': return '🐛';
      case 'bug_fix': return '🐛';
      case 'feature': return '✨';
      case 'development': return '💻';
      case 'testing': return '🧪';
      case 'enhancement': return '🚀';
      case 'documentation': return '📝';
      default: return '📋';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading sprint board...</p>
      </div>
    );
  };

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

  const isDragEnabled = canDragDrop();
  const sprintLocked = isSprintLocked();

  return (
    <div className="space-y-6">
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 text-center">
            <p className="font-semibold mb-4">
              Remove "{confirmDelete.title}" from sprint?
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 bg-gray-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={confirmRemove}
                className="px-4 py-2 bg-red-500 text-white rounded-lg"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bug Details Modal */}
      {selectedBug && (
        <BugDetailsModal
          bug={selectedBug}
          onClose={() => setSelectedBug(null)}
        />
      )}

      {/* Enhanced Header with Filters */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-6">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>

        <div className="relative">
          <Link
            to={`/sprints/${id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sprint Details
          </Link>

          {/* Sprint Info + Filters Row */}
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                {sprint.sprint_number && (
                  <span className="inline-flex items-center px-3 py-1.5 bg-slate-100 text-slate-700 text-sm font-bold rounded-lg border-2 border-slate-200">
                    #{sprint.sprint_number}
                  </span>
                )}
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
                  <Target className="h-4 w-4 text-white" />
                  <span className="text-xs font-bold text-white uppercase tracking-wide">
                    Kanban Board
                  </span>
                </div>
                <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide shadow-lg ${sprint.status === 'active'
                    ? 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white'
                    : sprint.status === 'completed'
                      ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white'
                      : 'bg-gradient-to-r from-slate-500 to-gray-600 text-white'
                  }`}>
                  {sprint.status}
                </span>
              </div>

              <h1 className="text-4xl font-bold text-slate-900 mb-1">{sprint.name}</h1>
              <div className="flex items-center gap-4">
                <p className="text-base text-slate-600">
                  Sprint: {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                </p>

                <div className="inline-flex items-center gap-2 bg-green-50 border border-green-300 rounded-lg px-3 py-1.5 animate-slide-in">
                  <Sparkles className="h-4 w-4 text-green-700 flex-shrink-0" />
                  <p className="text-medium font-medium text-green-800">
                    💡 Drag & drop tasks to update their status • Click on bugs to view details
                  </p>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <Filter className="w-5 h-5 text-slate-500" />

              <div className="flex items-center gap-2">
                <label className="text-sm font-semibold text-slate-700">User:</label>
                <select
                  name="assignedUser"
                  value={filters.assignedUser}
                  onChange={handleFilterChange}
                  className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors"
                >
                  <option value="">All Users</option>
                  {getUniqueUsers().map((userName) => (
                    <option key={userName} value={userName}>
                      {userName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-semibold text-slate-700">Status:</label>
                <select
                  name="status"
                  value={filters.status}
                  onChange={handleFilterChange}
                  className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors"
                >
                  <option value="">All Statuses</option>
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>

              {(filters.assignedUser || filters.status) && (
                <button
                  onClick={clearFilters}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 underline"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Sprint Status Messages */}
          {sprintLocked && user?.role !== 'admin' && (
            <div className="mb-4 bg-gradient-to-r from-yellow-50 to-amber-50 border-l-4 border-yellow-400 p-4 rounded-r-xl shadow-md">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Lock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-yellow-900 mb-1">Sprint is {sprint.status}!</p>
                  <p className="text-xs text-yellow-700">Tasks cannot be moved until the sprint is started by an admin.</p>
                </div>
              </div>
            </div>
          )}

          {sprintLocked && user?.role === 'admin' && (
            <div className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-400 p-4 rounded-r-xl shadow-md">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-blue-900 mb-1">Admin Mode</p>
                  <p className="text-xs text-blue-700">
                    You can move tasks even though the sprint is {sprint.status}.
                    {sprint.status === 'planned' && ' Consider starting the sprint to allow developers to work.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Summary Stats Card with Horizontal Scroll */}
      <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border-2 border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-[#FF3C1F] rounded-lg">
              <Target className="h-5 w-5 text-white" />
            </div>
            Sprint Summary
          </h3>
        </div>

        <div
          className="overflow-x-auto p-6"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#cbd5e1 #f1f5f9'
          }}
        >
          <style jsx>{`
            div::-webkit-scrollbar {
              height: 8px;
            }
            div::-webkit-scrollbar-track {
              background: #f1f5f9;
              border-radius: 4px;
            }
            div::-webkit-scrollbar-thumb {
              background: #cbd5e1;
              border-radius: 4px;
            }
            div::-webkit-scrollbar-thumb:hover {
              background: #94a3b8;
            }
          `}</style>

          <div className="flex gap-4 min-w-max">
            {columns.map((column) => {
              const columnItems = getTasksByStatus(column.id);
              const taskCount = columnItems.filter(item => item.item_type === 'task').length;
              const bugCount = columnItems.filter(item => item.item_type === 'bug').length;
              const storyPoints = columnItems
                .filter(item => item.item_type === 'task')
                .reduce((sum, task) => sum + (task.story_points || 0), 0);

              return (
                <div key={column.id} className="flex-shrink-0 w-64 text-center p-5 bg-white rounded-2xl border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
                  <div className="text-4xl font-black text-slate-900 mb-1">{columnItems.length}</div>
                  <div className="text-sm font-semibold text-slate-600 mb-2">{column.title}</div>
                  <div className="flex items-center justify-center gap-2 text-xs mb-2 flex-wrap">
                    {taskCount > 0 && (
                      <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded font-bold">
                        {taskCount} Task{taskCount !== 1 ? 's' : ''}
                      </span>
                    )}
                    {bugCount > 0 && (
                      <span className="px-2 py-1 bg-red-50 text-red-700 rounded font-bold">
                        {bugCount} Bug{bugCount !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  {storyPoints > 0 && (
                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-purple-50 rounded-lg border border-purple-100">
                      <span className="text-xs font-bold text-purple-700">{storyPoints} SP</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Kanban Board Card with Horizontal Scroll */}
      <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border-2 border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-blue-500 rounded-lg">
              <Target className="h-5 w-5 text-white" />
            </div>
            Task Board
          </h3>
        </div>

        <div
          className="p-6 overflow-x-auto"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#cbd5e1 #f1f5f9'
          }}
        >
          <style jsx>{`
            div::-webkit-scrollbar {
              height: 8px;
            }
            div::-webkit-scrollbar-track {
              background: #f1f5f9;
              border-radius: 4px;
            }
            div::-webkit-scrollbar-thumb {
              background: #cbd5e1;
              border-radius: 4px;
            }
            div::-webkit-scrollbar-thumb:hover {
              background: #94a3b8;
            }
          `}</style>

          <div className="flex gap-4" style={{ width: 'max-content' }}>
            {columns
              .filter(column => !filters.status || column.id === filters.status)
              .map((column) => {
                const columnTasks = getTasksByStatus(column.id);
                const ColumnIcon = column.icon;

                // Hide testing_failed column for developers if empty
                if (column.id === 'testing_failed' && user?.role === 'developer' && columnTasks.length === 0) {
                  return null;
                }

                return (
                  <div
                    key={column.id}
                    className={`flex-shrink-0 w-80 ${!isDragEnabled ? 'opacity-75' : ''}`}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, column.id)}
                  >
                    {/* Column Header */}
                    <div className={`bg-gradient-to-r ${column.color} rounded-t-2xl px-5 py-4 shadow-lg relative`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                            <ColumnIcon className="h-5 w-5 text-white" />
                          </div>
                          <h3 className="font-bold text-white">{column.title}</h3>
                        </div>
                        <span className="px-3 py-1.5 bg-white rounded-lg text-xs font-black text-slate-900 shadow-md">
                          {columnTasks.length}
                        </span>
                      </div>
                      {sprintLocked && user?.role !== 'admin' && (
                        <div className="absolute top-3 right-3">
                          <Lock className="h-4 w-4 text-white/60" />
                        </div>
                      )}
                    </div>

                    {/* Column Body with Vertical Scroll */}
                    <div
                      className="bg-gradient-to-b from-slate-50 to-slate-100 rounded-b-2xl p-4 h-[600px] overflow-y-auto space-y-3 border-2 border-slate-200 border-t-0"
                      style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#cbd5e1 #f1f5f9'
                      }}
                    >
                      <style jsx>{`
                      div::-webkit-scrollbar {
                        width: 6px;
                      }
                      div::-webkit-scrollbar-track {
                        background: #f1f5f9;
                        border-radius: 3px;
                      }
                      div::-webkit-scrollbar-thumb {
                        background: #cbd5e1;
                        border-radius: 3px;
                      }
                      div::-webkit-scrollbar-thumb:hover {
                        background: #94a3b8;
                      }
                    `}</style>

                      {columnTasks.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="inline-flex p-4 bg-white rounded-2xl shadow-sm mb-3">
                            <ColumnIcon className="h-8 w-8 text-slate-300" />
                          </div>
                          <p className="text-xs font-medium text-slate-400">No tasks</p>
                        </div>
                      ) : (
                        columnTasks.map((task) => (
                          <div
                            key={task.unique_id}
                            draggable={isDragEnabled}
                            onDragStart={(e) => handleDragStart(e, task)}
                            className={`bg-white rounded-xl shadow-md hover:shadow-xl p-4 border-l-4 ${getPriorityColor(task.priority)} ${isDragEnabled ? 'cursor-move' : 'cursor-default'
                              } transition-all ${!isDragEnabled && sprintLocked ? 'opacity-60' : ''} ${deletingItem === task.unique_id ? 'opacity-50 pointer-events-none' : ''
                              }`}
                          >
                            {/* Task Header with Delete Button */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-2">
                                {task.item_type === 'bug' ? (
                                  <div className="p-1 bg-red-50 rounded">
                                    <Bug className="h-4 w-4 text-red-600" />
                                  </div>
                                ) : (
                                  <span className="text-xl">{getTypeIcon(task.type)}</span>
                                )}
                                <span className="text-xs font-mono font-bold text-slate-400">
                                  #{task.original_id}
                                </span>
                                {task.item_type === 'bug' && (
                                  <span className="text-[10px] font-black px-2 py-0.5 bg-red-100 text-red-700 rounded">
                                    BUG
                                  </span>
                                )}
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-1">
                                {task.priority === 'critical' && (
                                  <span className="inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-black bg-red-100 text-red-700 border border-red-200">
                                    CRITICAL
                                  </span>
                                )}

                                {/* Delete Button - Only for Admin/Scrum Master */}
                                {canDeleteItems() && (
                                  <button
                                    onClick={() => handleDeleteItem(task)}
                                    disabled={deletingItem === task.unique_id}
                                    className="p-1.5 hover:bg-red-50 rounded-lg transition-colors group"
                                    title={`Remove ${task.item_type === 'bug' ? 'bug' : 'task'} from sprint`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-red-600" />
                                  </button>
                                )}

                                {sprintLocked && user?.role !== 'admin' && (
                                  <Lock className="h-3 w-3 text-slate-400" />
                                )}
                              </div>
                            </div>

                            {/* Task Title */}
                            {task.item_type === 'bug' ? (
                              <div
                                onClick={() => handleBugClick(task)}
                                className="block font-bold text-slate-900 mb-3 leading-tight line-clamp-2 cursor-pointer hover:text-red-600 transition-colors"
                              >
                                {task.title}
                              </div>
                            ) : (
                              <Link
                                to={`/tasks/${task.original_id}`}
                                state={{
                                  from: `/sprints/${id}/board`,
                                  fromLabel: `${sprint.name} Board`
                                }}
                                className="block font-bold text-slate-900 hover:text-[#FF3C1F] mb-3 transition-colors leading-tight line-clamp-2"
                              >
                                {task.title}
                              </Link>
                            )}

                            {/* Task Meta */}
                            <div className="space-y-2">
                              {task.assigned_to_name && (
                                <div className="flex items-center gap-2 text-xs">
                                  <div className="p-1 bg-indigo-50 rounded">
                                    <User className="h-3 w-3 text-indigo-600" />
                                  </div>
                                  <span className="truncate font-semibold text-slate-700">{task.assigned_to_name}</span>
                                  {task.item_type === 'task' && task.team_testers?.length > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                      <div className="p-1 bg-green-50 rounded">
                                        <AlertCircle className="h-3 w-3 text-green-600" />
                                      </div>
                                      <span className="truncate font-medium text-slate-700">
                                        Tester{task.team_testers.length > 1 ? 's' : ''}:{' '}
                                        {task.team_testers.map(t => t.name).join(', ')}
                                      </span>
                                    </div>
                                  )}
                                  {task.item_type === 'bug' && task.reported_by_name && (
                                    <div className="flex items-center text-xs">
                                      <div className="p-1 bg-orange-50 rounded">
                                        <AlertCircle className="h-3 w-3 text-orange-600" />
                                      </div>
                                      <span className="truncate font-medium text-slate-600">
                                        Tester: {task.reported_by_name}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}



                              <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                                {task.story_points && (
                                  <div className="flex items-center gap-1.5 px-2 py-1 bg-purple-50 rounded-lg border border-purple-100">
                                    <Target className="h-3 w-3 text-purple-600" />
                                    <span className="font-bold text-purple-700">{task.story_points} SP</span>
                                  </div>
                                )}
                                {task.estimated_hours && (
                                  <div className="flex items-center gap-1.5 px-2 py-1 bg-amber-50 rounded-lg border border-amber-100">
                                    <Clock className="h-3 w-3 text-amber-600" />
                                    <span className="font-bold text-amber-700">{task.estimated_hours}h</span>
                                  </div>
                                )}
                                <span className={`text-[10px] font-black uppercase tracking-wide ${task.priority === 'critical' ? 'text-red-600' :
                                    task.priority === 'high' ? 'text-orange-600' :
                                      task.priority === 'medium' ? 'text-yellow-600' :
                                        'text-gray-600'
                                  }`}>
                                  {task.priority}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Load More Button */}
        {hasMore && (
          <div className="flex justify-center p-4">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
            >
              {loadingMore ? (
                <>
                  <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                  Loading...
                </>
              ) : (
                <>See more items</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SprintBoard;
