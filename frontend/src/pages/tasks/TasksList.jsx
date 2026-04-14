// import React, { useState, useEffect, useRef } from 'react';
// import { Link, useNavigate } from 'react-router-dom';
// import { useAuth } from '../../contexts/AuthContext';
// import { tasksAPI, projectsAPI, subtasksAPI, bugsAPI } from '../../services/api';
// import {
//   Plus, Filter, Search, ChevronRight, ChevronDown, Clock,
//   CheckCircle, AlertCircle, Bug, Edit2, FolderOpen,
//   ListChecks, Zap, X, User as UserIcon, Upload as UploadIcon, Trash2
// } from 'lucide-react';
// import toast from "react-hot-toast";
// import TaskForm from './TaskForm';
// import { validateSearch } from '../../services/searchValidation';

// const TasksList = () => {
//   const { user } = useAuth();
//   const navigate = useNavigate();

//   const [tasks, setTasks] = useState([]);
//   const [projects, setProjects] = useState([]);
//   const [loading, setLoading] = useState(true);
  
//   const [showTaskForm, setShowTaskForm] = useState(false);
//   const [editingTask, setEditingTask] = useState(null);

//   const [pageSize] = useState(10);
//   const [totalCount, setTotalCount] = useState(0);
//   const [hasMore, setHasMore] = useState(true);
//   const [loadingMore, setLoadingMore] = useState(false);

//   const sheetInputRef = useRef(null);
//   const [sheetCtx, setSheetCtx] = useState({ taskId: null, projectId: null });

//   const [mySubtasks, setMySubtasks] = useState([]);
//   const [expandedProjects, setExpandedProjects] = useState({});
//   const [searchText, setSearchText] = useState('');

//   const [filters, setFilters] = useState({
//     status: '',
//     project_id: '',
//     type: '',
//     // search: '',
//   });

//   useEffect(() => {
//     if (user) {
//       fetchMySubtasks();
//     }
//   }, [user]);

//   useEffect(() => {
//     fetchData();
//   }, [filters]);

//   const fetchData = async () => {
//     try {
//       setLoading(true);

//       const taskParams = {
//         ...filters,
//         skip: 0,
//         limit: pageSize,
//       };

//       const [tasksRes, projectsRes] = await Promise.all([
//         tasksAPI.getAll(taskParams),
//         projectsAPI.getAll(),
//       ]);

//       const resData = tasksRes.data;
//       let pageTasks = [];
//       let total = 0;

//       if (Array.isArray(resData)) {
//         pageTasks = resData;
//         total = resData.length;
//       } else if (resData && typeof resData === 'object') {
//         pageTasks = resData.tasks || [];
//         total = resData.count ?? pageTasks.length;
//       }

//       setTasks(pageTasks);
//       setTotalCount(total);
//       setHasMore(pageTasks.length < total);

//       setProjects(projectsRes.data || []);

//       const initialExpanded = {};
//       (projectsRes.data || []).forEach(project => {
//         initialExpanded[project.id] = true;
//       });
//       setExpandedProjects(initialExpanded);
//     } catch (error) {
//       console.error('Error fetching tasks:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const loadMore = async () => {
//     try {
//       setLoadingMore(true);

//       const params = {
//         ...filters,
//         skip: Array.isArray(tasks) ? tasks.length : 0,
//         limit: pageSize,
//       };

//       const res = await tasksAPI.getAll(params);
//       const resData = res.data;

//       let newTasks = [];
//       let total = totalCount;

//       if (Array.isArray(resData)) {
//         newTasks = resData;
//         total = resData.length;
//       } else if (resData && typeof resData === 'object') {
//         newTasks = resData.tasks || [];
//         total = resData.count ?? totalCount;
//       }

//       setTotalCount(total);

//       setTasks(prev => {
//         const prevSafe = Array.isArray(prev) ? prev : [];
//         const combined = [...prevSafe, ...newTasks];
//         setHasMore(combined.length < total);
//         return combined;
//       });
//     } catch (err) {
//       console.error('Error loading more tasks:', err);
//       toast.error('Failed to load more tasks');
//     } finally {
//       setLoadingMore(false);
//     }
//   };

//   const fetchMySubtasks = async () => {
//     try {
//       const res = await subtasksAPI.getMy();
//       setMySubtasks(res.data || []);
//     } catch (err) {
//       console.error('Error fetching my subtasks:', err);
//       setMySubtasks([]);
//     }
//   };

//   const toggleProject = (projectId) => {
//     setExpandedProjects(prev => ({
//       ...prev,
//       [projectId]: !prev[projectId]
//     }));
//   };

//   const openEditModal = (task) => {
//     setEditingTask(task);
//     setShowTaskForm(true);
//   };

//   const handleTaskFormSuccess = () => {
//     setShowTaskForm(false);
//     setEditingTask(null);
//     fetchData();
//   };

//   const handleTaskFormCancel = () => {
//     setShowTaskForm(false);
//     setEditingTask(null);
//   };

//   const onSheetSelected = async (e) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     try {
//       const fd = new FormData();
//       fd.append('file', file);
//       if (sheetCtx.taskId) fd.append('task_id', String(sheetCtx.taskId));
//       if (sheetCtx.projectId) fd.append('project_id', String(sheetCtx.projectId));

//       await bugsAPI.uploadSheet(fd);
//       toast.success('Bug sheet uploaded successfully!');

//       fetchData();
//     } catch (err) {
//       console.error('Upload bug sheet failed:', err);
//       toast.error('Failed to upload bug sheet');
//     } finally {
//       e.target.value = '';
//     }
//   };

//   const getStatusIcon = (status) => {
//     switch (status) {
//       case 'todo':
//         return <Clock className="h-5 w-5 text-slate-400" />;
//       case 'in_progress':
//         return <Clock className="h-5 w-5 text-blue-500" />;
//       case 'testing_failed':
//         return <AlertCircle className="h-5 w-5 text-rose-600" />;
//       case 'deployment':
//         return <Zap className="h-5 w-5 text-violet-500" />;
//       case 'ready_for_testing':
//         return <AlertCircle className="h-5 w-5 text-amber-500" />;
//       case 'testing':
//         return <AlertCircle className="h-5 w-5 text-orange-500" />;
//       case 'bug_reported':
//         return <Bug className="h-5 w-5 text-rose-500" />;
//       case 'completed':
//         return <CheckCircle className="h-5 w-5 text-emerald-500" />;
//       default:
//         return <Clock className="h-5 w-5 text-slate-400" />;
//     }
//   };

//   const formatStatus = (status) =>
//     status
//       .split('_')
//       .map((s) => s[0].toUpperCase() + s.slice(1))
//       .join(' ');
//     const handleSearchChange = (e) => {
//       const { value } = e.target;
//       const result = validateSearch(value);

//       if (!result.ok) {
//         toast.error(result.error);
//         return;
//       }

//       setSearchText(result.value);
//     };


//   const handleFilterChange = (e) =>
//     setFilters({ ...filters, [e.target.name]: e.target.value });

//   const safeTasks = Array.isArray(tasks) ? tasks : [];

//   // const filteredTasks = safeTasks.filter(
//   //   (task) =>
//   //     !filters.search ||
//   //     task.title?.toLowerCase().includes(filters.search.toLowerCase()) ||
//   //     task.description?.toLowerCase().includes(filters.search.toLowerCase())
//   // );
//   const filteredTasks = safeTasks.filter((task) => {
//     if (!searchText) return true;
//     const q = searchText.toLowerCase();
//     return (
//       task.title?.toLowerCase().includes(q) ||
//       task.description?.toLowerCase().includes(q)
//     );
//   });

//   const groupedTasks = projects.reduce((acc, project) => {
//     const projectTasks = filteredTasks.filter(
//       task => task.project_id === project.id
//     );
//     if (projectTasks.length > 0) {
//       acc[project.id] = {
//         project: project,
//         tasks: projectTasks
//       };
//     }
//     return acc;
//   }, {});

//   const unassignedTasks = filteredTasks.filter(task => !task.project_id);

//   const handleDeleteTask = async (task) => {
//     const canDelete =
//       user?.role === 'admin' || user?.role === 'scrum_master' || (user?.role === 'developer' && task.created_by === user.id);

//     if (!canDelete) {
//       toast.error("You don't have permission to delete this task.");
//       return;
//     }

//     if (!window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) return;

//     try {
//       await tasksAPI.delete(task.id);
//       toast.success('Task deleted');
//       fetchData();
//     } catch (err) {
//       console.error('Delete task failed:', err);
//       toast.error(err?.response?.data?.detail || 'Failed to delete task');
//     }
//   };

//   if (loading)
//     return (
//       <div className="flex flex-col justify-center items-center h-96">
//         <div className="relative">
//           <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
//           <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
//         </div>
//         <p className="mt-4 text-slate-600 font-medium">Loading tasks...</p>
//       </div>
//     );

//   if (showTaskForm) {
//     return (
//       <TaskForm
//         task={editingTask}
//         onSuccess={handleTaskFormSuccess}
//         onCancel={handleTaskFormCancel}
//       />
//     );
//   }

//   return (
//     <div className="space-y-8 pb-8">
//       {/* Enhanced Header */}
//       <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-6">
//         <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>

//         <div className="relative flex items-center justify-between mb-4">
//           <div className="flex items-center gap-3">
//             <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
//               <ListChecks className="h-4 w-4 text-white" />
//               <span className="text-xs font-bold text-white uppercase tracking-wide">
//                 All Tasks
//               </span>
//             </div>
//             <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 shadow-sm">
//               <Zap className="h-3 w-3 text-amber-500" />
//               <span className="text-xs font-medium text-slate-700">{filteredTasks.length} Total</span>
//             </span>
//           </div>

//           <div className="flex items-center gap-3">
//             {/* Filters Inline */}
//             <Filter className="w-5 h-5 text-slate-500" />

//             <div className="relative">
//               {/* <input
//                 type="text"
//                 name="search"
//                 value={filters.search}
//                 onChange={handleFilterChange}
//                 placeholder="Search tasks..."
//                 className="pl-9 pr-4 py-2 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all min-w-[200px]"
//               /> */}
//               <input
//               type="text"
//               value={searchText}
//               onChange={handleSearchChange}
//               placeholder="Search tasks..."
//               className="pl-9 pr-4 py-2 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all min-w-[200px]"
//             />

//               <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
//             </div>

//             <select
//               name="project_id"
//               value={filters.project_id}
//               onChange={handleFilterChange}
//               className="py-2 px-4 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
//             >
//               <option value="">All Projects</option>
//               {projects.map((p) => (
//                 <option key={p.id} value={p.id}>
//                   {p.title}
//                 </option>
//               ))}
//             </select>

//             <select
//               name="status"
//               value={filters.status}
//               onChange={handleFilterChange}
//               className="py-2 px-4 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
//             >
//               <option value="">All Status</option>
//               <option value="todo">To Do</option>
//               <option value="in_progress">In Progress</option>
//               <option value="testing_failed">Testing Failed</option>
//               <option value="deployment">Deployment</option>
//               <option value="ready_for_testing">Ready for Testing</option>
//               <option value="testing">Testing</option>
//               <option value="bug_reported">Bug Reported</option>
//               <option value="completed">Completed</option>
//             </select>

          
//             {/* {(filters.status || filters.project_id || searchText) && (
//               <button
//                 onClick={() => {
//                   setFilters({ status: '', project_id: '', type: '' });
//                   setSearchText('');
//                 }}
//                 className="text-xs font-bold text-slate-500 hover:text-slate-700 underline"
//               >
//                 Clear All
//               </button>
//             )} */}

//           </div>
//         </div>

//         <div className="relative flex items-start justify-between">
//           <div>
//             <h1 className="text-4xl font-bold text-slate-900 mb-2">Tasks</h1>
//             <p className="text-base text-slate-600">
//               Manage and track all project tasks
//             </p>
//           </div>

//           {(user?.role === 'developer' || user?.role === 'admin'|| user?.role === 'scrum_master') && (
//             <Link
//               to="/tasks/new"
//               className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
//             >
//               <Plus className="h-5 w-5" />
//               New Task
//             </Link>
//           )}
//         </div>
//       </div>

//       {/* My Subtasks */}
//       {(user?.role === 'developer' || user?.role === 'tester') && mySubtasks.length > 0 && (
//         <div className="bg-gradient-to-br from-white to-slate-50 shadow-xl ring-2 ring-indigo-200 rounded-3xl overflow-hidden">
//           <div className="px-6 py-4 bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center gap-3">
//             <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
//               <ListChecks className="h-5 w-5 text-white" />
//             </div>
//             <div>
//               <h3 className="font-bold text-white">My Subtasks</h3>
//               <p className="text-xs text-indigo-100">
//                 {mySubtasks.length} subtask{mySubtasks.length !== 1 ? 's' : ''} assigned to you
//               </p>
//             </div>
//           </div>
//           <ul className="divide-y-2 divide-slate-100">
//             {mySubtasks.map((st) => (
//               <li key={st.id} className="px-6 py-4 flex items-center justify-between hover:bg-indigo-50/50 transition-colors">
//                 <div>
//                   <p className="text-sm font-bold text-slate-900">{st.title}</p>
//                   <p className="text-xs text-slate-500 mt-1">
//                     Subtask of Task #{st.parent_task_id}
//                   </p>
//                 </div>
//                 <div className="flex items-center gap-2">
//                   <button
//                     onClick={() => navigate(`/tasks/${st.parent_task_id}`)}
//                     className="text-xs px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg font-semibold hover:bg-indigo-100 transition-colors"
//                   >
//                     Go to Task
//                   </button>
//                   {st.completed ? (
//                     <span className="text-xs px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg font-bold border border-emerald-200">
//                       ✓ Done
//                     </span>
//                   ) : (
//                     <span className="text-xs px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg font-bold border border-amber-200">
//                       Pending
//                     </span>
//                   )}
//                 </div>
//               </li>
//             ))}
//           </ul>
//         </div>
//       )}

//       {/* Grouped Task List */}
//       <div className="space-y-6">
//         {Object.values(groupedTasks).map(({ project, tasks: projectTasks }) => (
//           <div key={project.id} className="bg-gradient-to-br from-white to-slate-50 shadow-xl border-2 border-slate-200 rounded-3xl overflow-hidden">
//             {/* Project Header */}
//             <div
//               onClick={() => toggleProject(project.id)}
//               className="px-6 py-5 bg-gradient-to-r from-slate-900 to-slate-800 cursor-pointer hover:from-slate-800 hover:to-slate-700 transition-all"
//             >
//               <div className="flex items-center justify-between">
//                 <div className="flex items-center gap-4">
//                   <div className="p-2 bg-[#FF3C1F] rounded-lg">
//                     {expandedProjects[project.id] ? (
//                       <ChevronDown className="h-5 w-5 text-white" />
//                     ) : (
//                       <ChevronRight className="h-5 w-5 text-white" />
//                     )}
//                   </div>
//                   <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
//                     <FolderOpen className="h-5 w-5 text-white" />
//                   </div>
//                   <div>
//                     <h3 className="text-lg font-bold text-white">{project.title}</h3>
//                   </div>
//                   <span className="inline-flex items-center px-4 py-1.5 bg-white/20 backdrop-blur-sm rounded-lg text-white text-sm font-bold">
//                     {projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'}
//                   </span>
//                 </div>
//               </div>
//             </div>

//             {/* Task List */}
//             {expandedProjects[project.id] && (
//               <ul className="divide-y-2 divide-slate-100">
//                 {projectTasks.map((task) => (
//                   <li
//                     key={task.id}
//                     className="px-6 py-5 flex justify-between gap-4 hover:bg-gradient-to-r hover:from-red-50/50 hover:to-transparent transition-all"
//                   >
//                     <div className="flex items-start gap-4 flex-1">
//                       <div className="mt-1 p-2 bg-slate-100 rounded-lg">
//                         {getStatusIcon(task.status)}
//                       </div>
//                       <div className="flex-1">
//                         <Link
//                           to={`/tasks/${task.id}`}
//                           state={{ from: '/tasks', fromLabel: 'Tasks' }}
//                           className="text-base font-bold text-slate-900 hover:text-[#FF3C1F] transition-colors block mb-2"
//                         >
//                           {task.title}
//                         </Link>
//                         <p className="text-sm text-slate-600 mb-3 leading-relaxed line-clamp-2">
//                           {task.description ? task.description.slice(0, 120) : 'No description provided'}...
//                         </p>

//                         {/* Time Tracking Info */}
//                         {(() => {
//                           const isCompleted = task.status === 'completed';
//                           const startDate = task.created_at ? new Date(task.created_at) : null;
//                           const endDate = isCompleted && task.completed_at ? new Date(task.completed_at) : new Date();
//                           const estimatedHours = task.estimated_hours || 0;
                          
//                           let actualHours = null;
//                           let plannedEndDate = null;
                          
//                           if (startDate && estimatedHours > 0) {
//                             plannedEndDate = new Date(startDate.getTime() + estimatedHours * 60 * 60 * 1000);
//                           }
                          
//                           if (startDate) {
//                             const diffMs = endDate - startDate;
//                             actualHours = Math.round(diffMs / (1000 * 60 * 60));
//                           }
                          
//                           const formatDate = (date) => {
//                             if (!date) return 'N/A';
//                             return new Date(date).toLocaleString('en-US', {
//                               month: 'short',
//                               day: 'numeric',
//                               year: 'numeric',
//                               hour: '2-digit',
//                               minute: '2-digit'
//                             });
//                           };
                          
//                           const formatTimeDiff = (hours) => {
//                             const days = Math.floor(hours / 24);
//                             const remainingHours = hours % 24;
//                             return days > 0 ? `${days}d ${remainingHours}h` : `${remainingHours}h`;
//                           };

//                           return (
//                             <div className="text-xs mb-3 flex flex-wrap items-center gap-2">
//                               <span className="text-blue-600 font-semibold">Started:</span>
//                               <span className="text-slate-700">{formatDate(task.created_at)}</span>
//                               <span className="text-slate-300">•</span>
//                               <span className="text-orange-600 font-semibold">Planned:</span>
//                               <span className="text-slate-700">
//                                 {plannedEndDate ? formatDate(plannedEndDate) : 'N/A'} ({estimatedHours}h)
//                               </span>
                              
//                               {isCompleted && task.completed_at ? (
//                                 <>
//                                   <span className="text-slate-300">•</span>
//                                   <span className="text-green-600 font-semibold">Completed:</span>
//                                   <span className="text-slate-700">{formatDate(task.completed_at)} ({actualHours}h)</span>
//                                   <span className="text-slate-300">•</span>
//                                   {(() => {
//                                     const extraTime = actualHours - estimatedHours;
//                                     if (extraTime > 0) {
//                                       return <span className="font-bold text-red-600">+{formatTimeDiff(extraTime)} over</span>;
//                                     } else if (extraTime < 0) {
//                                       return <span className="font-bold text-green-600">{formatTimeDiff(Math.abs(extraTime))} under</span>;
//                                     } else {
//                                       return <span className="font-bold text-blue-600">On time</span>;
//                                     }
//                                   })()}
//                                 </>
//                               ) : (
//                                 <>
//                                   <span className="text-slate-300">•</span>
//                                   <span className="font-bold text-orange-600">
//                                     In Progress: {formatTimeDiff(actualHours)} 
//                                     {actualHours > estimatedHours && estimatedHours > 0 && (
//                                       <span className="text-red-600"> (+{formatTimeDiff(actualHours - estimatedHours)} over estimate)</span>
//                                     )}
//                                   </span>
//                                 </>
//                               )}
//                             </div>
//                           );
//                         })()}

//                         <div className="flex flex-wrap gap-2">
//                           {(user?.role === 'admin' || user?.role === 'developer'|| user?.role === 'scrum_master') && (
//                             <>
//                               <button
//                                 onClick={() => openEditModal(task)}
//                                 className="text-xs px-4 py-2 bg-slate-100 text-slate-800 rounded-lg font-bold hover:bg-slate-200 transition-colors inline-flex items-center gap-2"
//                               >
//                                 <Edit2 className="h-3 w-3" /> Edit
//                               </button>

//                               <button
//                                 onClick={() => handleDeleteTask(task)}
//                                 className="text-xs px-4 py-2 bg-rose-50 text-rose-700 rounded-lg font-bold hover:bg-rose-100 transition-colors border border-rose-200 inline-flex items-center gap-2"
//                               >
//                                 <Trash2 className="h-3 w-3" /> Delete
//                               </button>
//                             </>
//                           )}
//                         </div>
//                       </div>
//                     </div>
//                     <div className="flex items-center gap-3">
//                       <span className="rounded-xl bg-slate-100 text-slate-700 text-xs px-4 py-2 font-bold border border-slate-200">
//                         {formatStatus(task.status)}
//                       </span>
//                       <ChevronRight className="h-5 w-5 text-slate-300" />
//                     </div>
//                   </li>
//                 ))}
//               </ul>
//             )}
//           </div>
//         ))}
        
//         {/* Unassigned Tasks - Same structure */}
//         {unassignedTasks.length > 0 && (
//           <div className="bg-gradient-to-br from-white to-slate-50 shadow-xl border-2 border-slate-200 rounded-3xl overflow-hidden">
//             <div
//               onClick={() => toggleProject('unassigned')}
//               className="px-6 py-5 bg-gradient-to-r from-slate-600 to-slate-700 cursor-pointer hover:from-slate-500 hover:to-slate-600 transition-all"
//             >
//               <div className="flex items-center justify-between">
//                 <div className="flex items-center gap-4">
//                   <div className="p-2 bg-[#FF3C1F] rounded-lg">
//                     {expandedProjects['unassigned'] ? (
//                       <ChevronDown className="h-5 w-5 text-white" />
//                     ) : (
//                       <ChevronRight className="h-5 w-5 text-white" />
//                     )}
//                   </div>
//                   <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
//                     <FolderOpen className="h-5 w-5 text-white" />
//                   </div>
//                   <h3 className="text-lg font-bold text-white">Unassigned Tasks</h3>
//                   <span className="inline-flex items-center px-4 py-1.5 bg-white/20 backdrop-blur-sm rounded-lg text-white text-sm font-bold">
//                     {unassignedTasks.length} {unassignedTasks.length === 1 ? 'task' : 'tasks'}
//                   </span>
//                 </div>
//               </div>
//             </div>

//             {expandedProjects['unassigned'] && (
//               <ul className="divide-y-2 divide-slate-100">
//                 {unassignedTasks.map((task) => (
//                   <li
//                     key={task.id}
//                     className="px-6 py-5 flex justify-between gap-4 hover:bg-gradient-to-r hover:from-red-50/50 hover:to-transparent transition-all"
//                   >
//                     <div className="flex items-start gap-4 flex-1">
//                       <div className="mt-1 p-2 bg-slate-100 rounded-lg">
//                         {getStatusIcon(task.status)}
//                       </div>
//                       <div className="flex-1">
//                         <Link
//                           to={`/tasks/${task.id}`}
//                           state={{ from: '/tasks', fromLabel: 'Tasks' }}
//                           className="text-base font-bold text-slate-900 hover:text-[#FF3C1F] transition-colors block mb-2"
//                         >
//                           {task.title}
//                         </Link>
//                         <p className="text-sm text-slate-600 mb-3 leading-relaxed line-clamp-2">
//                           {task.description ? task.description.slice(0, 120) : 'No description provided'}...
//                         </p>

//                         {/* Same time tracking logic */}
//                         {(() => {
//                           const isCompleted = task.status === 'completed';
//                           const startDate = task.created_at ? new Date(task.created_at) : null;
//                           const endDate = isCompleted && task.completed_at ? new Date(task.completed_at) : new Date();
//                           const estimatedHours = task.estimated_hours || 0;
                          
//                           let actualHours = null;
//                           let plannedEndDate = null;
                          
//                           if (startDate && estimatedHours > 0) {
//                             plannedEndDate = new Date(startDate.getTime() + estimatedHours * 60 * 60 * 1000);
//                           }
                          
//                           if (startDate) {
//                             const diffMs = endDate - startDate;
//                             actualHours = Math.round(diffMs / (1000 * 60 * 60));
//                           }
                          
//                           const formatDate = (date) => {
//                             if (!date) return 'N/A';
//                             return new Date(date).toLocaleString('en-US', {
//                               month: 'short',
//                               day: 'numeric',
//                               year: 'numeric',
//                               hour: '2-digit',
//                               minute: '2-digit'
//                             });
//                           };
                          
//                           const formatTimeDiff = (hours) => {
//                             const days = Math.floor(hours / 24);
//                             const remainingHours = hours % 24;
//                             return days > 0 ? `${days}d ${remainingHours}h` : `${remainingHours}h`;
//                           };

//                           return (
//                             <div className="text-xs mb-3 flex flex-wrap items-center gap-2">
//                               <span className="text-blue-600 font-semibold">Started:</span>
//                               <span className="text-slate-700">{formatDate(task.created_at)}</span>
//                               <span className="text-slate-300">•</span>
//                               <span className="text-orange-600 font-semibold">Planned:</span>
//                               <span className="text-slate-700">
//                                 {plannedEndDate ? formatDate(plannedEndDate) : 'N/A'} ({estimatedHours}h)
//                               </span>
                              
//                               {isCompleted && task.completed_at ? (
//                                 <>
//                                   <span className="text-slate-300">•</span>
//                                   <span className="text-green-600 font-semibold">Completed:</span>
//                                   <span className="text-slate-700">{formatDate(task.completed_at)} ({actualHours}h)</span>
//                                   <span className="text-slate-300">•</span>
//                                   {(() => {
//                                     const extraTime = actualHours - estimatedHours;
//                                     if (extraTime > 0) {
//                                       return <span className="font-bold text-red-600">+{formatTimeDiff(extraTime)} over</span>;
//                                     } else if (extraTime < 0) {
//                                       return <span className="font-bold text-green-600">{formatTimeDiff(Math.abs(extraTime))} under</span>;
//                                     } else {
//                                       return <span className="font-bold text-blue-600">On time</span>;
//                                     }
//                                   })()}
//                                 </>
//                               ) : (
//                                 <>
//                                   <span className="text-slate-300">•</span>
//                                   <span className="font-bold text-orange-600">
//                                     In Progress: {formatTimeDiff(actualHours)} 
//                                     {actualHours > estimatedHours && estimatedHours > 0 && (
//                                       <span className="text-red-600"> (+{formatTimeDiff(actualHours - estimatedHours)} over estimate)</span>
//                                     )}
//                                   </span>
//                                 </>
//                               )}
//                             </div>
//                           );
//                         })()}

//                         <div className="flex flex-wrap gap-2">
//                           {(user?.role === 'admin' || user?.role === 'scrum_master') && (
//                             <>
//                               <button
//                                 onClick={() => openEditModal(task)}
//                                 className="text-xs px-4 py-2 bg-slate-100 text-slate-800 rounded-lg font-bold hover:bg-slate-200 transition-colors inline-flex items-center gap-2"
//                               >
//                                 <Edit2 className="h-3 w-3" /> Edit
//                               </button>

//                               <button
//                                 onClick={() => handleDeleteTask(task)}
//                                 className="text-xs px-4 py-2 bg-rose-50 text-rose-700 rounded-lg font-bold hover:bg-rose-100 transition-colors border border-rose-200 inline-flex items-center gap-2"
//                               >
//                                 <Trash2 className="h-3 w-3" /> Delete
//                               </button>
//                             </>
//                           )}
//                         </div>
//                       </div>
//                     </div>
//                     <div className="flex items-center gap-3">
//                       <span className="rounded-xl bg-slate-100 text-slate-700 text-xs px-4 py-2 font-bold border border-slate-200">
//                         {formatStatus(task.status)}
//                       </span>
//                       <ChevronRight className="h-5 w-5 text-slate-300" />
//                     </div>
//                   </li>
//                 ))}
//               </ul>
//             )}
//           </div>
//         )}
        
//         {/* No Tasks Message */}
//         {Object.keys(groupedTasks).length === 0 && unassignedTasks.length === 0 && (
//           <div className="text-center py-20 bg-gradient-to-br from-white to-slate-50 rounded-3xl border-2 border-dashed border-slate-200 shadow-lg">
//             <div className="inline-flex p-5 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl mb-6">
//               <ListChecks className="h-16 w-16 text-slate-400" />
//             </div>
//             <p className="text-xl font-semibold text-slate-700 mb-2">No tasks found</p>
//             <p className="text-slate-500">Try adjusting your filters or create a new task</p>
//           </div>
//         )}
//       </div>

//       {/* Load More Button */}
//       {hasMore && (Object.keys(groupedTasks).length > 0 || unassignedTasks.length > 0) && (
//         <div className="flex justify-center mt-6">
//           <button
//             onClick={loadMore}
//             disabled={loadingMore}
//             className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
//           >
//             {loadingMore ? (
//               <>
//                 <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
//                 Loading...
//               </>
//             ) : (
//               <>See more tasks</>
//             )}
//           </button>
//         </div>
//       )}

//       {/* Hidden file input */}
//       <input
//         ref={sheetInputRef}
//         type="file"
//         accept=".xlsx,.xls,.csv"
//         className="hidden"
//         onChange={onSheetSelected}
//       />
//     </div>
//   );
// };

// export default TasksList;





import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { tasksAPI, projectsAPI, subtasksAPI, bugsAPI } from '../../services/api';
import {
  Plus, Filter, Search, ChevronRight, Clock,
  CheckCircle, AlertCircle, Bug, Edit2, FolderOpen,
  ListChecks, Zap, X, User as UserIcon, Upload as UploadIcon, Trash2
} from 'lucide-react';
import toast from "react-hot-toast";
import TaskForm from './TaskForm';
import { validateSearch } from '../../services/searchValidation';

const TasksList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [pageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const sheetInputRef = useRef(null);
  const [sheetCtx, setSheetCtx] = useState({ taskId: null, projectId: null });

  const [mySubtasks, setMySubtasks] = useState([]);
  const [searchText, setSearchText] = useState('');

  const [filters, setFilters] = useState({
    status: '',
    project_id: '',
    type: '',
  });

  useEffect(() => {
    if (user) {
      fetchMySubtasks();
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    try {
      setLoading(true);

      const taskParams = {
        ...filters,
        skip: 0,
        limit: pageSize,
      };

      const [tasksRes, projectsRes] = await Promise.all([
        tasksAPI.getAll(taskParams),
        projectsAPI.getAll(),
      ]);

      const resData = tasksRes.data;
      let pageTasks = [];
      let total = 0;

      if (Array.isArray(resData)) {
        pageTasks = resData;
        total = resData.length;
      } else if (resData && typeof resData === 'object') {
        pageTasks = resData.tasks || [];
        total = resData.count ?? pageTasks.length;
      }

      setTasks(pageTasks);
      setTotalCount(total);
      setHasMore(pageTasks.length < total);

      setProjects(projectsRes.data || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    try {
      setLoadingMore(true);

      const params = {
        ...filters,
        skip: Array.isArray(tasks) ? tasks.length : 0,
        limit: pageSize,
      };

      const res = await tasksAPI.getAll(params);
      const resData = res.data;

      let newTasks = [];
      let total = totalCount;

      if (Array.isArray(resData)) {
        newTasks = resData;
        total = resData.length;
      } else if (resData && typeof resData === 'object') {
        newTasks = resData.tasks || [];
        total = resData.count ?? totalCount;
      }

      setTotalCount(total);

      setTasks(prev => {
        const prevSafe = Array.isArray(prev) ? prev : [];
        const combined = [...prevSafe, ...newTasks];
        setHasMore(combined.length < total);
        return combined;
      });
    } catch (err) {
      console.error('Error loading more tasks:', err);
      toast.error('Failed to load more tasks');
    } finally {
      setLoadingMore(false);
    }
  };

  const fetchMySubtasks = async () => {
    try {
      const res = await subtasksAPI.getMy();
      setMySubtasks(res.data || []);
    } catch (err) {
      console.error('Error fetching my subtasks:', err);
      setMySubtasks([]);
    }
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setShowTaskForm(true);
  };

  const handleTaskFormSuccess = () => {
    setShowTaskForm(false);
    setEditingTask(null);
    fetchData();
  };

  const handleTaskFormCancel = () => {
    setShowTaskForm(false);
    setEditingTask(null);
  };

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

      fetchData();
    } catch (err) {
      console.error('Upload bug sheet failed:', err);
      toast.error('Failed to upload bug sheet');
    } finally {
      e.target.value = '';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'todo':
        return <Clock className="h-5 w-5 text-slate-400" />;
      case 'in_progress':
        return <Clock className="h-5 w-5 text-blue-500" />;
      case 'testing_failed':
        return <AlertCircle className="h-5 w-5 text-rose-600" />;
      case 'deployment':
        return <Zap className="h-5 w-5 text-violet-500" />;
      case 'ready_for_testing':
        return <AlertCircle className="h-5 w-5 text-amber-500" />;
      case 'testing':
        return <AlertCircle className="h-5 w-5 text-orange-500" />;
      case 'bug_reported':
        return <Bug className="h-5 w-5 text-rose-500" />;
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-emerald-500" />;
      default:
        return <Clock className="h-5 w-5 text-slate-400" />;
    }
  };

  const formatStatus = (status) =>
    status
      .split('_')
      .map((s) => s[0].toUpperCase() + s.slice(1))
      .join(' ');

  const handleSearchChange = (e) => {
    const { value } = e.target;
    const result = validateSearch(value);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    setSearchText(result.value);
  };

  const handleFilterChange = (e) =>
    setFilters({ ...filters, [e.target.name]: e.target.value });

  const safeTasks = Array.isArray(tasks) ? tasks : [];

  const filteredTasks = safeTasks.filter((task) => {
    if (!searchText) return true;
    const q = searchText.toLowerCase();
    return (
      task.title?.toLowerCase().includes(q) ||
      task.description?.toLowerCase().includes(q)
    );
  });

  // Get project name helper
  const getProjectName = (projectId) => {
    if (!projectId) return null;
    return projects.find(p => p.id === projectId)?.title || 'Unknown Project';
  };

  const handleDeleteTask = async (task) => {
    const canDelete =
      user?.role === 'admin' || user?.role === 'scrum_master' || (user?.role === 'developer' && task.created_by === user.id);

    if (!canDelete) {
      toast.error("You don't have permission to delete this task.");
      return;
    }

    if (!window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) return;

    try {
      await tasksAPI.delete(task.id);
      toast.success('Task deleted');
      fetchData();
    } catch (err) {
      console.error('Delete task failed:', err);
      toast.error(err?.response?.data?.detail || 'Failed to delete task');
    }
  };

  if (loading)
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading tasks...</p>
      </div>
    );

  if (showTaskForm) {
    return (
      <TaskForm
        task={editingTask}
        onSuccess={handleTaskFormSuccess}
        onCancel={handleTaskFormCancel}
      />
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Enhanced Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-6">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>

        <div className="relative flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
              <ListChecks className="h-4 w-4 text-white" />
              <span className="text-xs font-bold text-white uppercase tracking-wide">
                All Tasks
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 shadow-sm">
              <Zap className="h-3 w-3 text-amber-500" />
              <span className="text-xs font-medium text-slate-700">{filteredTasks.length} Total</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Filters Inline */}
            <Filter className="w-5 h-5 text-slate-500" />

            <div className="relative">
              <input
                type="text"
                value={searchText}
                onChange={handleSearchChange}
                placeholder="Search tasks..."
                className="pl-9 pr-4 py-2 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all min-w-[200px]"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>

            <select
              name="project_id"
              value={filters.project_id}
              onChange={handleFilterChange}
              className="py-2 px-4 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="py-2 px-4 border-2 border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] transition-all"
            >
              <option value="">All Status</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="testing_failed">Testing Failed</option>
              <option value="deployment">Deployment</option>
              <option value="ready_for_testing">Ready for Testing</option>
              <option value="testing">Testing</option>
              <option value="bug_reported">Bug Reported</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="relative flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Tasks</h1>
            <p className="text-base text-slate-600">
              Manage and track all project tasks
            </p>
          </div>

          {(user?.role === 'developer' || user?.role === 'admin' || user?.role === 'scrum_master') && (
            <Link
              to="/tasks/new"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
            >
              <Plus className="h-5 w-5" />
              New Task
            </Link>
          )}
        </div>
      </div>

      {/* My Subtasks */}
      {(user?.role === 'developer' || user?.role === 'tester') && mySubtasks.length > 0 && (
        <div className="bg-gradient-to-br from-white to-slate-50 shadow-xl ring-2 ring-indigo-200 rounded-3xl overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <ListChecks className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white">My Subtasks</h3>
              <p className="text-xs text-indigo-100">
                {mySubtasks.length} subtask{mySubtasks.length !== 1 ? 's' : ''} assigned to you
              </p>
            </div>
          </div>
          <ul className="divide-y-2 divide-slate-100">
            {mySubtasks.map((st) => (
              <li key={st.id} className="px-6 py-4 flex items-center justify-between hover:bg-indigo-50/50 transition-colors">
                <div>
                  <p className="text-sm font-bold text-slate-900">{st.title}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Subtask of Task #{st.parent_task_id}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/tasks/${st.parent_task_id}`)}
                    className="text-xs px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg font-semibold hover:bg-indigo-100 transition-colors"
                  >
                    Go to Task
                  </button>
                  {st.completed ? (
                    <span className="text-xs px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg font-bold border border-emerald-200">
                      ✓ Done
                    </span>
                  ) : (
                    <span className="text-xs px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg font-bold border border-amber-200">
                      Pending
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* FLAT TASK LIST */}
      {filteredTasks.length === 0 ? (
        <div className="text-center py-20 bg-gradient-to-br from-white to-slate-50 rounded-3xl border-2 border-dashed border-slate-200 shadow-lg">
          <div className="inline-flex p-5 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl mb-6">
            <ListChecks className="h-16 w-16 text-slate-400" />
          </div>
          <p className="text-xl font-semibold text-slate-700 mb-2">No tasks found</p>
          <p className="text-slate-500">Try adjusting your filters or create a new task</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="p-5 bg-white border rounded-xl shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="mt-1 p-2 bg-slate-100 rounded-lg flex-shrink-0">
                      {getStatusIcon(task.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <Link
                          to={`/tasks/${task.id}`}
                          state={{ from: '/tasks', fromLabel: 'Tasks' }}
                          className="text-base font-bold text-slate-900 hover:text-[#FF3C1F] transition-colors"
                        >
                          {task.title}
                        </Link>
                        {task.project_id && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-medium rounded border border-indigo-200">
                            <FolderOpen className="w-3 h-3" />
                            {getProjectName(task.project_id)}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-slate-600 mb-3 leading-relaxed line-clamp-2">
                        {task.description ? task.description.slice(0, 120) : 'No description provided'}...
                      </p>

                      {/* Time Tracking Info */}
                      {(() => {
                        const isCompleted = task.status === 'completed';
                        const startDate = task.created_at ? new Date(task.created_at) : null;
                        const endDate = isCompleted && task.completed_at ? new Date(task.completed_at) : new Date();
                        const estimatedHours = task.estimated_hours || 0;
                        
                        let actualHours = null;
                        let plannedEndDate = null;
                        
                        if (startDate && estimatedHours > 0) {
                          plannedEndDate = new Date(startDate.getTime() + estimatedHours * 60 * 60 * 1000);
                        }
                        
                        if (startDate) {
                          const diffMs = endDate - startDate;
                          actualHours = Math.round(diffMs / (1000 * 60 * 60));
                        }
                        
                        const formatDate = (date) => {
                          if (!date) return 'N/A';
                          return new Date(date).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          });
                        };
                        
                        const formatTimeDiff = (hours) => {
                          const days = Math.floor(hours / 24);
                          const remainingHours = hours % 24;
                          return days > 0 ? `${days}d ${remainingHours}h` : `${remainingHours}h`;
                        };

                        return (
                          <div className="text-xs mb-3 flex flex-wrap items-center gap-2">
                            <span className="text-blue-600 font-semibold">Started:</span>
                            <span className="text-slate-700">{formatDate(task.created_at)}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-orange-600 font-semibold">Planned:</span>
                            <span className="text-slate-700">
                              {plannedEndDate ? formatDate(plannedEndDate) : 'N/A'} ({estimatedHours}h)
                            </span>
                            
                            {isCompleted && task.completed_at ? (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className="text-green-600 font-semibold">Completed:</span>
                                <span className="text-slate-700">{formatDate(task.completed_at)} ({actualHours}h)</span>
                                <span className="text-slate-300">•</span>
                                {(() => {
                                  const extraTime = actualHours - estimatedHours;
                                  if (extraTime > 0) {
                                    return <span className="font-bold text-red-600">+{formatTimeDiff(extraTime)} over</span>;
                                  } else if (extraTime < 0) {
                                    return <span className="font-bold text-green-600">{formatTimeDiff(Math.abs(extraTime))} under</span>;
                                  } else {
                                    return <span className="font-bold text-blue-600">On time</span>;
                                  }
                                })()}
                              </>
                            ) : (
                              <>
                                <span className="text-slate-300">•</span>
                                {/* <span className="font-bold text-orange-600">
                                  In Progress: {formatTimeDiff(actualHours)} 
                                  {actualHours > estimatedHours && estimatedHours > 0 && (
                                    <span className="text-red-600"> (+{formatTimeDiff(actualHours - estimatedHours)} over estimate)</span>
                                  )}
                                </span> */}
                              </>
                            )}
                          </div>
                        );
                      })()}

                      <div className="flex flex-wrap gap-2">
                        {(user?.role === 'admin' || user?.role === 'developer' || user?.role === 'scrum_master') && (
                          <>
                            <button
                              onClick={() => openEditModal(task)}
                              className="text-xs px-4 py-2 bg-slate-100 text-slate-800 rounded-lg font-bold hover:bg-slate-200 transition-colors inline-flex items-center gap-2"
                            >
                              <Edit2 className="h-3 w-3" /> Edit
                            </button>

                            <button
                              onClick={() => handleDeleteTask(task)}
                              className="text-xs px-4 py-2 bg-rose-50 text-rose-700 rounded-lg font-bold hover:bg-rose-100 transition-colors border border-rose-200 inline-flex items-center gap-2"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="rounded-xl bg-slate-100 text-slate-700 text-xs px-4 py-2 font-bold border border-slate-200">
                      {formatStatus(task.status)}
                    </span>
                    <ChevronRight className="h-5 w-5 text-slate-300" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Load More Button */}
          {hasMore && filteredTasks.length > 0 && (
            <div className="flex justify-center mt-6">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                {loadingMore ? (
                  <>
                    <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>See more tasks</>
                )}
              </button>
            </div>
          )}
        </>
      )}

      {/* Hidden file input */}
      <input
        ref={sheetInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={onSheetSelected}
      />
    </div>
  );
};

export default TasksList;
