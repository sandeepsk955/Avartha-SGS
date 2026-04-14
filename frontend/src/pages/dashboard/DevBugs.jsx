import React, { useState, useEffect } from "react";
import { bugsAPI } from "../../services/api";
import { useNavigate , useSearchParams} from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Bug,
  Loader2,
  Hammer,
  Save,
  Lock,
  Eye,
  X,
  Filter,
  Search,
  ArrowLeft,
  UserPlus,
} from "lucide-react";

// const image_url = 'http://127.0.0.1:8000';
const image_url = 'https://avartab.techoptima.ai';

const DevBugs = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bugs, setBugs] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [viewModal, setViewModal] = useState({ open: false, bug: null });

  const [searchParams] = useSearchParams();
  const projectId = searchParams.get("project_id");

  // Filter states
  const [filters, setFilters] = useState({
    module_name: "",
    status: "",
    priority: "",
    severity: "",
    search: "",
  });

  useEffect(() => {
    fetchBugs(1, true);
  }, [filters, projectId]);

  const fetchBugs = async (pageNum = 1, reset = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const params = { page: pageNum, limit: 10 };
      if (projectId) params.project_id = projectId;

      const res = await bugsAPI.getAll("developer", params);

      const data = res.data?.data || [];
      console.log("Fetched bugs data:", data);
      console.log("Current page:", pageNum);
      setTotalPages(res.data?.pages || 1);
      setPage(pageNum);

      setBugs((prev) => (reset ? data : [...prev, ...data]));
    } catch (err) {
      console.error("Error fetching developer bugs:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const refresh = () => fetchBugs(1, true);

  const loadMore = () => {
    const next = page + 1;
    if (next <= totalPages) fetchBugs(next);
  };

  const toggleExpand = (project) =>
    setExpanded((prev) => ({ ...prev, [project]: !prev[project] }));

  const handleFix = async (id) => {
    try {
      await bugsAPI.update(id, { status: "fixed" });
    } catch (e) {
      console.error("fix error", e);
    } finally {
      refresh();
    }
  };

  const handleStart = async (id) => {
    try {
      await bugsAPI.start(id);
    } catch (e) {
      console.error("start error", e);
    } finally {
      refresh();
    }
  };

  const handleSaveComment = async (id, comment) => {
    try {
      setSaving((p) => ({ ...p, [id]: true }));
      await bugsAPI.updateComment(id, { dev_comments: comment || "" });
      setBugs((prev) => prev.map((b) => (b.id === id ? { ...b, dev_comments: comment } : b)));
    } catch (e) {
      console.error("save comment error", e);
    } finally {
      setSaving((p) => ({ ...p, [id]: false }));
    }
  };

  const handleChangeComment = (id, value) => {
    setBugs((prev) => prev.map((b) => (b.id === id ? { ...b, dev_comments: value } : b)));
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const clearFilters = () => {
    setFilters({
      module_name: "",
      status: "",
      priority: "",
      severity: "",
      search: "",
    });
  };

  const filteredBugs = bugs.filter((bug) => {
    const matchesSearch =
      !filters.search ||
      bug.bug_title?.toLowerCase().includes(filters.search.toLowerCase()) ||
      bug.steps_to_reproduce?.toLowerCase().includes(filters.search.toLowerCase());

    const matchesModule =
      !filters.module_name ||
      bug.module_name?.toLowerCase().includes(filters.module_name.toLowerCase());

    const matchesStatus = !filters.status || bug.status === filters.status;
    const matchesPriority = !filters.priority || bug.priority === filters.priority;
    const matchesSeverity = !filters.severity || bug.severity === filters.severity;

    return matchesSearch && matchesModule && matchesStatus && matchesPriority && matchesSeverity;
  });

  const grouped = filteredBugs.reduce((acc, bug) => {
    const proj = bug.project_name || "Unassigned Project";
    acc[proj] = acc[proj] || [];
    acc[proj].push(bug);
    return acc;
  }, {});

  const getColor = (value) => {
    const map = {
      high: "bg-rose-100 text-rose-700 border-rose-200",
      medium: "bg-amber-100 text-amber-700 border-amber-200",
      low: "bg-blue-100 text-blue-700 border-blue-200",
      critical: "bg-red-100 text-red-700 border-red-200",
    };
    return map[value?.toLowerCase()] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const uniqueModules = [...new Set(bugs.map((b) => b.module_name).filter(Boolean))];

  if (loading && page === 1)
    return (
      <div className="flex justify-center items-center h-64 bg-white rounded-2xl shadow-sm ring-1 ring-slate-100">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
      </div>
    );

  return (
    <div className="space-y-6 pb-8">
      <div className="bg-white shadow-sm ring-1 ring-slate-100 rounded-2xl p-6">
        <div className="mb-4">
        <button
          onClick={() => navigate("/bugs")}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold hover:bg-slate-200 transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bugs
        </button>
      </div>
        
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2 mb-5">
          Bugs to Fix
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-600">
            <Bug className="h-3 w-3" /> Developer queue ({filteredBugs.length})
          </span>
        </h2>

        {/* Filters Section */}
        <div className="bg-gradient-to-br from-white to-slate-50 shadow-lg border-2 border-slate-200 rounded-2xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {/* Search */}
            <div className="relative md:col-span-2">
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Search bugs..."
                className="w-full pl-12 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all"
              />
              <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
            </div>

            {/* Module Name */}
            <select
              name="module_name"
              value={filters.module_name}
              onChange={handleFilterChange}
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all"
            >
              <option value="">All Modules</option>
              {uniqueModules.map((module, idx) => (
                <option key={idx} value={module}>
                  {module}
                </option>
              ))}
            </select>

            {/* Status */}
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all"
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="fixed">Fixed</option>
              <option value="reopen">Reopened</option>
            </select>

            {/* Priority */}
            <select
              name="priority"
              value={filters.priority}
              onChange={handleFilterChange}
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all"
            >
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            {/* Clear Filters Button */}
            <button
              onClick={clearFilters}
              className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-slate-300 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
            >
              <Filter className="h-4 w-4" /> Clear
            </button>
          </div>
        </div>

        {Object.keys(grouped).length === 0 && (
          <p className="text-slate-400 text-center py-10 text-sm">No bugs found.</p>
        )}

        {Object.entries(grouped).map(([project, list]) => (
          <div key={project} className="border border-slate-100 rounded-xl bg-slate-50/30 mb-4">
            <button
              onClick={() => toggleExpand(project)}
              className="w-full flex justify-between items-center bg-slate-50 px-4 py-3 font-semibold text-slate-700"
            >
              <span className="flex items-center gap-2">
                <span className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-semibold">
                  {list.length}
                </span>
                {project}
              </span>
              {expanded[project] ? (
                <ChevronDown className="h-5 w-5 text-slate-400" />
              ) : (
                <ChevronRight className="h-5 w-5 text-slate-400" />
              )}
            </button>

            {expanded[project] && (
              <div className="overflow-x-auto max-h-[600px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-slate-50">
                <table className="min-w-full border-t border-slate-100 text-sm">
                  <thead className="sticky top-0 bg-white/70 backdrop-blur-sm">
                    <tr className="bg-white/50">
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">ID</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Bug Title</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Module</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Priority</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Status</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Steps</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Expected</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Actual</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Dev Comments</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Assignee</th>
                      {/* 🆕 ASSIGNED BY COLUMN */}
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">
                        <div className="flex items-center gap-1">
                          <UserPlus className="h-3 w-3" />
                          Tester
                        </div>
                      </th>
                      <th className="px-3 py-2 text-center text-[11px] uppercase text-slate-400">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((b) => {
                      const myName = user?.name || "";
                      const lockedByOther =
                        b.status === "in_progress" &&
                        b.in_progress_by_name &&
                        b.in_progress_by_name !== myName;

                      return (
                        <tr key={b.id} className="bg-white hover:bg-slate-50/80">
                          <td className="px-3 py-2 border-t border-slate-100">#{b.id}</td>
                          <td className="px-3 py-2 border-t border-slate-100 font-semibold">{b.bug_title}</td>
                          <td className="px-3 py-2 border-t border-slate-100">
                            <span className="inline-flex px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              {b.module_name || "N/A"}
                            </span>
                          </td>
                          <td className="px-3 py-2 border-t border-slate-100">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold border ${getColor(
                                b.priority
                              )}`}
                            >
                              {b.priority}
                            </span>
                          </td>
                          <td className="px-3 py-2 border-t border-slate-100 capitalize">{b.status}</td>

                          <td className="px-3 py-2 border-t border-slate-100">{b.steps_to_reproduce || "N/A"}</td>
                          <td className="px-3 py-2 border-t border-slate-100">{b.expected_result || "N/A"}</td>
                          <td className="px-3 py-2 border-t border-slate-100">{b.actual_result || "N/A"}</td>

                          {/* Editable Dev Comments */}
                          <td className="px-3 py-2 border-t border-slate-100">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={b.dev_comments || ""}
                                onChange={(e) => handleChangeComment(b.id, e.target.value)}
                                placeholder="Add comment..."
                                className="w-full text-xs border border-slate-200 rounded-md px-2 py-1 focus:ring-1 focus:ring-indigo-200"
                                disabled={lockedByOther}
                              />
                              <button
                                onClick={() => handleSaveComment(b.id, b.dev_comments)}
                                disabled={saving[b.id] || lockedByOther}
                                className="p-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600 disabled:opacity-50"
                                title={lockedByOther ? "Locked by another developer" : "Save"}
                              >
                                {saving[b.id] ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Save className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </td>

                          {/* Assignee */}
                          <td className="px-3 py-2 border-t border-slate-100">
                            {b.in_progress_by_name ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                                {b.in_progress_by_name}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs">Unassigned</span>
                            )}
                          </td>

                          {/* 🆕 ASSIGNED BY CELL */}
                          <td className="px-3 py-2 border-t border-slate-100">
                            {b.assigned_by_name ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-200">
                                <UserPlus className="h-3 w-3" />
                                {b.assigned_by_name}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs">—</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-3 py-2 border-t border-slate-100 text-center">
                            {/* View Screenshot button */}
                            {b.attachment_url && (
                              <button
                                onClick={() => setViewModal({ open: true, bug: b })}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-50 text-slate-700 rounded-full text-xs hover:bg-slate-100 mr-1"
                              >
                                <Eye className="h-4 w-4" /> View
                              </button>
                            )}

                            {lockedByOther ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-400 rounded-full text-xs">
                                <Lock className="h-4 w-4" /> Locked
                              </span>
                            ) : b.status === "fixed" ? (
                              <button
                                disabled
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-400 rounded-full text-xs cursor-not-allowed"
                              >
                                <CheckCircle className="h-4 w-4" /> Fixed
                              </button>
                            ) : b.status === "in_progress" && b.in_progress_by_name === myName ? (
                              <div className="flex items-center justify-center gap-2">
                                <span className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                                  In Progress
                                </span>
                                <button
                                  onClick={() => handleFix(b.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs hover:bg-emerald-100 font-bold"
                                >
                                  <Hammer className="h-4 w-4" /> Mark Fixed
                                </button>
                              </div>
                            ) : (b.status === "open" || b.status === "reopen") && !b.in_progress_by_name ? (
                              <button
                                onClick={() => handleStart(b.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-full text-xs hover:bg-indigo-100 font-bold"
                              >
                                Start Bug
                              </button>
                            ) : (
                              <span className="text-slate-400 text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Load More */}
                {page < totalPages && (
                  <div className="flex justify-center py-4">
                    <button
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full text-sm font-bold hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                      {loadingMore ? "Loading..." : "Load More"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* View Screenshot Modal */}
      {viewModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Eye className="h-5 w-5 text-indigo-600" />
                {viewModal.bug?.bug_title}
              </h3>
              <button
                onClick={() => setViewModal({ open: false, bug: null })}
                className="p-2 hover:bg-slate-100 rounded-full"
                aria-label="Close"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="p-4 flex flex-col items-center justify-center">
              {viewModal.bug?.attachment_url ? (
                <>
                  {console.log("Screenshot URL:", `${image_url}/${viewModal.bug.attachment_url}`)}
                  <img
                    src={`${image_url}/${viewModal.bug.attachment_url}`}
                    alt={viewModal.bug?.attachment_name || "screenshot"}
                    className="max-h-[70vh] rounded-xl object-contain border border-slate-200 shadow-sm"
                  />
                </>
              ) : (
                <p className="text-slate-500 text-sm">No screenshot uploaded.</p>
              )}
              {viewModal.bug?.attachment_name && (
                <p className="text-xs text-slate-400 mt-2">{viewModal.bug.attachment_name}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DevBugs;