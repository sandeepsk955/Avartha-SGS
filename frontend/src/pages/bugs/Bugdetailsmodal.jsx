import React, { useState, useEffect } from 'react';
import { X, Bug, AlertCircle, Paperclip, ExternalLink, MessageSquare, User, Calendar, Loader } from 'lucide-react';
import { bugsAPI } from '../../services/api';
import toast from 'react-hot-toast';

const BugDetailsModal = ({ bug, onClose }) => {
  const [comments, setComments] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (bug?.original_id) {
      fetchComments();
    }
  }, [bug]);

  const fetchComments = async () => {
    try {
      setLoading(true);
      const response = await bugsAPI.getComments(bug.original_id);
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast.error('Failed to load bug comments');
    } finally {
      setLoading(false);
    }
  };

  if (!bug) return null;

  const priorityColors = {
    low: 'bg-gray-100 text-gray-700 border-gray-300',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    high: 'bg-orange-100 text-orange-700 border-orange-300',
    critical: 'bg-red-100 text-red-700 border-red-300',
  };

  const statusColors = {
    open: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-purple-100 text-purple-700',
    resolved: 'bg-green-100 text-green-700',
    closed: 'bg-gray-100 text-gray-700',
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-500 to-rose-600 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Bug className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold text-white/80">
                    #{bug.original_id}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${statusColors[bug.status] || 'bg-gray-100 text-gray-700'}`}>
                    {bug.status?.replace(/_/g, ' ').toUpperCase()}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold border ${priorityColors[bug.priority] || priorityColors.medium}`}>
                    {bug.priority?.toUpperCase()}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-white">Bug Details</h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="max-h-[70vh] overflow-y-auto p-6 space-y-6">
          <style jsx>{`
            div::-webkit-scrollbar {
              width: 8px;
            }
            div::-webkit-scrollbar-track {
              background: #f1f5f9;
              border-radius: 4px;
            }
            div::-webkit-scrollbar-thumb {
              background: #cbd5e1;
              border-radius: 4px;
            }
            div::-webkit-scrollbar-thumb:hover {
              background: #94a3b8;
            }
          `}</style>

          {/* Bug Title */}
          <div className="bg-gradient-to-br from-red-50 to-rose-50 rounded-xl p-4 border-2 border-red-200">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-red-900 mb-1">Title</h3>
                <p className="text-base font-semibold text-red-800">{bug.title}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {bug.description && (
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 mb-2">Description</h3>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{bug.description}</p>
            </div>
          )}

          {/* Actual Result */}
          {loading ? (
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-center justify-center gap-2 py-4">
                <Loader className="h-5 w-5 text-blue-600 animate-spin" />
                <span className="text-sm text-blue-600 font-medium">Loading details...</span>
              </div>
            </div>
          ) : comments?.actual_result ? (
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <h3 className="text-sm font-bold text-blue-900 mb-2">Actual Result</h3>
              <p className="text-sm text-blue-800 whitespace-pre-wrap">{comments.actual_result}</p>
            </div>
          ) : null}

          {/* Expected Result */}
          {comments?.expected_result && (
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <h3 className="text-sm font-bold text-green-900 mb-2">Expected Result</h3>
              <p className="text-sm text-green-800 whitespace-pre-wrap">{comments.expected_result}</p>
            </div>
          )}

          {/* Attachments */}
          {comments?.attachment_urls && comments.attachment_urls.length > 0 && (
            <div className="bg-purple-50 rounded-xl p-4 border border-purple-200">
              <div className="flex items-center gap-2 mb-3">
                <Paperclip className="h-4 w-4 text-purple-600" />
                <h3 className="text-sm font-bold text-purple-900">
                  Attachments ({comments.attachment_urls.length})
                </h3>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <style jsx>{`
                  div::-webkit-scrollbar {
                    width: 6px;
                  }
                  div::-webkit-scrollbar-track {
                    background: #faf5ff;
                    border-radius: 3px;
                  }
                  div::-webkit-scrollbar-thumb {
                    background: #c084fc;
                    border-radius: 3px;
                  }
                  div::-webkit-scrollbar-thumb:hover {
                    background: #a855f7;
                  }
                `}</style>
                {comments.attachment_urls.map((url, index) => (
                  <a
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-white rounded-lg border border-purple-200 hover:border-purple-400 hover:shadow-md transition-all group"
                  >
                    <ExternalLink className="h-4 w-4 text-purple-600 group-hover:text-purple-700" />
                    <span className="text-sm text-purple-700 font-medium truncate flex-1 group-hover:text-purple-900">
                      {url.split('/').pop() || `Attachment ${index + 1}`}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Developer Comments */}
          {comments?.dev_comments && (
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-bold text-amber-900">Developer Comments</h3>
              </div>
              <p className="text-sm text-amber-800 whitespace-pre-wrap">{comments.dev_comments}</p>
            </div>
          )}

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-4">
            {bug.assigned_to_name && (
              <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-200">
                <div className="flex items-center gap-2 mb-1">
                  <User className="h-4 w-4 text-indigo-600" />
                  <h3 className="text-xs font-bold text-indigo-900">Assigned To</h3>
                </div>
                <p className="text-sm text-indigo-800 font-medium">{bug.assigned_to_name}</p>
              </div>
            )}

            {comments?.created_at && (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-slate-600" />
                  <h3 className="text-xs font-bold text-slate-700">Created At</h3>
                </div>
                <p className="text-sm text-slate-600 font-medium">
                  {new Date(comments.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 p-4 bg-slate-50">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default BugDetailsModal;