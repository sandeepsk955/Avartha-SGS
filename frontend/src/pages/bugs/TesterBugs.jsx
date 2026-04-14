import React, { useState, useEffect } from "react";
import { bugsAPI } from "../../services/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Loader2,
  Download,
  Filter,
  Search,
  Edit2,
  Trash2,
  ArrowLeft,
  Hash,
  UserPlus,
  User,
} from "lucide-react";

const TesterBugs = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [bugs, setBugs] = useState([]);
  const [expandedProject, setExpandedProject] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editBugData, setEditBugData] = useState(null);

  const [searchParams] = useSearchParams();
  const projectId = searchParams.get("project_id");

  const limit = 10;

  const [filters, setFilters] = useState({
    bugId: "",
    module_name: "",
    status: "",
    priority: "",
    severity: "",
    search: "",
    reported_by: "", // 🆕 NEW FILTER
  });

  // 🔥 Only fetch on mount and projectId change - NO filter dependency
  useEffect(() => {
    fetchBugs(1, true);
  }, [projectId]);

  const fetchBugs = async (pageNum, reset = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const params = { page: pageNum, limit };
      if (projectId) params.project_id = projectId;

      const res = await bugsAPI.getAll("tester", params);

      const data = res.data?.data || [];
      console.log("Fetched bugs data:", data);
      setTotalPages(res.data?.pages || 1);
      setPage(pageNum);
      setBugs((prev) => (reset ? data : [...prev, ...data]));
    } catch (err) {
      console.error("Error fetching tester bugs:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = () => {
    const next = page + 1;
    if (next <= totalPages) fetchBugs(next);
  };

  const toggleExpandProject = (project) =>
    setExpandedProject((prev) => ({ ...prev, [project]: !prev[project] }));

  const verifyBug = async (id) => {
    try {
      await bugsAPI.update(id, { status: "verified" });
      // Update local state instead of refetching
      setBugs(prevBugs =>
        prevBugs.map(bug =>
          bug.id === id ? { ...bug, status: "verified" } : bug
        )
      );
    } catch (e) {
      console.error("verify error", e);
    }
  };

  const reopenBug = async (id) => {
    try {
      await bugsAPI.update(id, { status: "reopen" });
      // Update local state instead of refetching
      setBugs(prevBugs =>
        prevBugs.map(bug =>
          bug.id === id ? { ...bug, status: "reopen" } : bug
        )
      );
    } catch (e) {
      console.error("reopen error", e);
    }
  };

  const downloadReport = async (projectName) => {
    try {
      console.log("projectId", projectId)
      const res = await bugsAPI.downloadBugReport(projectId, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${projectName}_Bug_Report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Error downloading report:", err);
    }
  };

  const handleEdit = (bug) => {
    setEditBugData(bug);
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditBugData(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this bug?")) return;

    try {
      await bugsAPI.delete(id);
      setBugs((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      console.error("Error deleting bug:", err);
      alert("Failed to delete bug.");
    }
  };

  const getColor = (value) => {
    const map = {
      high: "bg-rose-100 text-rose-700 border-rose-200",
      medium: "bg-amber-100 text-amber-700 border-amber-200",
      low: "bg-blue-100 text-blue-700 border-blue-200",
      critical: "bg-red-100 text-red-700 border-red-200",
    };
    return map[value?.toLowerCase()] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({
      bugId: "",
      module_name: "",
      status: "",
      priority: "",
      severity: "",
      search: "",
      reported_by: "", // 🆕 CLEAR NEW FILTER
    });
  };

  // 🔥 Pure client-side filtering - no API calls, instant results
  const filteredBugs = bugs.filter((bug) => {
    const matchesBugId =
      !filters.bugId || bug.id.toString().includes(filters.bugId);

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

    // 🆕 REPORTED BY FILTER
    const matchesReportedBy =
      !filters.reported_by ||
      bug.reported_by_name?.toLowerCase().includes(filters.reported_by.toLowerCase());

    return (
      matchesBugId &&
      matchesSearch &&
      matchesModule &&
      matchesStatus &&
      matchesPriority &&
      matchesSeverity &&
      matchesReportedBy // 🆕 ADD TO FILTER LOGIC
    );
  });

  const grouped = filteredBugs.reduce((acc, bug) => {
    const proj = bug.project_name || "Unassigned Project";
    acc[proj] = acc[proj] || [];
    acc[proj].push(bug);
    return acc;
  }, {});

  const uniqueModules = [...new Set(bugs.map((b) => b.module_name).filter(Boolean))];

  // 🆕 GET UNIQUE REPORTERS
  const uniqueReporters = [...new Set(bugs.map((b) => b.reported_by_name).filter(Boolean))];

  // 🆕 CALCULATE BUG COUNT PER REPORTER
  const reporterBugCounts = bugs.reduce((acc, bug) => {
    if (bug.reported_by_name) {
      acc[bug.reported_by_name] = (acc[bug.reported_by_name] || 0) + 1;
    }
    return acc;
  }, {});

  if (loading && page === 1)
    return (
      <div className="flex justify-center items-center h-64 bg-white rounded-2xl shadow-sm ring-1 ring-slate-100">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
      </div>
    );

  return (
    <div className="space-y-6 pb-8">
      <div className="p-6 bg-white shadow-sm ring-1 ring-slate-100 rounded-2xl">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            {/* 🔙 Back Button */}
            <div className="mb-4">
              <button
                onClick={() => navigate("/bugs")}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold hover:bg-slate-200 transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Bugs
              </button>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              Bugs to Retest
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-medium text-indigo-700">
                <ShieldCheck className="h-3 w-3" />
                Tester view ({filteredBugs.length})
              </span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Verify fixed bugs or send them back to developers.
            </p>
          </div>
        </div>

        {/* 🆕 REPORTER STATS CARD (Optional - shows bug count per tester) */}
        {filters.reported_by && (
          <div className="mb-4 p-4 bg-indigo-50 border-2 border-indigo-200 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-5 w-5 text-indigo-600" />
              <h3 className="font-bold text-indigo-900">
                Filtered by: {filters.reported_by}
              </h3>
            </div>
            <p className="text-sm text-indigo-700">
              Total bugs from this tester: <span className="font-bold">{filteredBugs.length}</span>
            </p>
          </div>
        )}

        {/* Filters Section */}
        <div className="bg-gradient-to-br from-white to-slate-50 shadow-lg border-2 border-slate-200 rounded-2xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
            {/* Bug ID Filter */}
            <div className="relative">
              <input
                type="text"
                name="bugId"
                value={filters.bugId}
                onChange={handleFilterChange}
                placeholder="Bug ID..."
                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
              />
              <Hash className="absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
            </div>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Search bugs..."
                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
              />
              <Search className="absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
            </div>

            {/* Module Name */}
            <select
              name="module_name"
              value={filters.module_name}
              onChange={handleFilterChange}
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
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
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
            >
              <option value="">All Status</option>
              <option value="fixed">Fixed</option>
              <option value="verified">Verified</option>
              <option value="reopen">Reopened</option>
            </select>

            {/* Priority */}
            <select
              name="priority"
              value={filters.priority}
              onChange={handleFilterChange}
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
            >
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            {/* 🆕 REPORTED BY FILTER */}
            <select
              name="reported_by"
              value={filters.reported_by}
              onChange={handleFilterChange}
              className="py-3 px-4 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
            >
              <option value="">All Testers</option>
              {uniqueReporters.sort().map((reporter, idx) => (
                <option key={idx} value={reporter}>
                  {reporter} ({reporterBugCounts[reporter] || 0})
                </option>
              ))}
            </select>

            {/* Clear Filters Button */}
            <button
              onClick={clearFilters}
              className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-slate-300 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all"
            >
              <Filter className="h-4 w-4" /> Clear
            </button>
          </div>

          {/* 🆕 QUICK STATS ROW (shows bug count per reporter) */}
          {Object.keys(reporterBugCounts).length > 0 && (
            <div className="mt-4 pt-4 border-t-2 border-slate-200">
              <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">
                Bug Count by Tester:
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(reporterBugCounts)
                  .sort((a, b) => b[1] - a[1]) // Sort by count descending
                  .map(([reporter, count]) => (
                    <button
                      key={reporter}
                      onClick={() => setFilters(prev => ({ ...prev, reported_by: reporter }))}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all ${filters.reported_by === reporter
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                      <User className="h-3 w-3" />
                      {reporter}
                      <span className={`ml-1 px-1.5 py-0.5 rounded-full ${filters.reported_by === reporter
                          ? 'bg-indigo-700'
                          : 'bg-slate-200'
                        }`}>
                        {count}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        {Object.keys(grouped).length === 0 && (
          <p className="text-slate-400 text-center py-10 text-sm">No bugs found matching your filters.</p>
        )}

        {Object.entries(grouped).map(([project, list]) => (
          <div key={project} className="mb-4 border border-slate-100 rounded-xl bg-slate-50/30">
            <div className="flex justify-between items-center bg-slate-50 px-4 py-3 rounded-t-xl">
              <button
                onClick={() => toggleExpandProject(project)}
                className="flex items-center gap-2 font-semibold text-slate-700 w-full text-left"
              >
                <span className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-semibold">
                  {list.length}
                </span>
                {project}
                {expandedProject[project] ? (
                  <ChevronDown className="h-5 w-5 ml-auto text-slate-400" />
                ) : (
                  <ChevronRight className="h-5 w-5 ml-auto text-slate-400" />
                )}
              </button>
            </div>

            {expandedProject[project] && (
              <div className="overflow-x-auto max-h-[600px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-slate-50">
                <table className="min-w-full border-t border-slate-100 text-sm">
                  <thead className="sticky top-0 bg-white/70 backdrop-blur-sm z-10">
                    <tr className="bg-white/50">
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">ID</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Bug Title</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Module</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Priority</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Status</th>
                      {/* 🆕 REPORTED BY COLUMN (moved earlier in table) */}
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          Reported By
                        </div>
                      </th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Resolved By</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Steps</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Expected</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Actual</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Dev Comments</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">Assignee</th>
                      <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-400">
                        <div className="flex items-center gap-1">
                          <UserPlus className="h-3 w-3" />
                          Assigned By
                        </div>
                      </th>
                      <th className="px-3 py-2 text-center text-[11px] uppercase text-slate-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((b) => (
                      <tr key={b.id} className="bg-white hover:bg-slate-50/80 transition-colors">
                        <td className="px-3 py-2 border-t border-slate-100">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-700 rounded-md font-mono text-xs font-bold">
                            <Hash className="h-3 w-3" />
                            {b.id}
                          </span>
                        </td>
                        <td className="px-3 py-2 border-t border-slate-100 font-semibold">{b.bug_title}</td>
                        <td className="px-3 py-2 border-t border-slate-100">
                          <span className="inline-flex px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            {b.module_name || "N/A"}
                          </span>
                        </td>
                        <td className="px-3 py-2 border-t border-slate-100">
                          <span className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold border ${getColor(b.priority)}`}>
                            {b.priority}
                          </span>
                        </td>
                        <td className="px-3 py-2 border-t border-slate-100">
                          <span className="capitalize font-medium">{b.status}</span>
                        </td>
                        {/* 🆕 REPORTED BY CELL */}
                        <td className="px-3 py-2 border-t border-slate-100">
                          {b.reported_by_name ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium border border-blue-200">
                              <User className="h-3 w-3" />
                              {b.reported_by_name}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2 border-t border-slate-100">{b.resolved_by_name || "Pending"}</td>
                        <td className="px-3 py-2 border-t border-slate-100 max-w-xs truncate">{b.steps_to_reproduce || "N/A"}</td>
                        <td className="px-3 py-2 border-t border-slate-100 max-w-xs truncate">{b.expected_result || "N/A"}</td>
                        <td className="px-3 py-2 border-t border-slate-100 max-w-xs truncate">{b.actual_result || "N/A"}</td>
                        <td className="px-3 py-2 border-t border-slate-100 text-slate-700 max-w-xs truncate">
                          {b.dev_comments || "—"}
                        </td>
                        <td className="px-3 py-2 border-t border-slate-100">
                          {b.in_progress_by_name ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                              {b.in_progress_by_name}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                        {/* ASSIGNED BY CELL */}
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
                        <td className="px-3 py-2 border-t border-slate-100">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => verifyBug(b.id)}
                              className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold hover:bg-emerald-100 transition-colors"
                            >
                              Verify
                            </button>
                            <button
                              onClick={() => reopenBug(b.id)}
                              className="bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-bold hover:bg-rose-100 transition-colors"
                            >
                              Reopen
                            </button>
                            <button
                              onClick={() => handleEdit(b)}
                              className="p-1 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
                              title="Edit Bug"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(b.id)}
                              className="p-1 rounded-full hover:bg-rose-100 text-rose-600 transition-colors"
                              title="Delete Bug"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {page < totalPages && (
                  <div className="flex justify-center py-4 border-t border-slate-100">
                    <button
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full text-sm font-bold hover:bg-indigo-100 disabled:opacity-50 transition-all"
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

      {/* Edit Modal */}
      {isEditModalOpen && editBugData && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-center items-center">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 relative animate-fadeIn border border-slate-200">
            <button
              onClick={closeEditModal}
              className="absolute top-3 right-3 text-slate-500 hover:text-slate-700 transition-colors"
            >
              ✕
            </button>

            <h2 className="text-xl font-bold text-slate-800 mb-4">Edit Bug</h2>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                try {
                  await bugsAPI.edit(editBugData.id, formData);
                  alert("Bug updated successfully ✅");
                  closeEditModal();
                  fetchBugs(1, true);
                } catch (err) {
                  console.error("Error updating bug:", err);
                  alert("Failed to update bug ❌");
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-semibold text-slate-700">Module Name</label>
                <input
                  name="module_name"
                  defaultValue={editBugData.module_name}
                  className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Bug Title</label>
                <input
                  name="bug_title"
                  defaultValue={editBugData.bug_title}
                  className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Steps to Reproduce</label>
                <textarea
                  name="steps_to_reproduce"
                  defaultValue={editBugData.steps_to_reproduce}
                  rows="2"
                  className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Expected Result</label>
                <textarea
                  name="expected_result"
                  defaultValue={editBugData.expected_result}
                  rows="2"
                  className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Actual Result</label>
                <textarea
                  name="actual_result"
                  defaultValue={editBugData.actual_result}
                  rows="2"
                  className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Severity</label>
                  <select
                    name="severity"
                    defaultValue={editBugData.severity}
                    className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700">Priority</label>
                  <select
                    name="priority"
                    defaultValue={editBugData.priority}
                    className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Attachment (optional)</label>
                <input
                  type="file"
                  name="attachment"
                  className="w-full p-2 mt-1 border-2 border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TesterBugs;
