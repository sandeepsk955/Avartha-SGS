
import React, { useState ,useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsAPI , authAPI} from '../../services/api';
import { toast } from 'react-hot-toast';
import { ArrowLeft, FolderPlus, Calendar, Sparkles, FileText, Layers, CheckCircle, Users } from 'lucide-react';
const ProjectForm = () => {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'active',
    client_id: null, // ✅ optional client

  });
  const [loading, setLoading] = useState(false);
  // Fetch clients
  useEffect(() => {
    const fetchClients = async () => {
      try {
        const res = await authAPI.getAll({ role: 'client' });
        setClients(res.data || []);
      } catch (error) {
        console.error('Error fetching clients:', error);
      }
    };
    fetchClients();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await projectsAPI.create(formData);
      toast.success('Project created successfully!', {
        icon: '🎉',
        style: {
          borderRadius: '12px',
          background: '#10b981',
          color: '#fff',
          fontWeight: 'bold',
        },
      });
      navigate('/projects');
    } catch (error) {
      console.error(error);
      toast.error('Failed to create project', {
        style: {
          borderRadius: '12px',
          background: '#ef4444',
          color: '#fff',
          fontWeight: 'bold',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const statusOptions = [
    { value: 'active', label: 'Active', icon: '🚀', color: 'from-[#FF3C1F] to-red-600' },
    { value: 'on_hold', label: 'On Hold', icon: '⏸️', color: 'from-amber-500 to-orange-600' },
    { value: 'completed', label: 'Completed', icon: '✅', color: 'from-emerald-500 to-green-600' },
  ];

  return (
    <div className="max-w-4xl mx-auto mt-6 pb-12 px-4">
      {/* Back Button */}
      <button
        onClick={() => navigate('/projects')}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all mb-6 shadow-sm hover:shadow"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </button>

      {/* Main Form Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-slate-50 to-white shadow-2xl border-2 border-slate-200 rounded-3xl">
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-gradient-to-tr from-red-500/10 to-pink-500/10 rounded-full blur-2xl"></div>

        <div className="relative p-8 md:p-10">
          {/* Enhanced Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-2xl shadow-lg">
                <FolderPlus className="h-6 w-6 text-white" />
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-50 to-orange-50 border border-red-100 px-4 py-2">
                <Sparkles className="h-4 w-4 text-[#FF3C1F]" />
                <span className="text-xs font-bold text-[#FF3C1F] uppercase tracking-wide">
                  Create Project
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
                <span className="text-xs font-medium text-slate-600">Draft</span>
              </span>
            </div>
            <h1 className="text-4xl font-black text-slate-900 mb-3">
              New Project
            </h1>
            <p className="text-base text-slate-600">
              Fill in the details to add a project to your workspace.
            </p>
          </div>

          {/* Enhanced Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Project Title */}
            <div className="group">
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#FF3C1F]" />
                Project Title
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  className="w-full border-2 border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] px-4 py-3.5 text-sm font-medium placeholder:text-slate-400 transition-all"
                  placeholder="Enter a descriptive project title"
                />
                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                  <FileText className="h-5 w-5 text-slate-300 group-focus-within:text-[#FF3C1F] transition-colors" />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#FF3C1F]" />
                Description
                <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="5"
                required
                className="w-full border-2 border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] px-4 py-3.5 text-sm font-medium placeholder:text-slate-400 resize-none transition-all"
                placeholder="Describe the project goals, deliverables, stakeholders, and key requirements..."
              ></textarea>
              <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <span className="w-1 h-1 bg-slate-400 rounded-full"></span>
                Be specific about objectives and success criteria
              </p>
            </div>
            {/* Client (Optional) */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <Users className="h-4 w-4 text-[#FF3C1F]" />
                Assign Client (Optional)
              </label>
              <select
                name="client_id"
                value={formData.client_id || ''}
                onChange={handleChange}
                className="w-full border-2 border-slate-200 rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F]"
              >
                <option value="">No Client / Internal Project</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || c.username}
                  </option>
                ))}
              </select>
            </div>
            {/* Date Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-600" />
                  Start Date
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleChange}
                  required
                  className="w-full border-2 border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] px-4 py-3.5 text-sm font-medium transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-rose-600" />
                  End Date
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleChange}
                  required
                  className="w-full border-2 border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] px-4 py-3.5 text-sm font-medium transition-all"
                />
              </div>
            </div>

            {/* Status Selection */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-[#FF3C1F]" />
                Project Status
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {statusOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`relative flex items-center justify-between p-4 border-2 rounded-xl cursor-pointer transition-all ${
                      formData.status === option.value
                        ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`text-2xl transition-transform ${
                        formData.status === option.value ? 'scale-110' : 'scale-100'
                      }`}>
                        {option.icon}
                      </div>
                      <div>
                        <p className={`text-sm font-bold ${
                          formData.status === option.value ? 'text-[#FF3C1F]' : 'text-slate-700'
                        }`}>
                          {option.label}
                        </p>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="status"
                      value={option.value}
                      checked={formData.status === option.value}
                      onChange={handleChange}
                      className="w-5 h-5 text-[#FF3C1F] focus:ring-2 focus:ring-[#FF3C1F]"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="px-6 py-3 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all border-2 border-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-gradient-to-r from-[#FF3C1F] to-red-600 hover:from-[#E63516] hover:to-red-700 text-white px-8 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 shadow-lg hover:shadow-xl transition-all"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    Create Project
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProjectForm;