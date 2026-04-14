import React, { useState, useEffect, useMemo, useRef } from "react";
import { featuresAPI, projectsAPI, epicsAPI } from "../services/api";
import toast from "react-hot-toast";
import {
  Sparkles,
  Plus,
  X,
  FolderKanban,
  Filter,
  Layers,
  Pencil,
  Trash2,
  Target,
  ChevronDown,
  Loader2
} from "lucide-react";
import { validateSearch } from "../services/searchValidation";

const Features = () => {  
  const [projects, setProjects] = useState([]);
  const [epics, setEpics] = useState([]);
  const [features, setFeatures] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // editing
  const [editingFeature, setEditingFeature] = useState(null);

  const [filterProject, setFilterProject] = useState("");
  const [filterEpic, setFilterEpic] = useState("");
  const [featureSearch, setFeatureSearch] = useState("");
  
  // Project pagination
  const [projectSkip, setProjectSkip] = useState(0);
  const [projectHasMore, setProjectHasMore] = useState(true);
  const [loadingMoreProjects, setLoadingMoreProjects] = useState(false);

  // Epic pagination
  const [epicSkip, setEpicSkip] = useState(0);
  const [epicHasMore, setEpicHasMore] = useState(true);
  const [loadingMoreEpics, setLoadingMoreEpics] = useState(false);

  // Form dropdown pagination
  const [formProjectSkip, setFormProjectSkip] = useState(0);
  const [formProjectHasMore, setFormProjectHasMore] = useState(true);
  const [loadingMoreFormProjects, setLoadingMoreFormProjects] = useState(false);

  const [formEpicSkip, setFormEpicSkip] = useState(0);
  const [formEpicHasMore, setFormEpicHasMore] = useState(true);
  const [loadingMoreFormEpics, setLoadingMoreFormEpics] = useState(false);

  // Dropdown open states
  const [isFilterProjectOpen, setIsFilterProjectOpen] = useState(false);
  const [isFilterEpicOpen, setIsFilterEpicOpen] = useState(false);
  const [isFormProjectOpen, setIsFormProjectOpen] = useState(false);
  const [isFormEpicOpen, setIsFormEpicOpen] = useState(false);

  // Refs for dropdown containers
  const filterProjectRef = useRef(null);
  const filterEpicRef = useRef(null);
  const formProjectRef = useRef(null);
  const formEpicRef = useRef(null);

  const [formData, setFormData] = useState({
    project_id: "",
    epic_id: "",
    title: "",
    description: "",
  });

  // 🔹 pagination state for features
  const [pageSize] = useState(10);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Click outside handler for dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterProjectRef.current && !filterProjectRef.current.contains(event.target)) {
        setIsFilterProjectOpen(false);
      }
      if (filterEpicRef.current && !filterEpicRef.current.contains(event.target)) {
        setIsFilterEpicOpen(false);
      }
      if (formProjectRef.current && !formProjectRef.current.contains(event.target)) {
        setIsFormProjectOpen(false);
      }
      if (formEpicRef.current && !formEpicRef.current.contains(event.target)) {
        setIsFormEpicOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadProjects = async () => {
    const res = await projectsAPI.getAll({ skip: 0, limit: pageSize });
    setProjects(res.data || []);
    setProjectSkip(pageSize);
    setProjectHasMore((res.data || []).length === pageSize);
  };

  const loadMoreProjects = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (loadingMoreProjects || !projectHasMore) return;
    
    try {
      setLoadingMoreProjects(true);
      const res = await projectsAPI.getAll({
        skip: projectSkip,
        limit: pageSize,
      });

      const newData = res.data || [];
      setProjects(prev => [...prev, ...newData]);
      setProjectSkip(prev => prev + pageSize);
      setProjectHasMore(newData.length === pageSize);
    } catch (error) {
      console.error('Error loading more projects:', error);
      toast.error('Failed to load more projects');
    } finally {
      setLoadingMoreProjects(false);
    }
  };

  const loadEpics = async (projectId) => {
    const res = await epicsAPI.getAll({
      project_id: projectId,
      skip: 0,
      limit: pageSize
    });

    setEpics(res.data || []);
    setEpicSkip(pageSize);
    setEpicHasMore((res.data || []).length === pageSize);
  };

  const loadMoreEpics = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (loadingMoreEpics || !epicHasMore || !filterProject) return;
    
    try {
      setLoadingMoreEpics(true);
      const res = await epicsAPI.getAll({
        project_id: filterProject,
        skip: epicSkip,
        limit: pageSize
      });

      const newData = res.data || [];
      setEpics(prev => [...prev, ...newData]);
      setEpicSkip(prev => prev + pageSize);
      setEpicHasMore(newData.length === pageSize);
    } catch (error) {
      console.error('Error loading more epics:', error);
      toast.error('Failed to load more epics');
    } finally {
      setLoadingMoreEpics(false);
    }
  };

  const loadMoreFormProjects = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (loadingMoreFormProjects || !formProjectHasMore) return;
    
    try {
      setLoadingMoreFormProjects(true);
      const res = await projectsAPI.getAll({
        skip: formProjectSkip,
        limit: pageSize,
      });

      const newData = res.data || [];
      setProjects(prev => [...prev, ...newData]);
      setFormProjectSkip(prev => prev + pageSize);
      setFormProjectHasMore(newData.length === pageSize);
    } catch (error) {
      console.error('Error loading more projects:', error);
    } finally {
      setLoadingMoreFormProjects(false);
    }
  };

  const loadMoreFormEpics = async (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    
    if (loadingMoreFormEpics || !formEpicHasMore || !formData.project_id) return;
    
    try {
      setLoadingMoreFormEpics(true);
      const res = await epicsAPI.getAll({
        project_id: formData.project_id,
        skip: formEpicSkip,
        limit: pageSize
      });

      const newData = res.data || [];
      setEpics(prev => [...prev, ...newData]);
      setFormEpicSkip(prev => prev + pageSize);
      setFormEpicHasMore(newData.length === pageSize);
    } catch (error) {
      console.error('Error loading more epics:', error);
    } finally {
      setLoadingMoreFormEpics(false);
    }
  };

  useEffect(() => {
    loadInitial();
    loadProjects();

    if (filterProject) {
      loadEpics(filterProject);
    }
  }, [filterProject, filterEpic]);

  const handleFeatureSearchChange = (e) => {
    const { value } = e.target;
    const result = validateSearch(value);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    setFeatureSearch(result.value);
  };

  const loadInitial = async () => {
    try {
      setLoading(true);

      const featParams = {
        skip: 0,
        limit: pageSize,
        ...(filterProject ? { project_id: filterProject } : {}),
        ...(filterEpic ? { epic_id: filterEpic } : {}),
      };

      const [projRes, featRes, epicsRes] = await Promise.all([
        projectsAPI.getAll(),
        featuresAPI.getAll(featParams),
        epicsAPI.getAll(filterProject ? { project_id: filterProject } : {}),
      ]);

      const projectsData = projRes.data || [];
      setProjects(projectsData);

      const featData = featRes.data || [];
      setFeatures(featData);
      setHasMore(featData.length === pageSize);

      setEpics(epicsRes.data || []);
    } catch {
      toast.error("Failed loading features");
    } finally {
      setLoading(false);
    }
  };

  const loadMoreFeatures = async () => {
    try {
      setLoadingMore(true);
      const res = await featuresAPI.getAll({
        skip: features.length,
        limit: pageSize,
        ...(filterProject ? { project_id: filterProject } : {}),
        ...(filterEpic ? { epic_id: filterEpic } : {}),
      });

      const newFeatures = res.data || [];
      setFeatures((prev) => [...prev, ...newFeatures]);
      setHasMore(newFeatures.length === pageSize);
    } catch {
      toast.error("Failed loading more features");
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!formData.project_id) {
      setEpics([]);
      setFormEpicSkip(0);
      setFormEpicHasMore(false);
      return;
    }
    
    epicsAPI
      .getAll({ project_id: formData.project_id, skip: 0, limit: pageSize })
      .then((res) => {
        const epicsData = res.data || [];
        setEpics(epicsData);
        setFormEpicSkip(pageSize);
        setFormEpicHasMore(epicsData.length === pageSize);
      })
      .catch(() => {
        setEpics([]);
        setFormEpicSkip(0);
        setFormEpicHasMore(false);
      });
  }, [formData.project_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingFeature) {
        await featuresAPI.update(editingFeature.id, formData);
        toast.success("Feature updated!");
      } else {
        await featuresAPI.create(formData);
        toast.success("Feature created!");
      }

      setShowForm(false);
      setEditingFeature(null);
      setFormData({ project_id: "", epic_id: "", title: "", description: "" });

      loadInitial();
    } catch (err) {
      toast.error("Failed to save feature");
    }
  };

  const handleEdit = (feature) => {
    setEditingFeature(feature);
    setFormData({
      project_id: feature.project_id,
      epic_id: feature.epic_id || "",
      title: feature.title,
      description: feature.description || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this feature?")) return;

    try {
      await featuresAPI.delete(id);
      toast.success("Feature deleted");
      loadInitial();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const epicsForFilter = useMemo(() => {
    if (!filterProject) return epics;
    return epics.filter((e) => String(e.project_id) === String(filterProject));
  }, [epics, filterProject]);

  const filteredFeatures = useMemo(() => {
    return features.filter((f) => {
      if (!featureSearch.trim()) return true;
      const q = featureSearch.toLowerCase();
      return (
        f.title?.toLowerCase().includes(q) ||
        f.description?.toLowerCase().includes(q)
      );
    });
  }, [features, featureSearch]);

  const getProjectName = (projectId) => {
    return projects.find(p => p.id === projectId)?.title || 'Unknown Project';
  };

  const getEpicName = (epicId) => {
    return epics.find(e => e.id === epicId)?.name || 'Unknown Epic';
  };

  // Custom Dropdown Component
  const CustomDropdown = ({ 
    value, 
    onChange, 
    options, 
    placeholder, 
    disabled, 
    hasMore, 
    loadMore, 
    loading,
    isOpen,
    setIsOpen,
    dropdownRef,
    compact = false
  }) => {
    const selectedOption = options.find(opt => String(opt.id) === String(value));
    
    return (
      <div ref={dropdownRef} className="relative">
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={`${
            compact 
              ? 'border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium'
              : 'w-full px-4 py-3 border-2 rounded-xl'
          } focus:outline-none focus:border-[#FF3C1F] disabled:bg-slate-50 disabled:cursor-not-allowed bg-white text-left flex items-center justify-between transition-colors`}
        >
          <span className={`truncate ${!value ? 'text-slate-400' : 'text-slate-900'}`}>
            {selectedOption ? (selectedOption.title || selectedOption.name) : placeholder}
          </span>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        
        {isOpen && !disabled && (
          <div className={`absolute z-50 ${compact ? 'mt-1' : 'mt-2'} w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto`}>
            <div 
              onClick={() => {
                onChange({ target: { value: '' } });
                setIsOpen(false);
              }}
              className="px-4 py-2 hover:bg-slate-50 cursor-pointer text-slate-700"
            >
              {placeholder}
            </div>
            {options.map((option) => (
              <div
                key={option.id}
                onClick={() => {
                  onChange({ target: { value: option.id } });
                  setIsOpen(false);
                }}
                className={`px-4 py-2 hover:bg-slate-50 cursor-pointer ${
                  String(option.id) === String(value) ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-700'
                }`}
              >
                {option.title || option.name}
              </div>
            ))}
            {hasMore && (
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="w-full px-4 py-2 text-sm text-[#FF3C1F] hover:bg-slate-50 border-t border-slate-200 flex items-center justify-center gap-2 disabled:opacity-50 font-medium"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  'See more'
                )}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96 font-semibold text-slate-700 animate-pulse">
        Loading Features...
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-rose-50 to-orange-50 rounded-3xl shadow-lg border border-red-100 p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
                <Sparkles className="h-4 w-4 text-white" />
                <span className="text-xs font-bold text-white uppercase">
                  Features
                </span>
              </div>
              <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-medium text-slate-700">
                {filteredFeatures.length} Showing
              </span>
              <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-medium text-slate-700">
                {features.length} Total
              </span>
            </div>

            <h1 className="text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">
              Manage Features
            </h1>
            <p className="text-base text-slate-600">
              Manage product features across Epics & Projects.
            </p>
          </div>

          <div className="flex flex-col gap-3 w-full lg:w-auto">
            {/* Filters */}
            <div className="bg-white/70 backdrop-blur rounded-2xl border shadow-sm p-4">
              <div className="flex items-center gap-4 flex-wrap">
                <Filter className="w-5 h-5 text-slate-500" />

                <div className="flex items-center gap-2">
                  <label className="text-sm font-semibold text-slate-700">Project:</label>
                  <CustomDropdown
                    value={filterProject}
                    onChange={(e) => {
                      setFilterProject(e.target.value);
                      setFilterEpic("");
                    }}
                    options={projects}
                    placeholder="All Projects"
                    disabled={false}
                    hasMore={projectHasMore}
                    loadMore={loadMoreProjects}
                    loading={loadingMoreProjects}
                    isOpen={isFilterProjectOpen}
                    setIsOpen={setIsFilterProjectOpen}
                    dropdownRef={filterProjectRef}
                    compact={true}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-sm font-semibold text-slate-700">Epic:</label>
                  <CustomDropdown
                    value={filterEpic}
                    onChange={(e) => {
                      setFilterEpic(e.target.value);
                    }}
                    options={epicsForFilter}
                    placeholder="All Epics"
                    disabled={!filterProject}
                    hasMore={epicHasMore}
                    loadMore={loadMoreEpics}
                    loading={loadingMoreEpics}
                    isOpen={isFilterEpicOpen}
                    setIsOpen={setIsFilterEpicOpen}
                    dropdownRef={filterEpicRef}
                    compact={true}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-sm font-semibold text-slate-700">Search:</label>
                  <input
                    type="text"
                    className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors min-w-[200px]"
                    placeholder="Search features…"
                    value={featureSearch}
                    onChange={handleFeatureSearchChange}
                  />
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setEditingFeature(null);
                setFormData({
                  project_id: "",
                  epic_id: "",
                  title: "",
                  description: "",
                });
                setFormProjectSkip(0);
                setFormEpicSkip(0);
                setShowForm(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg transition"
            >
              <Plus className="h-5 w-5" /> New Feature
            </button>
          </div>
        </div>
      </div>

      {/* FORM MODAL */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl border p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">
                {editingFeature ? "Edit Feature" : "Create Feature"}
              </h2>

              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingFeature(null);
                }}
              >
                <X className="w-6 h-6 text-slate-600 hover:text-black" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Project */}
              <div>
                <label className="font-semibold mb-2 block">Project *</label>
                <CustomDropdown
                  value={formData.project_id}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      project_id: e.target.value,
                      epic_id: "",
                    });
                  }}
                  options={projects}
                  placeholder="Select Project"
                  disabled={false}
                  hasMore={formProjectHasMore}
                  loadMore={loadMoreFormProjects}
                  loading={loadingMoreFormProjects}
                  isOpen={isFormProjectOpen}
                  setIsOpen={setIsFormProjectOpen}
                  dropdownRef={formProjectRef}
                  compact={false}
                />
              </div>

              {/* Epic */}
              <div>
                <label className="font-semibold mb-2 block">Epic (optional)</label>
                <CustomDropdown
                  value={formData.epic_id}
                  onChange={(e) => {
                    setFormData({ ...formData, epic_id: e.target.value });
                  }}
                  options={epics.filter((e) => String(e.project_id) === String(formData.project_id))}
                  placeholder="No Epic"
                  disabled={!formData.project_id}
                  hasMore={formEpicHasMore}
                  loadMore={loadMoreFormEpics}
                  loading={loadingMoreFormEpics}
                  isOpen={isFormEpicOpen}
                  setIsOpen={setIsFormEpicOpen}
                  dropdownRef={formEpicRef}
                  compact={false}
                />
              </div>

              {/* Title */}
              <div>
                <label className="font-semibold mb-2 block">Title *</label>
                <input
                  className="border-2 p-3 w-full rounded-xl focus:outline-none focus:border-[#FF3C1F]"
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
              </div>

              {/* Description */}
              <div>
                <label className="font-semibold mb-2 block">Description</label>
                <textarea
                  rows="4"
                  className="border-2 p-3 w-full rounded-xl focus:outline-none focus:border-[#FF3C1F]"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>

              <div className="flex gap-4 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingFeature(null);
                  }}
                  className="px-5 py-2 border-2 rounded-xl hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>

                <button className="px-6 py-2 bg-[#FF3C1F] text-white rounded-xl font-semibold hover:bg-[#E63516]">
                  {editingFeature ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLAT FEATURE LIST */}
      {filteredFeatures.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed rounded-xl text-slate-600 bg-white">
          <FolderKanban className="w-12 h-12 mx-auto mb-4 text-slate-400" />
          No features match your filters.
          <p className="text-slate-500 text-sm mt-1">
            Adjust filters or create a new feature.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {filteredFeatures.map((f) => (
              <div
                key={f.id}
                className="p-5 bg-white border rounded-xl shadow-sm hover:shadow-md transition group"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h4 className="font-bold text-lg text-slate-900">{f.title}</h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-medium rounded border border-indigo-200">
                        <FolderKanban className="w-3 h-3" />
                        {getProjectName(f.project_id)}
                      </span>
                      {f.epic_id && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 text-xs font-medium rounded border border-purple-200">
                          <Target className="w-3 h-3" />
                          {getEpicName(f.epic_id)}
                        </span>
                      )}
                    </div>

                    {f.description && (
                      <p className="text-sm text-slate-500 mb-3">
                        {f.description}
                      </p>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg whitespace-nowrap">
                    <Layers className="w-3.5 h-3.5" />
                    Feature
                  </span>
                </div>

                {/* ACTION BUTTONS */}
                <div className="flex items-center gap-3 pt-3 border-t">
                  <button
                    onClick={() => handleEdit(f)}
                    className="text-blue-600 hover:text-blue-800 text-sm inline-flex items-center gap-1 font-medium"
                  >
                    <Pencil className="w-4 h-4" /> Edit
                  </button>

                  <button
                    onClick={() => handleDelete(f.id)}
                    className="text-red-600 hover:text-red-800 text-sm inline-flex items-center gap-1 font-medium"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* See more button */}
          {hasMore && (
            <div className="flex justify-center mt-6">
              <button
                onClick={loadMoreFeatures}
                disabled={loadingMore}
                className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                {loadingMore ? (
                  <>
                    <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>See more features</>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Features;
