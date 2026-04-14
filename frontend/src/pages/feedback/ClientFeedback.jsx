import React, { useEffect, useState } from "react";
import { clientAPI } from "../../services/api";
import { Star, Send } from "lucide-react";
import { toast } from "react-hot-toast";

const ClientFeedback = () => {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    project_id: "",
    rating: 0,
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    clientAPI.getProjects().then((res) => setProjects(res.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.project_id || !form.rating || !form.message)
      return toast.error("All fields are required");

    try {
      setSubmitting(true);
      await clientAPI.createFeedback(form);
      toast.success("Feedback submitted successfully!");
      setForm({ project_id: "", rating: 0, message: "" });
    } catch {
      toast.error("Error submitting feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6 text-slate-800">Submit Feedback</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Project Select */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Select Project
          </label>
          <select
            value={form.project_id}
            onChange={(e) => setForm({ ...form, project_id: e.target.value })}
            className="w-full border-2 border-slate-200 rounded-xl p-3"
          >
            <option value="">-- Select --</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        {/* Rating */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Rating
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((r) => (
              <Star
                key={r}
                onClick={() => setForm({ ...form, rating: r })}
                className={`h-6 w-6 cursor-pointer ${
                  r <= form.rating
                    ? "text-yellow-400 fill-yellow-400"
                    : "text-slate-300"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Message */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Message
          </label>
          <textarea
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            rows="5"
            placeholder="Write your feedback..."
            className="w-full border-2 border-slate-200 rounded-xl p-3"
          />
        </div>
        
        <button
          type="submit"
          disabled={submitting}
          className="bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 hover:shadow-lg"
        >
          <Send className="h-5 w-5" />
          {submitting ? "Submitting..." : "Submit Feedback"}
        </button>
      </form>
      
    </div>
  );
};

export default ClientFeedback;
