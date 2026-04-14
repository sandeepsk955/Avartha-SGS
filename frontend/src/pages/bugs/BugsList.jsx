import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { projectsAPI, bugsAPI } from '../../services/api';
import {
  FolderOpen,
  ChevronDown,
  ChevronRight,
  Upload as UploadIcon,
  Bug,
  Plus,
  ListChecks,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

const BugsList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [expandedProjects, setExpandedProjects] = useState({});
  const [loading, setLoading] = useState(true);
  const [sheetCtx, setSheetCtx] = useState({ taskId: null, projectId: null });

  // 🔧 Bug modal states
  const [showBugModal, setShowBugModal] = useState(false);
  const [bugProjectId, setBugProjectId] = useState(null);
  const [bugForm, setBugForm] = useState({
    bug_title: '',
    module_name: '',
    severity: 'medium',
    priority: 'medium',
    steps_to_reproduce: '',
    expected_result: '',
    actual_result: '',
    attachmentFile: null,
  });
  const [bugErrors, setBugErrors] = useState({});

  const sheetInputRef = useRef(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await projectsAPI.getAll();
      setProjects(res.data);
      const initExpand = {};
      res.data.forEach((p) => (initExpand[p.id] = true));
      setExpandedProjects(initExpand);
    } catch (err) {
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleProject = (projectId) => {
    setExpandedProjects((prev) => ({
      ...prev,
      [projectId]: !prev[projectId],
    }));
  };

  //   const onSheetSelected = async (e, projectId) => {
  //     const file = e.target.files?.[0];
  //     if (!file) return;
  //     try {
  //       const fd = new FormData();
  //       fd.append('file', file);
  //       fd.append('project_id', projectId);
  //       await bugsAPI.uploadSheet(fd);
  //       toast.success('Bug sheet uploaded successfully!');
  //     } catch (err) {
  //       console.error('Upload bug sheet failed:', err);
  //       toast.error('Failed to upload bug sheet');
  //     } finally {
  //       e.target.value = '';
  //     }
  //   };
  const onSheetSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (sheetCtx.taskId) fd.append('task_id', String(sheetCtx.taskId));
      if (sheetCtx.projectId) fd.append('project_id', String(sheetCtx.projectId));

      await bugsAPI.uploadSheet(fd);
      toast.success('Bug sheet uploaded successfully!');

      // fetchData();
    } catch (err) {
      console.error('Upload bug sheet failed:', err);
      toast.error('Failed to upload bug sheet');
    } finally {
      e.target.value = '';
    }
  };
  // 🧠 Validation + Submit Bug
  const validateBugForm = () => {
    const e = {};
    if (!bugForm.bug_title.trim()) e.bug_title = 'Title is required';
    if (!bugForm.module_name.trim()) e.module_name = 'Module name is required';
    if (!bugForm.steps_to_reproduce.trim()) e.steps_to_reproduce = 'Steps are required';
    if (!bugForm.expected_result.trim()) e.expected_result = 'Expected result is required';
    if (!bugForm.actual_result.trim()) e.actual_result = 'Actual result is required';
    if (!bugForm.severity) e.severity = 'Severity is required';
    if (!bugForm.priority) e.priority = 'Priority is required';
    setBugErrors(e);
    return Object.keys(e).length === 0;
  };

  const submitBugReport = async () => {
    if (!validateBugForm()) return;

    try {
      if (!bugProjectId) {
        toast.error("Please select a project before adding a bug");
        return;
      }

      const fd = new FormData();
      fd.append("bug_title", bugForm.bug_title);
      fd.append("module_name", bugForm.module_name);
      fd.append("severity", bugForm.severity);
      fd.append("priority", bugForm.priority);
      fd.append("steps_to_reproduce", bugForm.steps_to_reproduce);
      fd.append("expected_result", bugForm.expected_result);
      fd.append("actual_result", bugForm.actual_result);
      console.log('Submitting bug for project id', bugProjectId);
      // ✅ Always include project_id
      fd.append("project_id", String(bugProjectId));

      if (bugForm.attachmentFile)
        fd.append("attachment", bugForm.attachmentFile);

      await bugsAPI.create(fd);

      toast.success("Bug reported successfully!");

      // reset modal + form
      setShowBugModal(false);
      setBugForm({
        bug_title: "",
        module_name: "",
        severity: "medium",
        priority: "medium",
        steps_to_reproduce: "",
        expected_result: "",
        actual_result: "",
        attachmentFile: null,
      });
      setBugErrors({});
    } catch (error) {
      console.error("Error submitting bug:", error);
      if (error.response?.status === 422) {
        toast.error("Missing required fields — make sure project and all details are filled.");
      } else {
        toast.error("Failed to submit bug");
      }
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

  return (
    <div className="space-y-8 pb-8">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>

        <div className="relative flex justify-between items-center">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
                <Bug className="h-4 w-4 text-white" />
                <span className="text-xs font-bold text-white uppercase tracking-wide">
                  All Bugs
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 shadow-sm">
                <ListChecks className="h-3 w-3 text-amber-500" />
                <span className="text-xs font-medium text-slate-700">{projects.length} Projects</span>
              </span>
            </div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Bug Management</h1>
            <p className="text-base text-slate-600">
              Manage and track all bugs across your projects
            </p>
          </div>
        </div>
      </div>

      {/* Projects */}
      <div className="space-y-6">
        {projects.map((project) => (
          <div
            key={project.id}
            className="bg-gradient-to-br from-white to-slate-50 shadow-xl border-2 border-slate-200 rounded-3xl overflow-hidden"
          >
            <div
              onClick={() => toggleProject(project.id)}
              className="px-6 py-5 bg-gradient-to-r from-slate-900 to-slate-800 cursor-pointer hover:from-slate-800 hover:to-slate-700 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-[#FF3C1F] rounded-lg">
                    {expandedProjects[project.id] ? (
                      <ChevronDown className="h-5 w-5 text-white" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <FolderOpen className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{project.title}</h3>
                </div>

                {/* Role-based Buttons */}
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  {user?.role === 'developer' && (
                    <button
                      onClick={() => navigate(`/bugs/dev?project_id=${project.id}`)}

                      className="text-xs px-4 py-2 bg-rose-50 text-rose-700 rounded-lg font-bold hover:bg-rose-100 border border-rose-200"
                    >
                      View & Fix Bugs
                    </button>
                  )}

                  {(user?.role === 'tester' || user?.role === 'admin' || user?.role === 'scrum_master') && (
                    <>
                      <button
                        onClick={() => {
                          console.log('Setting bug project id to', project.id);
                          setBugProjectId(project.id);
                          setShowBugModal(true);
                        }}
                        className="text-xs px-4 py-2 bg-rose-50 text-rose-700 rounded-lg font-bold hover:bg-rose-100 border border-rose-200"
                      >
                        Add Bug
                      </button>
                      <button
                        onClick={() => navigate(`/bugs/tester?project_id=${project.id}`)}

                        className="text-xs px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg font-bold hover:bg-indigo-100 border border-indigo-200"
                      >
                        View All Bugs
                      </button>
                      <button
                        // onClick={() => sheetInputRef.current?.click()}
                        onClick={() => {
                          setSheetCtx({ taskId: null, projectId: project.id });
                          sheetInputRef.current?.click();
                        }}
                        className="text-xs px-3 py-2 bg-white text-slate-700 rounded-lg font-bold border border-slate-200 hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <UploadIcon className="h-3.5 w-3.5" />
                        Upload Sheet
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Hidden Upload Input */}
      <input
        ref={sheetInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => onSheetSelected(e, null)}
      />

      {/* Bug Modal */}
      {showBugModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-[500px] max-h-[90vh] shadow-2xl border-2 border-slate-200 flex flex-col overflow-hidden">
            {/* Header - Fixed */}
            <div className="flex items-center justify-between p-8 pb-4 flex-shrink-0 border-b border-slate-100">
              <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                <div className="p-2 bg-rose-100 rounded-lg">
                  <Bug className="h-6 w-6 text-rose-600" />
                </div>
                Report Bug
              </h3>
              <button
                onClick={() => setShowBugModal(false)}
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
                {[
                  { name: 'bug_title', label: 'Title *', placeholder: 'Short bug title' },
                  { name: 'module_name', label: 'Module Name *', placeholder: 'e.g., Login, Dashboard' },
                ].map((f) => (
                  <div key={f.name}>
                    <label className="text-xs font-bold text-slate-700">{f.label}</label>
                    <input
                      value={bugForm[f.name]}
                      onChange={(e) => setBugForm({ ...bugForm, [f.name]: e.target.value })}
                      placeholder={f.placeholder}
                      className={`w-full border-2 rounded-xl p-3 font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] ${bugErrors[f.name] ? 'border-rose-300' : 'border-slate-200'
                        }`}
                    />
                    {bugErrors[f.name] && (
                      <p className="text-xs text-rose-600 mt-1">{bugErrors[f.name]}</p>
                    )}
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Severity *</label>
                    <select
                      value={bugForm.severity}
                      onChange={(e) => setBugForm({ ...bugForm, severity: e.target.value })}
                      className="w-full border-2 rounded-xl p-3 font-medium"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Priority *</label>
                    <select
                      value={bugForm.priority}
                      onChange={(e) => setBugForm({ ...bugForm, priority: e.target.value })}
                      className="w-full border-2 rounded-xl p-3 font-medium"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                {['steps_to_reproduce', 'expected_result', 'actual_result'].map((f) => (
                  <div key={f}>
                    <label className="text-xs font-bold text-slate-700 capitalize">
                      {f.replaceAll('_', ' ')} *
                    </label>
                    <textarea
                      value={bugForm[f]}
                      onChange={(e) => setBugForm({ ...bugForm, [f]: e.target.value })}
                      className="w-full border-2 rounded-xl p-3 h-20 font-medium"
                    />
                  </div>
                ))}

                <div>
                  <label className="text-xs font-bold text-slate-700">Attachment (optional)</label>
                  <input
                    type="file"
                    accept="image/*,.mp4,.mov,.webm"
                    onChange={(e) =>
                      setBugForm({ ...bugForm, attachmentFile: e.target.files?.[0] || null })
                    }
                    className="w-full border-2 border-slate-200 rounded-xl p-2"
                  />
                </div>
              </div>
            </div>

            {/* Footer - Fixed */}
            <div className="flex justify-end gap-3 p-6 pt-4 border-t border-slate-100 flex-shrink-0 bg-slate-50">
              <button
                onClick={() => setShowBugModal(false)}
                className="px-6 py-3 bg-white rounded-xl text-sm font-bold hover:bg-slate-100 transition-all border border-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={submitBugReport}
                disabled={
                  !bugForm.bug_title ||
                  !bugForm.module_name ||
                  !bugForm.steps_to_reproduce ||
                  !bugForm.expected_result ||
                  !bugForm.actual_result
                }
                className="px-6 py-3 bg-gradient-to-r from-rose-500 to-red-600 text-white rounded-xl text-sm font-bold hover:from-rose-600 hover:to-red-700 shadow-lg hover:shadow-xl transition-all disabled:opacity-60 inline-flex items-center gap-2"
              >
                <Bug className="h-4 w-4" />
                Submit Bug
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BugsList;