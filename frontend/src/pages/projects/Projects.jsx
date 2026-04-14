import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectsAPI, authAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Plus, 
  Calendar, 
  FolderGit2, 
  Circle, 
  Sparkles, 
  TrendingUp, 
  Clock,
  Edit,
  Trash2,
  X,
  AlertTriangle,
  Save,
  Users
} from 'lucide-react';
import toast from 'react-hot-toast';

const Projects = () => {
  const { user } = useAuth();
  
  const [deleteModal, setDeleteModal] = useState({ show: false, project: null });
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);

  const [pageSize] = useState(10);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Edit Modal States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    client_id: null,
    status: 'active',
    start_date: '',
    end_date: '',
  });
  const [projectErrors, setProjectErrors] = useState({});

  const fetchProjects = async (initial = false) => {
    try {
      if (initial) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const res = await projectsAPI.getAll({
        skip: initial ? 0 : projects.length,
        limit: pageSize,
      });

      const newProjects = res.data || [];

      if (initial) {
        setProjects(newProjects);
      } else {
        setProjects((prev) => [...prev, ...newProjects]);
      }

      setHasMore(newProjects.length === pageSize);
    } catch (error) {
      console.error('Error fetching projects:', error);
      toast.error('Failed to load projects');
    } finally {
      if (initial) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    }
  };

  // Fetch clients
  const fetchClients = async () => {
    try {
      const res = await authAPI.getClients();
      setClients(res.data || []);
    } catch (error) {
      console.error('Error fetching clients:', error);
    }
  };

  useEffect(() => {
    fetchProjects(true);
    fetchClients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getStatusStyles = (status) => {
    switch (status) {
      case 'completed':
        return {
          badge: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30',
          glow: 'from-emerald-500/20 to-green-500/20',
        };
      case 'on_hold':
        return {
          badge: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30',
          glow: 'from-amber-500/20 to-orange-500/20',
        };
      case 'in_progress':
      case 'active':
        return {
          badge: 'bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white shadow-lg shadow-red-500/30',
          glow: 'from-[#FF3C1F]/20 to-red-500/20',
        };
      default:
        return {
          badge: 'bg-gradient-to-r from-slate-500 to-gray-600 text-white shadow-lg shadow-slate-500/30',
          glow: 'from-slate-500/20 to-gray-500/20',
        };
    }
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'product_owner' || user?.role === 'scrum_master';

  const handleEdit = (project, e) => {
    e.stopPropagation();
    setEditingProject(project);
    setProjectForm({
      title: project.title || project.name || '',
      description: project.description || '',
      client_id: project.client_id || null,
      status: project.status || 'active',
      start_date: project.start_date || '',
      end_date: project.end_date || '',
    });
    setShowEditModal(true);
    setProjectErrors({});
  };

  const handleDeleteClick = (project, e) => {
    e.stopPropagation();
    setDeleteModal({ show: true, project });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.project) return;

    try {
      await projectsAPI.delete(deleteModal.project.id);
      toast.success('Project deleted successfully!');
      setProjects(projects.filter(p => p.id !== deleteModal.project.id));
      setDeleteModal({ show: false, project: null });
    } catch (error) {
      console.error('Error deleting project:', error);
      toast.error('Failed to delete project');
    }
  };

  const validateProjectForm = () => {
    const e = {};
    if (!projectForm.title.trim()) e.title = 'Title is required';
    if (!projectForm.description.trim()) e.description = 'Description is required';
    if (!projectForm.status) e.status = 'Status is required';
    setProjectErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleUpdateProject = async () => {
    if (!validateProjectForm()) return;

    try {
      await projectsAPI.update(editingProject.id, projectForm);
      toast.success('Project updated successfully!');
      
      setProjects(projects.map(p => 
        p.id === editingProject.id 
          ? { ...p, ...projectForm } 
          : p
      ));
      
      setShowEditModal(false);
      setEditingProject(null);
      setProjectForm({
        title: '',
        description: '',
        client_id: null,
        status: 'active',
        start_date: '',
        end_date: '',
      });
      setProjectErrors({});
    } catch (error) {
      console.error('Error updating project:', error);
      toast.error('Failed to update project');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading projects...</p>
      </div>
    );
  }

  const activeProjects = projects.filter(p => p.status === 'active' || p.status === 'in_progress');
  const completedProjects = projects.filter(p => p.status === 'completed');
  const onHoldProjects = projects.filter(p => p.status === 'on_hold');

  return (
    <div className="space-y-8 pb-8">
      {/* Enhanced Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-6">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-32 h-32 bg-gradient-to-tr from-red-500/10 to-pink-500/10 rounded-full blur-2xl"></div>
        
        <div className="relative flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
              <FolderGit2 className="h-4 w-4 text-white" />
              <span className="text-xs font-bold text-white uppercase tracking-wide">
                Portfolio
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 shadow-sm">
              <TrendingUp className="h-3 w-3 text-emerald-500" />
              <span className="text-xs font-medium text-slate-700">{projects.length} Total</span>
            </span>

            {/* Stats Overview Inline */}
            {projects.length > 0 && (
              <>
                <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-red-100 shadow-sm">
                  <div className="p-1 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded">
                    <Clock className="h-3 w-3 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{activeProjects.length}</p>
                    <p className="text-[10px] text-slate-500 uppercase">Active</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-emerald-100 shadow-sm">
                  <div className="p-1 bg-gradient-to-br from-emerald-500 to-green-600 rounded">
                    <Circle className="h-3 w-3 text-white fill-current" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{completedProjects.length}</p>
                    <p className="text-[10px] text-slate-500 uppercase">Completed</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-lg border border-amber-100 shadow-sm">
                  <div className="p-1 bg-gradient-to-br from-amber-500 to-orange-600 rounded">
                    <Circle className="h-3 w-3 text-white fill-current" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{onHoldProjects.length}</p>
                    <p className="text-[10px] text-slate-500 uppercase">On Hold</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {isAdmin && (
            <Link
              to="/projects/new"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
            >
              <Plus className="h-5 w-5" /> New Project
            </Link>
          )}
        </div>

        <div className="relative">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Projects</h1>
          <p className="text-base text-slate-600">
            Overview of your current and upcoming projects
          </p>
        </div>
      </div>

      {/* Content */}
      {projects.length === 0 ? (
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl border-2 border-dashed border-slate-200 py-20 text-center shadow-lg">
          <div className="inline-flex p-5 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl mb-6">
            <FolderGit2 className="h-16 w-16 text-slate-400" />
          </div>
          <p className="text-xl font-semibold text-slate-700 mb-2">No projects found</p>
          <p className="text-slate-500 mb-6">
            {isAdmin 
              ? 'Get started by creating your first project' 
              : 'No projects available at the moment'}
          </p>
          {isAdmin && (
            <Link
              to="/projects/new"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
            >
              <Plus className="h-5 w-5" />
              Create your first project
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const styles = getStatusStyles(project.status);
            return (
              <div
                key={project.id}
                className="group relative bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-lg hover:shadow-2xl border-2 border-slate-100 hover:border-slate-200 p-6 flex flex-col justify-between transition-all duration-300 overflow-hidden"
              >
                {/* Animated glow effect */}
                <div className={`absolute inset-0 bg-gradient-to-br ${styles.glow} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
                
                <div className="relative">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <FolderGit2 className="h-7 w-7 text-[#FF3C1F]" />
                        </div>
                        <div className="absolute -top-1 -right-1">
                          <Sparkles className="h-4 w-4 text-amber-500 drop-shadow-lg" />
                        </div>
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-[#FF3C1F] transition-colors">
                          {project.title || project.name}
                        </h2>
                        <p className="text-xs text-slate-500 font-medium">
                          {project.client || 'Internal project'}
                        </p>
                      </div>
                    </div>

                    {/* Admin Actions */}
                    {isAdmin && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleEdit(project, e)}
                          className="p-2 bg-white hover:bg-blue-50 rounded-lg border border-slate-200 hover:border-blue-300 transition-all shadow-sm"
                          title="Edit project"
                        >
                          <Edit className="h-4 w-4 text-blue-600" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteClick(project, e)}
                          className="p-2 bg-white hover:bg-red-50 rounded-lg border border-slate-200 hover:border-red-300 transition-all shadow-sm"
                          title="Delete project"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </button>
                      </div>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide mb-4 ${styles.badge}`}
                  >
                    <Circle className="h-2.5 w-2.5 fill-current animate-pulse" />
                    {project.status === 'in_progress' ? 'Active' : project.status.replace('_', ' ')}
                  </span>

                  <p className="text-sm text-slate-600 leading-relaxed mb-6 line-clamp-3">
                    {project.description || 'No description provided for this project.'}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t-2 border-slate-100">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <div className="p-1.5 bg-slate-100 rounded-lg">
                        <Calendar className="h-4 w-4 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">
                          {project.start_date || '—'}
                        </p>
                        <p className="text-[10px] text-slate-400">Start date</p>
                      </div>
                    </div>
                    <div className="text-slate-300 font-bold">→</div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <div className="p-1.5 bg-slate-100 rounded-lg">
                        <Calendar className="h-4 w-4 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">
                          {project.end_date || '—'}
                        </p>
                        <p className="text-[10px] text-slate-400">End date</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      
      {projects.length > 0 && hasMore && (
        <div className="flex justify-center mt-4">
          <button
            onClick={() => fetchProjects(false)}
            disabled={loadingMore}
            className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-100 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
          >
            {loadingMore ? (
              <>
                <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                Loading...
              </>
            ) : (
              <>See more projects</>
            )}
          </button>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-[600px] max-h-[90vh] shadow-2xl border-2 border-slate-200 flex flex-col overflow-hidden">
            {/* Header - Fixed */}
            <div className="flex items-center justify-between p-8 pb-4 flex-shrink-0 border-b border-slate-100">
              <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Edit className="h-6 w-6 text-blue-600" />
                </div>
                Edit Project
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            {/* Scrollable Content with Hidden Scrollbar */}
            <div 
              className="overflow-y-auto px-8 py-4 flex-1"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >
              <style jsx>{`
                div::-webkit-scrollbar {
                  display: none;
                }
              `}</style>
              
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Project Title *</label>
                  <input
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                    placeholder="Enter project title"
                    className={`w-full border-2 rounded-xl p-3 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      projectErrors.title ? 'border-rose-300' : 'border-slate-200'
                    }`}
                  />
                  {projectErrors.title && (
                    <p className="text-xs text-rose-600 mt-1">{projectErrors.title}</p>
                  )}
                </div>

                {/* Client */}
                <div>
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-2 mb-2">
                    <Users className="h-4 w-4 text-[#FF3C1F]" />
                    Assign Client (Optional)
                  </label>
                  <select
                    value={projectForm.client_id || ''}
                    onChange={(e) => setProjectForm({ ...projectForm, client_id: e.target.value || null })}
                    className="w-full border-2 border-slate-200 rounded-xl p-3 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">No Client / Internal Project</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name || c.username}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Description *</label>
                  <textarea
                    value={projectForm.description}
                    onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                    placeholder="Enter project description"
                    className={`w-full border-2 rounded-xl p-3 h-24 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      projectErrors.description ? 'border-rose-300' : 'border-slate-200'
                    }`}
                  />
                  {projectErrors.description && (
                    <p className="text-xs text-rose-600 mt-1">{projectErrors.description}</p>
                  )}
                </div>

                {/* Status */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Status *</label>
                  <select
                    value={projectForm.status}
                    onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl p-3 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="on_hold">On Hold</option>
                  </select>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Start Date</label>
                    <input
                      type="date"
                      value={projectForm.start_date}
                      onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })}
                      className="w-full border-2 border-slate-200 rounded-xl p-3 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">End Date</label>
                    <input
                      type="date"
                      value={projectForm.end_date}
                      onChange={(e) => setProjectForm({ ...projectForm, end_date: e.target.value })}
                      className="w-full border-2 border-slate-200 rounded-xl p-3 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer - Fixed */}
            <div className="flex justify-end gap-3 p-6 pt-4 border-t border-slate-100 flex-shrink-0 bg-slate-50">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-6 py-3 bg-white rounded-xl text-sm font-bold hover:bg-slate-100 transition-all border border-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateProject}
                disabled={!projectForm.title || !projectForm.description}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl text-sm font-bold hover:from-blue-600 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all disabled:opacity-60 inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Update Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-[500px] shadow-2xl border-2 border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-8 pb-4 border-b border-slate-100">
              <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                Delete Project
              </h3>
              <button
                onClick={() => setDeleteModal({ show: false, project: null })}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            {/* Content */}
            <div className="p-8">
              <p className="text-slate-600 mb-4">
                Are you sure you want to delete the project{' '}
                <span className="font-bold text-slate-900">
                  "{deleteModal.project?.title || deleteModal.project?.name}"
                </span>
                ?
              </p>
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                <p className="text-sm text-red-800 font-medium">
                  ⚠️ This action cannot be undone. All associated data will be permanently deleted.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 p-6 pt-4 border-t border-slate-100 bg-slate-50">
              <button
                onClick={() => setDeleteModal({ show: false, project: null })}
                className="px-6 py-3 bg-white rounded-xl text-sm font-bold hover:bg-slate-100 transition-all border border-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl text-sm font-bold hover:from-red-600 hover:to-red-700 shadow-lg hover:shadow-xl transition-all inline-flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;