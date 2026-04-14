import React, { useEffect, useState } from "react";
import { reportsAPI } from "../../services/api";
import { FileDown, Loader2, Bug, Activity, ArrowDownToLine, Filter, X } from "lucide-react";

const ReportsBugs = () => {
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    try {
      const res = await reportsAPI.getBugSummary();
      setReport(res.data);
    } catch (error) {
      console.error("Error fetching bug summary:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (projectId, status = null) => {
    try {
      // Build query params
      const params = {};
      if (status) {
        params.status = status;
      }

      const response = await reportsAPI.downloadBugReport(projectId, {
        responseType: "blob",
        params: params,
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      
      // Generate filename with status if filtered
      const statusSuffix = status ? `_${status}` : "";
      const projectName = report.find(r => r.project_id === projectId)?.project_name || `Project_${projectId}`;
      link.setAttribute("download", `${projectName.replace(/\s+/g, '_')}${statusSuffix}_bug_report.xlsx`);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error downloading bug report:", error);
      alert("Failed to download report");
    }
  };

  const handleFilteredDownload = () => {
    if (!selectedProject) {
      alert("Please select a project");
      return;
    }

    handleDownload(parseInt(selectedProject), selectedStatus || null);
    setShowFilterModal(false);
    
    // Reset filters
    setSelectedProject("");
    setSelectedStatus("");
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin h-12 w-12 text-indigo-600" />
      </div>
    );
  }

  const totalProjects = report.length;
  const totalBugs = report.reduce((sum, r) => sum + (r.total_bugs || 0), 0);
  const totalOpen = report.reduce((sum, r) => sum + (r.open_bugs || 0), 0);
  const totalFixed = report.reduce((sum, r) => sum + (r.fixed_bugs || 0), 0);
  const totalReopened = report.reduce((sum, r) => sum + (r.reopened_bugs || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            Bug Reports
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-600">
              <Bug className="h-3 w-3" />
              QA Overview
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View bug statistics by project and download detailed Excel reports.
          </p>
        </div>
        
        {/* Filtered Download Button */}
        {report.length > 0 && (
          <button
            onClick={() => setShowFilterModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-md"
          >
            <Filter className="h-4 w-4" />
            Download with Filters
          </button>
        )}
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <StatCard
          title="Projects with bugs"
          value={totalProjects}
          description="Projects in this report"
          tone="slate"
        />
        <StatCard
          title="Total bugs"
          value={totalBugs}
          description="All reported issues"
          tone="indigo"
        />
        <StatCard
          title="Open bugs"
          value={totalOpen}
          description="Need developer action"
          tone="amber"
        />
        <StatCard
          title="Fixed"
          value={totalFixed}
          description="Resolved by dev team"
          tone="emerald"
        />
        <StatCard
          title="Reopened"
          value={totalReopened}
          description="Needs retesting"
          tone="rose"
        />
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm ring-1 ring-slate-100 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-slate-400" />
            <p className="text-sm text-slate-600">
              {report.length > 0
                ? `Showing ${report.length} project${report.length > 1 ? "s" : ""}`
                : "No bug data available."}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  Total Bugs
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  Open
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  Fixed
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  Reopened
                </th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-50">
              {report.length > 0 ? (
                report.map((r) => (
                  <tr key={r.project_id} className="hover:bg-slate-50/60 transition">
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">
                      {r.project_name || `Project #${r.project_id}`}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {r.total_bugs}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                        {r.open_bugs}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                        {r.fixed_bugs}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                        {r.reopened_bugs}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDownload(r.project_id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        <FileDown className="h-4 w-4" />
                        Download All
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="6"
                    className="text-center text-slate-400 py-8 text-sm"
                  >
                    No bug data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-center items-center">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-fadeIn border-2 border-slate-200">
            <button
              onClick={() => {
                setShowFilterModal(false);
                setSelectedProject("");
                setSelectedStatus("");
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Filter className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Download Filtered Report</h2>
                <p className="text-sm text-slate-500">Select project and optional status filter</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Project Selection */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Project <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                >
                  <option value="">Select a project...</option>
                  {report.map((r) => (
                    <option key={r.project_id} value={r.project_id}>
                      {r.project_name || `Project #${r.project_id}`} ({r.total_bugs} bugs)
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Selection */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Status Filter (Optional)
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                >
                  <option value="">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="fixed">Fixed</option>
                  <option value="verified">Verified</option>
                  <option value="reopen">Reopened</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              {/* Info Box */}
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                <p className="text-xs text-blue-800">
                  💡 <strong>Tip:</strong> Leave status as "All Statuses" to download all bugs for the selected project.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowFilterModal(false);
                  setSelectedProject("");
                  setSelectedStatus("");
                }}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleFilteredDownload}
                disabled={!selectedProject}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <FileDown className="h-4 w-4" />
                Download Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, description, tone = "slate" }) => {
  const toneMap = {
    slate: "bg-slate-50 text-slate-700 border-slate-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 p-4 hover:shadow-md transition-shadow">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
        {title}
      </p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
      <span
        className={`inline-flex items-center gap-1 mt-3 rounded-full px-2.5 py-1 text-[10px] font-bold border ${toneMap[tone]}`}
      >
        {title}
      </span>
    </div>
  );
};

export default ReportsBugs;