import React, { useEffect, useState } from 'react';
import { useParams, useNavigate , useLocation} from 'react-router-dom';
import { tasksAPI, projectsAPI, authAPI } from '../../services/api';
import { ArrowLeft, BadgeCheck, Clock, GitCommit, MessageCircle, Loader2, User, Calendar, Flag, Briefcase, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import SubTasks from '../../components/common/SubTasks';

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from || '/sprints';
  const fromLabel = location.state?.fromLabel || 'Sprints';


  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [assignedUser, setAssignedUser] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  // ========== TIME CALCULATION UTILITIES ==========
 // ✅ ONLY ONE useEffect, and log the REAL id
  useEffect(() => {
    console.log('Fetching task details for ID:', id);
    console.log('Came from:', fromPath, fromLabel);
    fetchTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const calculatePlannedEndDate = (createdAt, estimatedHours) => {
    if (!createdAt || !estimatedHours) return null;
    const startDate = new Date(createdAt);
    const endDate = new Date(startDate.getTime() + estimatedHours * 60 * 60 * 1000);
    return endDate;
  };

  const calculateActualHours = (createdAt, completedAt) => {
    if (!createdAt || !completedAt) return null;
    const start = new Date(createdAt);
    const end = new Date(completedAt);
    const diffMs = end - start;
    return Math.round(diffMs / (1000 * 60 * 60));
  };

  const formatTimeDifference = (hours) => {
    if (!hours && hours !== 0) return '';
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    
    if (days > 0) {
      return `${days}d ${remainingHours}h`;
    }
    return `${remainingHours}h`;
  };

  const getExtraTime = (estimatedHours, actualHours) => {
    if (!estimatedHours || !actualHours) return null;
    return actualHours - estimatedHours;
  };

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
    console.log('Fetching task details for ID:', fromPath);
    console.log('Came from:', fromLabel);
    fetchTask();
  }, [id]);

  const fetchTask = async () => {
    try {
      const res = await tasksAPI.getOne(id);
      setTask(res.data);

      if (res.data.project_id) {
        const projectRes = await projectsAPI.getOne(res.data.project_id);
        setProject(projectRes.data);
      }

      if (res.data.assigned_to) {
        const usersRes = await authAPI.getUsers();
        const user = usersRes.data.find((u) => u.id === res.data.assigned_to);
        setAssignedUser(user);
      }

      const commentsRes = await tasksAPI.getComments(id);
      setComments(commentsRes.data);
    } catch (err) {
      console.error('Error fetching task details:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30';
      case 'in_progress':
        return 'bg-gradient-to-r from-blue-500 to-cyan-600 text-white shadow-lg shadow-blue-500/30';
      case 'ready_for_testing':
        return 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30';
      case 'testing':
        return 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg shadow-orange-500/30';
      case 'bug_reported':
        return 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/30';
      default:
        return 'bg-gradient-to-r from-slate-500 to-gray-600 text-white shadow-lg shadow-slate-500/30';
    }
  };

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getTypeStyle = (type) => {
    switch (type) {
      case 'feature':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'bug':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'enhancement':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center mt-32">
        <Loader2 className="h-12 w-12 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-600 font-medium">Loading task details...</p>
      </div>
    );
  if (!task)
    return (
      <div className="text-center mt-20">
        <div className="inline-flex p-4 bg-red-50 rounded-2xl mb-4">
          <MessageCircle className="h-12 w-12 text-red-600" />
        </div>
        <p className="text-xl font-semibold text-red-600">Task not found</p>
      </div>
    );

  // Calculate time tracking data
  const isCompleted = task.status === 'completed';
  const plannedEndDate = calculatePlannedEndDate(task.created_at, task.estimated_hours);
  const actualHours = isCompleted && task.completed_at 
    ? calculateActualHours(task.created_at, task.completed_at)
    : calculateActualHours(task.created_at, new Date());
  const extraTime = isCompleted && task.completed_at 
    ? getExtraTime(task.estimated_hours, actualHours) 
    : null;

  return (
    <div className="max-w-6xl mx-auto mt-6 px-4 pb-12">
      {/* Back Button */}
      <button
        onClick={() => navigate(fromPath)}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all mb-6 shadow-sm hover:shadow"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {fromLabel}
      </button>

      {/* Main Task Card */}
      <div className="bg-gradient-to-br from-white to-slate-50 shadow-xl border border-slate-200/60 rounded-3xl overflow-hidden mb-8">
        {/* Header Section with Gradient */}
        <div className="bg-gradient-to-r from-[#FF3C1F] via-red-600 to-orange-600 px-8 py-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <span
                  className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold uppercase tracking-wide ${getStatusStyle(
                    task.status
                  )}`}
                >
                  {task.status === 'completed' && <BadgeCheck className="h-4 w-4 mr-2" />}
                  {task.status.replace(/_/g, ' ')}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                {task.title}
              </h1>
              {task.description && (
                <p className="text-red-50 text-base leading-relaxed max-w-3xl">
                  {task.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Time Tracking Section */}
        <div className="px-8 pt-6">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border-2 border-blue-200 shadow-sm mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-100 rounded-xl">
                <Clock className="h-5 w-5 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Time Tracking</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Started */}
              <div className="bg-white rounded-xl p-4 border border-blue-100">
                <p className="text-xs font-semibold text-blue-600 mb-1">Started</p>
                <p className="text-sm font-bold text-slate-900">{formatDate(task.created_at)}</p>
              </div>

              {/* Planned End */}
              <div className="bg-white rounded-xl p-4 border border-orange-100">
                <p className="text-xs font-semibold text-orange-600 mb-1">
                  Planned End ({task.estimated_hours || 0}h)
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {plannedEndDate ? formatDate(plannedEndDate) : 'Not set'}
                </p>
              </div>

              {/* Completed - Only show if task is actually completed */}
              {isCompleted && task.completed_at ? (
                <div className="bg-white rounded-xl p-4 border border-green-100">
                  <p className="text-xs font-semibold text-green-600 mb-1">
                    Completed ({actualHours}h)
                  </p>
                  <p className="text-sm font-bold text-slate-900">{formatDate(task.completed_at)}</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl p-4 border border-orange-100">
                  <p className="text-xs font-semibold text-orange-600 mb-1">
                    In Progress ({actualHours}h)
                  </p>
                  <p className="text-sm font-bold text-slate-900">Not completed yet</p>
                </div>
              )}
            </div>

            {/* Time Status Indicator */}
            {isCompleted && extraTime !== null && task.completed_at ? (
              <div className="pt-4 border-t border-blue-200">
                {extraTime > 0 ? (
                  <div className="flex items-center gap-2 text-red-700">
                    <AlertCircle className="h-5 w-5" />
                    <span className="text-sm font-bold">
                      Took {formatTimeDifference(extraTime)} over estimate
                    </span>
                  </div>
                ) : extraTime < 0 ? (
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle className="h-5 w-5" />
                    <span className="text-sm font-bold">
                      Completed {formatTimeDifference(Math.abs(extraTime))} under estimate
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-blue-700">
                    <CheckCircle className="h-5 w-5" />
                    <span className="text-sm font-bold">Completed on time</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="pt-4 border-t border-blue-200">
                <div className="flex items-center gap-2 text-orange-700">
                  <AlertCircle className="h-5 w-5" />
                  <span className="text-sm font-bold">
                    Task in progress
                    {task.estimated_hours && actualHours > task.estimated_hours && (
                      <span className="text-red-600"> • Over estimate by {formatTimeDifference(actualHours - task.estimated_hours)}</span>
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Details Grid */}
        <div className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {/* Type Card */}
            <div className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-purple-100 rounded-xl">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type</p>
              </div>
              <span className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold border-2 ${getTypeStyle(task.type)}`}>
                {task.type}
              </span>
            </div>

            {/* Priority Card */}
            <div className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-red-100 rounded-xl">
                  <Flag className="h-5 w-5 text-red-600" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Priority</p>
              </div>
              <span className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold border-2 capitalize ${getPriorityStyle(task.priority)}`}>
                {task.priority}
              </span>
            </div>

            {/* Estimated Hours Card */}
            <div className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-100 rounded-xl">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estimated Time</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {task.estimated_hours ? `${task.estimated_hours}h` : 'Not set'}
              </p>
            </div>

            {/* Project Card */}
            <div className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-indigo-100 rounded-xl">
                  <Briefcase className="h-5 w-5 text-indigo-600" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Project</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {project?.name || project?.title || 'No project assigned'}
              </p>
            </div>

            {/* Assigned To Card */}
            <div className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-green-100 rounded-xl">
                  <User className="h-5 w-5 text-green-600" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Assigned To</p>
              </div>
              <div className="flex items-center gap-2">
                {assignedUser ? (
                  <>
                    <div className="w-8 h-8 bg-[#FF3C1F] rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {assignedUser.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-base font-semibold text-slate-900">{assignedUser.name}</span>
                  </>
                ) : (
                  <span className="text-base text-slate-500">Unassigned</span>
                )}
              </div>
            </div>

            {/* Task ID Card */}
            <div className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-slate-100 rounded-xl">
                  <GitCommit className="h-5 w-5 text-slate-600" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Task ID</p>
              </div>
              <p className="text-base font-mono font-semibold text-slate-900">#{task.id}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-tasks Section */}
      <div className="mb-8">
        <SubTasks parentTaskId={id} onUpdate={fetchTask} />
      </div>

      {/* Comments Section */}
      <div className="bg-gradient-to-br from-white to-slate-50 shadow-xl border border-slate-200/60 rounded-3xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-[#FF3C1F] to-orange-600 rounded-xl shadow-lg">
            <MessageCircle className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-slate-900">Comments</h3>
        </div>

        {comments.length > 0 ? (
          <div className="space-y-4">
            {comments.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl p-5 border-2 border-slate-100 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-[#FF3C1F] rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                    {(c.user?.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900 mb-1">{c.user?.name || 'User'}</p>
                    <p className="text-slate-700 leading-relaxed">{c.content}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="inline-flex p-4 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl mb-4">
              <MessageCircle className="h-12 w-12 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium mb-1">No comments yet</p>
            <p className="text-sm text-slate-500">Be the first to add a comment</p>
          </div>
        )}
      </div>

      {/* Action Button */}
      <div className="mt-8 flex justify-center">
        <button
          onClick={() => navigate(fromPath)}
          className="px-8 py-3 bg-[#FF3C1F] text-white rounded-xl text-base font-semibold hover:bg-[#E63516] shadow-lg hover:shadow-xl transition-all"
        >
          Back to {fromLabel}
        </button>
      </div>
    </div>
  );
};

export default TaskDetails;