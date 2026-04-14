import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { sprintsAPI, projectsAPI } from '../../services/api';
import { 
  Plus, Calendar, Target, CheckCircle, Clock, 
  Play, CheckSquare, Edit, Trash2, AlertCircle, TrendingUp, Zap, Sparkles, Filter
} from 'lucide-react';
import SprintForm from './SprintForm';

const Sprints = () => {
  const { user } = useAuth();
  const [sprints, setSprints] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSprint, setEditingSprint] = useState(null);
  const [filter, setFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('');
  
  const [pageSize] = useState(5);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, [filter, projectFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);

      const sprintParams = {
        ...(filter !== 'all' ? { status: filter } : {}),
        ...(projectFilter ? { project_id: projectFilter } : {}),
        skip: 0,
        limit: pageSize,
      };

      const [sprintsRes, projectsRes] = await Promise.all([
        sprintsAPI.getAll(sprintParams),
        projectsAPI.getAll()
      ]);

      const data = sprintsRes.data;

      let pageSprints = [];
      let total = 0;

      if (Array.isArray(data)) {
        pageSprints = data;
        total = data.length;
      } else if (data && typeof data === 'object') {
        pageSprints = data.sprints || [];
        total = data.count ?? pageSprints.length;
      }

      setSprints(pageSprints);
      setTotalCount(total);
      setHasMore(pageSprints.length < total);

      setProjects(projectsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    try {
      setLoadingMore(true);

      const params = {
        ...(filter !== 'all' ? { status: filter } : {}),
        ...(projectFilter ? { project_id: projectFilter } : {}),
        skip: sprints.length,
        limit: pageSize,
      };

      const res = await sprintsAPI.getAll(params);
      const data = res.data;

      let newSprints = [];
      let total = totalCount;

      if (Array.isArray(data)) {
        newSprints = data;
        total = data.length;
      } else if (data && typeof data === 'object') {
        newSprints = data.sprints || [];
        total = data.count ?? totalCount;
      }

      setTotalCount(total);

      setSprints(prev => {
        const prevSafe = Array.isArray(prev) ? prev : [];
        const combined = [...prevSafe, ...newSprints];
        setHasMore(combined.length < total);
        return combined;
      });
    } catch (err) {
      console.error('Error loading more sprints:', err);
      alert('Failed to load more sprints');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleCreateEdit = () => {
    fetchData();
    setShowForm(false);
    setEditingSprint(null);
  };

  const handleEdit = (sprint) => {
    console.log("Editing sprint:", sprint)
    setEditingSprint(sprint);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this sprint?')) return;
    
    try {
      await sprintsAPI.delete(id);
      fetchData();
    } catch (error) {
      console.error('Error deleting sprint:', error);
      alert('Failed to delete sprint');
    }
  };

  const handleStartSprint = async (id) => {
    if (!window.confirm('Start this sprint? This will change its status to Active.')) return;
    
    try {
      await sprintsAPI.start(id);
      fetchData();
    } catch (error) {
      console.error('Error starting sprint:', error);
      alert('Failed to start sprint');
    }
  };

  const handleCompleteSprint = async (id) => {
    if (!window.confirm('Complete this sprint? This will close all tasks and mark the sprint as completed.')) return;
    
    try {
      await sprintsAPI.complete(id);
      fetchData();
    } catch (error) {
      console.error('Error completing sprint:', error);
      alert('Failed to complete sprint');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'planning':
        return 'bg-gradient-to-r from-slate-500 to-gray-600 text-white shadow-lg shadow-slate-500/30';
      case 'active':
        return 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white shadow-lg shadow-red-500/30';
      case 'completed':
        return 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30';
      default:
        return 'bg-gradient-to-r from-slate-500 to-gray-600 text-white shadow-lg shadow-slate-500/30';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'planning': return <Clock className="h-4 w-4" />;
      case 'active': return <Play className="h-4 w-4" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getProjectName = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    return project?.title || 'Unknown Project';
  };

  const calculateProgress = (sprint) => {
    console.log("Calculating progress for sprint:", sprint);
    if (!sprint.total_tasks || sprint.total_tasks === 0) return 0;
    return Math.round((sprint.completed_tasks / sprint.total_tasks) * 100);
  };

  const isAdmin = 
    user?.role === 'admin' || 
    user?.role === 'product_owner' || 
    user?.role === 'scrum_master';

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading sprints...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Enhanced Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-6">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>
        
        <div className="relative flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
              <Target className="h-4 w-4 text-white" />
              <span className="text-xs font-bold text-white uppercase tracking-wide">
                Sprints
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 shadow-sm">
              <Zap className="h-3 w-3 text-amber-500" />
              <span className="text-xs font-medium text-slate-700">
                {totalCount} Total
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Filters Inline */}
            <Filter className="w-5 h-5 text-slate-500" />

            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-slate-700">Status:</label>
              <div className="flex gap-2">
                {['all', 'planning', 'active', 'completed'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                      filter === f
                        ? 'bg-[#FF3C1F] text-white shadow-lg'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border-2 border-slate-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-slate-700">Project:</label>
              <select
                className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            {(projectFilter || filter !== 'all') && (
              <button
                onClick={() => {
                  setProjectFilter('');
                  setFilter('all');
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 underline"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        <div className="relative flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Sprints</h1>
            <p className="text-base text-slate-600">
              {isAdmin ? 'Manage your project sprints' : 'View sprint progress and tasks'}
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
            >
              <Plus className="h-5 w-5" /> New Sprint
            </button>
          )}
        </div>
      </div>

      {/* Sprint Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl bg-white shadow-2xl rounded-3xl border-2 border-slate-200">
            <SprintForm
              sprint={editingSprint}
              projects={projects}
              onSuccess={handleCreateEdit}
              onCancel={() => {
                setShowForm(false);
                setEditingSprint(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Sprints Grid */}
      {sprints.length === 0 ? (
        <div className="text-center py-20 bg-gradient-to-br from-white to-slate-50 rounded-3xl border-2 border-dashed border-slate-200 shadow-lg">
          <div className="inline-flex p-5 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl mb-6">
            <Target className="h-16 w-16 text-slate-400" />
          </div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">No sprints found</h3>
          <p className="text-slate-600 mb-6">
            {projectFilter 
              ? 'No sprints found for the selected project and filters.' 
              : isAdmin 
                ? 'Get started by creating a new sprint.' 
                : 'No sprints available yet.'}
          </p>
          {projectFilter && (
            <button
              onClick={() => {
                setProjectFilter('');
                setFilter('all');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF3C1F] text-white font-bold rounded-lg hover:bg-[#E63516] transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {sprints.map((sprint) => {
            const progress = calculateProgress(sprint);
            
            return (
              <div
                key={sprint.id}
                className="group bg-gradient-to-br from-white to-slate-50 overflow-hidden shadow-lg hover:shadow-2xl rounded-3xl border-2 border-slate-200 hover:border-slate-300 transition-all"
              >
                <div className="p-8">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {sprint.sprint_number && (
                          <span className="inline-flex items-center px-3 py-1 bg-slate-100 text-slate-700 text-sm font-bold rounded-lg border-2 border-slate-200">
                            #{sprint.sprint_number}
                          </span>
                        )}
                        <Link
                          to={`/sprints/${sprint.id}`}
                          className="text-2xl font-bold text-slate-900 hover:text-[#FF3C1F] transition-colors"
                        >
                          {sprint.name}
                        </Link>
                      </div>
                      <p className="text-sm text-slate-500 font-medium">
                        {getProjectName(sprint.project_id)}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide ${getStatusColor(sprint.status)}`}>
                      {getStatusIcon(sprint.status)}
                      <span>{sprint.status}</span>
                    </span>
                  </div>

                  {/* Goal (previously Description) */}
                  {sprint.goal && (
                    <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed">
                      {sprint.goal}
                    </p>
                  )}

                  {/* Progress Bar */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="font-bold text-slate-700">Progress</span>
                      <span className="text-2xl font-black text-slate-900">{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden shadow-inner">
                      <div
                        className="bg-gradient-to-r from-[#FF3C1F] to-red-600 h-3 rounded-full transition-all duration-500 shadow-lg"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-medium">
                      <span>{sprint.completed_tasks} completed</span>
                      <span>{sprint.total_tasks} total tasks</span>
                    </div>
                  </div>

                  {/* Dates - Moved to bottom */}
                  <div className="flex items-center gap-4 mb-4">
                    <div className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                      <Calendar className="h-4 w-4 text-emerald-600" />
                      <span className="text-xs font-bold text-emerald-700">{new Date(sprint.start_date).toLocaleDateString()}</span>
                    </div>
                    <span className="text-slate-400 font-bold">→</span>
                    <div className="inline-flex items-center gap-2 px-3 py-2 bg-rose-50 border border-rose-100 rounded-lg">
                      <Calendar className="h-4 w-4 text-rose-600" />
                      <span className="text-xs font-bold text-rose-700">{new Date(sprint.end_date).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-6 border-t-2 border-slate-100">
                    <div className="flex gap-3">
                      <Link
                        to={`/sprints/${sprint.id}`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-[#FF3C1F] hover:text-[#E63516] transition-colors"
                      >
                        View Details →
                      </Link>
                      <Link
                        to={`/sprints/${sprint.id}/board`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        Board 📋
                      </Link>
                    </div>
                    
                    {isAdmin && (
                      <div className="flex gap-2">
                        {sprint.status === 'planning' && (
                          <button
                            onClick={() => handleStartSprint(sprint.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-transparent text-xs font-bold rounded-lg text-white bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 shadow-lg"
                          >
                            <Play className="h-3 w-3" />
                            Start
                          </button>
                        )}
                        {sprint.status === 'active' && (
                          <button
                            onClick={() => handleCompleteSprint(sprint.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-transparent text-xs font-bold rounded-lg text-white bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 shadow-lg"
                          >
                            <CheckSquare className="h-3 w-3" />
                            Complete
                          </button>
                        )}
                        <button
                          onClick={() => handleEdit(sprint)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-slate-300 text-xs font-bold rounded-lg text-slate-700 bg-white hover:bg-slate-50"
                        >
                          <Edit className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(sprint.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-transparent text-xs font-bold rounded-lg text-white bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 shadow-lg"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* See more button */}
      {hasMore && sprints.length > 0 && (
        <div className="flex justify-center mt-4">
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
              <>See more sprints</>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default Sprints;