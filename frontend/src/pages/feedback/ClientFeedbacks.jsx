import React, { useEffect, useState } from "react";
import { clientAPI } from "../../services/api";
import { Star, User, FolderGit2, Calendar, MessageCircle } from "lucide-react";

const ClientFeedbacks = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        const res = await clientAPI.getAll();
        console.log("Fetched feedbacks:", res.data);
        setFeedbacks(res.data);
      } catch (err) {
        console.error("Error fetching feedbacks:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeedbacks();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-[#FF3C1F]" />
      </div>
    );
  }

  if (feedbacks.length === 0) {
    return (
      <div className="text-center py-24 bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-inner">
        <MessageCircle className="h-12 w-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-slate-700 mb-2">
          No client feedbacks yet
        </h2>
        <p className="text-slate-500 max-w-md mx-auto">
          Client feedbacks will appear here once clients start submitting their reviews.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-8">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Client Feedbacks</h1>
        <p className="text-slate-500">
          Overview of all client feedbacks across projects.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {feedbacks.map((fb) => (
          <div
            key={fb.id}
            className="bg-white border-2 border-slate-100 rounded-3xl shadow-lg hover:shadow-xl transition-all p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <FolderGit2 className="h-6 w-6 text-[#FF3C1F]" />
                <h3 className="text-lg font-semibold text-slate-800">
                  {fb.project_title || "Unknown Project"}
                </h3>
              </div>
            </div>

            <p className="text-slate-600 text-sm mb-4 italic">
              "{fb.message}"
            </p>

            <div className="flex justify-between items-center text-sm border-t pt-3 text-slate-600">
              <span className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400" /> {fb.client_name || "Anonymous"}
              </span>
              <span className="flex gap-1">
                {[1, 2, 3, 4, 5].map((r) => (
                  <Star
                    key={r}
                    className={`h-4 w-4 ${
                      r <= fb.rating ? "text-yellow-400 fill-yellow-400" : "text-slate-300"
                    }`}
                  />
                ))}
              </span>
            </div>

            <div className="flex justify-between items-center mt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />{" "}
                {new Date(fb.created_at).toLocaleDateString()}
              </span>
              {fb.sprint?.name && (
                <span className="text-slate-500">Sprint: {fb.sprint.name}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ClientFeedbacks;
