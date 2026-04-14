import React, { useState, useEffect } from 'react';
import { CheckSquare, Plus, Edit2, Trash2, Clock, User, Save, X, Target } from 'lucide-react';
import { authAPI, subtasksAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const SubTasks = ({ parentTaskId, onUpdate }) => {
  const [subTasks, setSubTasks] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    estimated_hours: '',
    assigned_to: ''
  });
  const [users, setUsers] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    fetchSubTasks();
    fetchUsers();
  }, [parentTaskId]);

  const fetchSubTasks = async () => {
    if (!parentTaskId) {
      setSubTasks([]);
      return;
    }
    try {
      const res = await subtasksAPI.getByTask(parentTaskId);
      console.log('Fetched subtasks:', res.data);
      setSubTasks(res.data || []);
    } catch (err) {
      console.error('Error fetching subtasks:', err);
      setSubTasks([]);
    }
  };

  const fetchUsers = async () => {
    try {
      const allUsers = await authAPI.getUsers();
      console.log('Fetched users:', allUsers.data);
      setUsers(allUsers.data);
    } catch (err) {
      console.error('Error fetching users:', err);
      setUsers([]);
    }
  };

  const handleAddSubTask = async () => {
    if (!formData.title.trim()) return;
    try {
      const res = await subtasksAPI.create({
        parent_task_id: Number(parentTaskId),
        title: formData.title,
        description: formData.description || '',
        estimated_hours: formData.estimated_hours
          ? parseFloat(formData.estimated_hours)
          : null,
        assigned_to: formData.assigned_to ? Number(formData.assigned_to) : null,
      });
      setSubTasks((prev) => [...prev, res.data]);
      resetForm();
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error creating subtask:', err);
    }
  };

  const handleEditSubTask = (subTaskId) => {
    const subTask = subTasks.find((st) => st.id === subTaskId);
    if (subTask) {
      setFormData({
        title: subTask.title,
        description: subTask.description || '',
        estimated_hours: subTask.estimated_hours || '',
        assigned_to: subTask.assigned_to || ''
      });
      setEditingId(subTaskId);
      setShowAddForm(true);
    }
  };

  const handleUpdateSubTask = async () => {
    if (!formData.title.trim()) return;
    try {
      await subtasksAPI.update(editingId, {
        title: formData.title,
        description: formData.description || '',
        estimated_hours: formData.estimated_hours
          ? parseFloat(formData.estimated_hours)
          : null,
        assigned_to: formData.assigned_to ? Number(formData.assigned_to) : null,
      });
      await fetchSubTasks();
      resetForm();
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error updating subtask:', err);
    }
  };

  const handleDeleteSubTask = async (subTaskId) => {
    if (!window.confirm('Are you sure you want to delete this sub-task?')) return;
    try {
      await subtasksAPI.delete(subTaskId);
      setSubTasks((prev) => prev.filter((st) => st.id !== subTaskId));
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error deleting subtask:', err);
    }
  };

  const handleToggleComplete = async (subTaskId) => {
    const current = subTasks.find((st) => st.id === subTaskId);
    if (!current) return;
    try {
      await subtasksAPI.update(subTaskId, { completed: !current.completed });
      setSubTasks((prev) =>
        prev.map((st) =>
          st.id === subTaskId ? { ...st, completed: !st.completed } : st
        )
      );
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error toggling subtask:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      estimated_hours: '',
      assigned_to: ''
    });
    setShowAddForm(false);
    setEditingId(null);
  };

  const completedCount = subTasks.filter((st) => st.completed).length;
  const totalCount = subTasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-lg border border-slate-200/60 p-8">
      {/* Enhanced Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-[#FF3C1F] rounded-xl shadow-lg">
              <Target className="w-6 h-6 text-white" />
            </div>
            Sub-tasks
          </h2>
          <p className="text-sm text-slate-600 mt-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full font-medium">
              <CheckSquare className="w-4 h-4" />
              {completedCount} of {totalCount} completed
            </span>
            <span className="text-slate-400">•</span>
            <span className="font-semibold text-[#FF3C1F]">{Math.round(progress)}%</span>
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#FF3C1F] text-white rounded-xl hover:bg-[#E63516] shadow-lg hover:shadow-xl transition-all duration-200 font-medium"
        >
          <Plus className="w-5 h-5" />
          Add Sub-task
        </button>
      </div>

      {/* Enhanced Progress Bar */}
      {totalCount > 0 && (
        <div className="mb-8">
          <div className="relative w-full bg-gradient-to-r from-slate-100 to-slate-200 rounded-full h-3 shadow-inner overflow-hidden">
            <div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 rounded-full transition-all duration-500 ease-out shadow-lg"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent"></div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Add/Edit Form */}
      {showAddForm && (
        <div className="mb-8 p-6 bg-white border-2 border-red-100 rounded-2xl shadow-xl">
          <h3 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
            <div className="w-1 h-6 bg-[#FF3C1F] rounded-full"></div>
            {editingId ? 'Edit Sub-task' : 'New Sub-task'}
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
                placeholder="Enter sub-task title"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] resize-none transition-all"
                placeholder="Add details about this sub-task"
                rows="3"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Estimated Hours
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={formData.estimated_hours}
                  onChange={(e) =>
                    setFormData({ ...formData, estimated_hours: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-400" />
                  Assign To
                </label>
                <select
                  value={formData.assigned_to}
                  onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
                >
                  <option value="">Unassigned</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={resetForm}
                className="flex items-center gap-2 px-5 py-2.5 border-2 border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium transition-all"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={editingId ? handleUpdateSubTask : handleAddSubTask}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#FF3C1F] text-white rounded-xl hover:bg-[#E63516] shadow-lg hover:shadow-xl font-medium transition-all"
              >
                <Save className="w-4 h-4" />
                {editingId ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Sub-tasks List */}
      <div className="space-y-3">
        {subTasks.length > 0 ? (
          subTasks.map((subTask) => (
            <div
              key={subTask.id}
              className={`group relative p-5 border-2 rounded-2xl transition-all duration-200 ${
                subTask.completed
                  ? 'bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200'
                  : 'bg-white border-slate-200 hover:border-red-300 hover:shadow-lg'
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Enhanced Checkbox */}
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={subTask.completed}
                    onChange={() => handleToggleComplete(subTask.id)}
                    className="w-6 h-6 text-[#FF3C1F] rounded-lg border-2 border-slate-300 cursor-pointer focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all"
                  />
                  {subTask.completed && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <CheckSquare className="w-6 h-6 text-emerald-600" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h4
                        className={`font-semibold text-base mb-1 ${
                          subTask.completed
                            ? 'line-through text-slate-500'
                            : 'text-slate-900'
                        }`}
                      >
                        {subTask.title}
                      </h4>

                      {subTask.description && (
                        <p
                          className={`text-sm leading-relaxed mb-3 ${
                            subTask.completed ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {subTask.description}
                        </p>
                      )}

                      {/* Enhanced Meta Info */}
                      <div className="flex flex-wrap items-center gap-2">
                        {subTask.assigned_to_name && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-50 to-orange-50 border border-red-100 text-[#FF3C1F] text-xs font-medium">
                            <User className="h-3.5 w-3.5" />
                            {subTask.assigned_to_name}
                          </span>
                        )}
                        {subTask.estimated_hours > 0 && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-100 text-amber-700 text-xs font-medium">
                            <Clock className="h-3.5 w-3.5" />
                            {subTask.estimated_hours}h
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Enhanced Actions */}
                    {!subTask.completed && (user?.role === 'admin' || user?.id === subTask.assigned_to || user?.id === subTask.parent_assigned_to) && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEditSubTask(subTask.id)}
                          className="p-2 text-slate-400 hover:text-[#FF3C1F] hover:bg-red-50 rounded-lg transition-all"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSubTask(subTask.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-16 px-4">
            <div className="inline-flex p-4 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl mb-4">
              <CheckSquare className="w-12 h-12 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium mb-2">No sub-tasks yet</p>
            <p className="text-sm text-slate-500 mb-4">Break down your task into smaller, manageable pieces</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF3C1F] text-white rounded-xl hover:bg-[#E63516] shadow-lg hover:shadow-xl transition-all font-medium"
            >
              <Plus className="w-4 h-4" />
              Add your first sub-task
            </button>
          </div>
        )}
      </div>

      {/* Enhanced Summary */}
      {subTasks.length > 0 && (
        <div className="mt-8 pt-6 border-t-2 border-slate-100">
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Total</p>
              <p className="text-3xl font-bold text-slate-900">{totalCount}</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-200">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">Completed</p>
              <p className="text-3xl font-bold text-emerald-600">{completedCount}</p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border border-red-200">
              <p className="text-xs font-semibold text-[#FF3C1F] uppercase tracking-wide mb-1">Est. Hours</p>
              <p className="text-3xl font-bold text-[#FF3C1F]">
                {subTasks.reduce((sum, st) => sum + (st.estimated_hours || 0), 0)}h
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubTasks;