import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { clientAPI } from "../../services/api";
import { FolderGit2, Clock, CheckCircle, AlertCircle } from "lucide-react";

const ClientDashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await clientAPI.getDashboard();
        setDashboard(res.data);
      } catch (err) {
        console.error("Error fetching dashboard:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-[#FF3C1F]" />
      </div>
    );
  }

  if (!dashboard || dashboard.projects.length === 0) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="h-10 w-10 text-slate-400 mx-auto mb-3" />
        <h2 className="text-xl font-semibold text-slate-600">
          No projects assigned yet
        </h2>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Welcome, {user?.name}
        </h1>
        <p className="text-slate-500">
          Here’s an overview of your projects and sprint progress.
        </p>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {dashboard.projects.map((p) => (
          <div
            key={p.project.id}
            className="bg-white border-2 border-slate-100 rounded-3xl shadow-lg hover:shadow-xl transition-all p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-red-50 flex items-center justify-center border border-red-100">
                  <FolderGit2 className="h-6 w-6 text-[#FF3C1F]" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {p.project.title}
                </h2>
              </div>
            </div>

            <p className="text-sm text-slate-500 mb-4 line-clamp-3">
              {p.project.description}
            </p>

            <div className="flex justify-between text-sm text-slate-600 font-medium border-t pt-3">
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4 text-amber-500" /> {p.sprint_count}{" "}
                sprints
              </span>
              {p.active_sprint ? (
                <span className="flex items-center gap-1 text-green-600">
                  <CheckCircle className="h-4 w-4" /> Active:{" "}
                  {p.active_sprint.name}
                </span>
              ) : (
                <span className="text-slate-400">No active sprint</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ClientDashboard;
