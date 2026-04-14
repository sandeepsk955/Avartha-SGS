// // import React, { useState, useEffect } from 'react';
// // import { tasksAPI, projectsAPI, authAPI, backlogsAPI } from '../../services/api';
// // import { 
// //   X, CheckCircle, AlertCircle, Briefcase, User, 
// //   FileText, Target, Clock, Flag, Bug
// // } from 'lucide-react';
// // import toast from "react-hot-toast";

// // const TaskForm = ({ task, onSuccess, onCancel }) => {
// //   const [formData, setFormData] = useState({
// //     title: '',
// //     description: '',
// //     project_id: '',
// //     type: 'development',
// //     priority: 'medium',
// //     story_points: 0,
// //     estimated_hours: 0,
// //     assigned_to: '',
// //     user_story_id: '',
// //     status: 'todo'
// //   });

// //   const [projects, setProjects] = useState([]);
// //   const [users, setUsers] = useState([]);
// //   const [userStories, setUserStories] = useState([]);
// //   const [loading, setLoading] = useState(false);
// //   const [error, setError] = useState('');
// //   const [isBugTask, setIsBugTask] = useState(false);

// //   useEffect(() => {
// //     fetchData();
// //   }, []);

// //   useEffect(() => {
// //     if (task) {
// //       setFormData({
// //         title: task.title || '',
// //         description: task.description || '',
// //         project_id: task.project_id || '',
// //         type: task.type || 'development',
// //         priority: task.priority || 'medium',
// //         story_points: task.story_points || 0,
// //         estimated_hours: task.estimated_hours || 0,
// //         assigned_to: task.assigned_to || '',
// //         user_story_id: task.user_story_id || '',
// //         status: task.status || 'todo'
// //       });
// //       setIsBugTask(task.type === 'bug_fix');
// //     }
// //   }, [task]);

// //   useEffect(() => {
// //     if (formData.type === 'bug_fix') {
// //       setIsBugTask(true);
// //       setFormData(prev => ({ ...prev, user_story_id: '' }));
// //     } else {
// //       setIsBugTask(false);
// //     }
// //   }, [formData.type]);

// //   useEffect(() => {
// //     if (formData.project_id && !isBugTask) {
// //       fetchUserStories(formData.project_id);
// //     }
// //   }, [formData.project_id, isBugTask]);

// //   const fetchData = async () => {
// //     try {
// //       const [projectsRes, usersRes] = await Promise.all([
// //         projectsAPI.getAll(),
// //         authAPI.getUsers()
// //       ]);
// //       setProjects(projectsRes.data || []);
// //       setUsers(usersRes.data || []);
// //     } catch (error) {
// //       console.error('Error fetching data:', error);
// //       toast.error('Failed to load form data');
// //     }
// //   };

// //   const fetchUserStories = async (projectId) => {
// //     try {
// //       const res = await backlogsAPI.getAll({ 
// //         project_id: projectId,
// //         approval_status: 'approved' 
// //       });
// //       setUserStories(res.data?.backlogs || []);
// //     } catch (error) {
// //       console.error('Error fetching user stories:', error);
// //       setUserStories([]);
// //     }
// //   };

// //   const handleChange = (e) => {
// //     const { name, value } = e.target;
// //     setFormData(prev => ({
// //       ...prev,
// //       [name]: value
// //     }));
// //   };

// //   const handleSubmit = async (e) => {
// //     e.preventDefault();
// //     setError('');

// //     if (!formData.title.trim()) {
// //       setError('Task title is required');
// //       return;
// //     }
// //     if (!formData.project_id) {
// //       setError('Project is required');
// //       return;
// //     }
// //     if (formData.type !== 'bug_fix' && !formData.user_story_id) {
// //       setError('User Story is required for non-bug tasks');
// //       return;
// //     }

// //     setLoading(true);
// //     try {
// //       const taskData = {
// //         ...formData,
// //         project_id: parseInt(formData.project_id),
// //         assigned_to: formData.assigned_to ? parseInt(formData.assigned_to) : null,
// //         user_story_id: formData.user_story_id ? parseInt(formData.user_story_id) : null,
// //         story_points: parseInt(formData.story_points) || 0,
// //         estimated_hours: parseInt(formData.estimated_hours) || 0
// //       };

// //       if (task) {
// //         await tasksAPI.update(task.id, taskData);
// //         toast.success('✅ Task updated successfully!');
// //       } else {
// //         await tasksAPI.create(taskData);
// //         toast.success('✅ Task created successfully!');
// //       }
      
// //       onSuccess();
// //     } catch (error) {
// //       console.error('Error saving task:', error);
// //       setError(error.response?.data?.detail || 'Failed to save task');
// //       toast.error(error.response?.data?.detail || 'Failed to save task');
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const taskTypes = [
// //     { value: 'development', label: 'Development', icon: '💻' },
// //     { value: 'testing', label: 'Testing', icon: '🧪' },
// //     { value: 'bug_fix', label: 'Bug Fix', icon: '🐛' }
// //   ];

// //   const priorityOptions = [
// //     { value: 'low', label: 'Low' },
// //     { value: 'medium', label: 'Medium' },
// //     { value: 'high', label: 'High' },
// //     { value: 'critical', label: 'Critical' }
// //   ];

// //   return (
// //     <div className="max-w-4xl mx-auto bg-white border-2 border-slate-200 rounded-3xl shadow-xl p-10 mt-6">
// //       <form onSubmit={handleSubmit} className="space-y-6">
// //         {/* Header */}
// //         <div className="flex justify-between items-center mb-6 border-b-2 border-slate-100 pb-4">
// //           <div>
// //             <h2 className="text-3xl font-black text-slate-900">
// //               {task ? 'Edit Task' : 'Create New Task'}
// //             </h2>
// //             <p className="text-sm text-slate-600 mt-1">
// //               {isBugTask
// //                 ? 'Create a bug task (no user story required)'
// //                 : 'Create a task under an approved user story'}
// //             </p>
// //           </div>
// //           <button
// //             type="button"
// //             onClick={onCancel}
// //             className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
// //           >
// //             <X className="h-6 w-6 text-slate-400" />
// //           </button>
// //         </div>

// //         {error && (
// //           <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl flex items-start gap-3">
// //             <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
// //             <p className="text-sm font-medium">{error}</p>
// //           </div>
// //         )}

// //         {/* Task Title */}
// //         <div>
// //           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
// //             <FileText className="h-4 w-4 text-[#FF3C1F]" />
// //             Task Title<span className="text-red-500">*</span>
// //           </label>
// //           <input
// //             type="text"
// //             name="title"
// //             value={formData.title}
// //             onChange={handleChange}
// //             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
// //             placeholder="e.g., Implement user authentication"
// //           />
// //         </div>

// //         {/* Description */}
// //         <div>
// //           <label className="block text-sm font-bold text-slate-700 mb-2">
// //             Description
// //           </label>
// //           <textarea
// //             name="description"
// //             value={formData.description}
// //             onChange={handleChange}
// //             rows="4"
// //             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium resize-none transition-all"
// //             placeholder="Describe the task in detail..."
// //           />
// //         </div>

// //         {/* Project */}
// //         <div>
// //           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
// //             <Briefcase className="h-4 w-4 text-[#FF3C1F]" />
// //             Project<span className="text-red-500">*</span>
// //           </label>
// //           <select
// //             name="project_id"
// //             value={formData.project_id}
// //             onChange={handleChange}
// //             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
// //           >
// //             <option value="">Select a project</option>
// //             {projects.map(project => (
// //               <option key={project.id} value={project.id}>
// //                 {project.title}
// //               </option>
// //             ))}
// //           </select>
// //         </div>

// //         {/* Task Type */}
// //         <div>
// //           <label className="block text-sm font-bold text-slate-700 mb-3">
// //             Task Type<span className="text-red-500 ml-1">*</span>
// //           </label>
// //           <div className="grid grid-cols-3 gap-4">
// //             {taskTypes.map(type => (
// //               <label
// //                 key={type.value}
// //                 className={`relative flex flex-col items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
// //                   formData.type === type.value
// //                     ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
// //                     : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
// //                 }`}
// //               >
// //                 <div className="text-3xl mb-2">{type.icon}</div>
// //                 <span
// //                   className={`text-sm font-bold ${
// //                     formData.type === type.value
// //                       ? 'text-[#FF3C1F]'
// //                       : 'text-slate-700'
// //                   }`}
// //                 >
// //                   {type.label}
// //                 </span>
// //                 <input
// //                   type="radio"
// //                   name="type"
// //                   value={type.value}
// //                   checked={formData.type === type.value}
// //                   onChange={handleChange}
// //                   className="absolute top-3 right-3 w-4 h-4 text-[#FF3C1F]"
// //                 />
// //               </label>
// //             ))}
// //           </div>
// //         </div>

// //         {/* User Story (hidden for bug tasks) */}
// //         {!isBugTask && (
// //           <div>
// //             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
// //               <Target className="h-4 w-4 text-[#FF3C1F]" />
// //               User Story<span className="text-red-500">*</span>
// //             </label>
// //             <select
// //               name="user_story_id"
// //               value={formData.user_story_id}
// //               onChange={handleChange}
// //               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
// //             >
// //               <option value="">Select an approved user story</option>
// //               {userStories.map(story => (
// //                 <option key={story.id} value={story.id}>
// //                   {story.title} ({story.story_points || 0} pts)
// //                 </option>
// //               ))}
// //             </select>
// //           </div>
// //         )}

// //         {/* Bug Task Info */}
// //         {isBugTask && (
// //           <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
// //             <div className="flex items-start gap-3">
// //               <Bug className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
// //               <div>
// //                 <p className="text-sm font-bold text-amber-900 mb-1">Bug Task Mode</p>
// //                 <p className="text-xs text-amber-700">
// //                   Bug tasks are created directly without linking to a user story. They will appear separately in Sprint Planning.
// //                 </p>
// //               </div>
// //             </div>
// //           </div>
// //         )}

// //         {/* Priority */}
// //         <div>
// //           <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
// //             <Flag className="h-4 w-4 text-[#FF3C1F]" />
// //             Priority
// //           </label>
// //           <div className="grid grid-cols-4 gap-3">
// //             {priorityOptions.map(option => (
// //               <label
// //                 key={option.value}
// //                 className={`relative flex items-center justify-center p-3 border-2 rounded-xl cursor-pointer transition-all ${
// //                   formData.priority === option.value
// //                     ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
// //                     : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
// //                 }`}
// //               >
// //                 <span
// //                   className={`text-sm font-bold ${
// //                     formData.priority === option.value
// //                       ? 'text-[#FF3C1F]'
// //                       : 'text-slate-700'
// //                   }`}
// //                 >
// //                   {option.label}
// //                 </span>
// //                 <input
// //                   type="radio"
// //                   name="priority"
// //                   value={option.value}
// //                   checked={formData.priority === option.value}
// //                   onChange={handleChange}
// //                   className="sr-only"
// //                 />
// //               </label>
// //             ))}
// //           </div>
// //         </div>

// //         {/* Story Points & Hours */}
// //         <div className="grid grid-cols-2 gap-4">
// //           <div>
// //             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
// //               <Target className="h-4 w-4 text-purple-600" />
// //               Story Points
// //             </label>
// //             <input
// //               type="number"
// //               name="story_points"
// //               value={formData.story_points}
// //               onChange={handleChange}
// //               min="0"
// //               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
// //             />
// //           </div>

// //           <div>
// //             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
// //               <Clock className="h-4 w-4 text-amber-600" />
// //               Estimated Hours
// //             </label>
// //             <input
// //               type="number"
// //               name="estimated_hours"
// //               value={formData.estimated_hours}
// //               onChange={handleChange}
// //               min="0"
// //               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
// //             />
// //           </div>
// //         </div>

// //         {/* Assigned To */}
// //         <div>
// //           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
// //             <User className="h-4 w-4 text-indigo-600" />
// //             Assign To
// //           </label>
// //           <select
// //             name="assigned_to"
// //             value={formData.assigned_to}
// //             onChange={handleChange}
// //             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
// //           >
// //             <option value="">Unassigned</option>
// //             {users.map(user => (
// //               <option key={user.id} value={user.id}>
// //                 {user.name} ({user.role})
// //               </option>
// //             ))}
// //           </select>
// //         </div>

// //         {/* Actions */}
// //         <div className="flex justify-end gap-3 pt-6 border-t-2 border-slate-100">
// //           <button
// //             type="button"
// //             onClick={onCancel}
// //             className="px-6 py-3 border-2 border-slate-300 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
// //             disabled={loading}
// //           >
// //             Cancel
// //           </button>
// //           <button
// //             type="submit"
// //             className="px-6 py-3 border-2 border-transparent rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF3C1F] to-red-600 hover:from-[#E63516] hover:to-red-700 shadow-lg hover:shadow-xl disabled:opacity-50 transition-all inline-flex items-center gap-2"
// //             disabled={loading}
// //           >
// //             {loading ? (
// //               <>
// //                 <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
// //                 Saving...
// //               </>
// //             ) : (
// //               <>
// //                 <CheckCircle className="h-5 w-5" />
// //                 {task ? 'Update Task' : 'Create Task'}
// //               </>
// //             )}
// //           </button>
// //         </div>
// //       </form>
// //     </div>
// //   );
// // };

// // export default TaskForm;


// import React, { useState, useEffect } from 'react';
// import { tasksAPI, projectsAPI, authAPI, backlogsAPI } from '../../services/api';
// import { 
//   X, CheckCircle, AlertCircle, Briefcase, User, 
//   FileText, Target, Clock, Flag, Bug, ChevronDown, Loader
// } from 'lucide-react';
// import toast from "react-hot-toast";

// const TaskForm = ({ task, onSuccess, onCancel }) => {
//   const [formData, setFormData] = useState({
//     title: '',
//     description: '',
//     project_id: '',
//     type: 'development',
//     priority: 'medium',
//     story_points: 0,
//     estimated_hours: 0,
//     assigned_to: '',
//     user_story_id: '',
//     status: 'todo'
//   });

//   const [projects, setProjects] = useState([]);
//   const [users, setUsers] = useState([]);
//   const [userStories, setUserStories] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [isBugTask, setIsBugTask] = useState(false);

//   // 🔹 Pagination state for user stories
//   const [storiesPageSize] = useState(10);
//   const [storiesTotalCount, setStoriesTotalCount] = useState(0);
//   const [storiesHasMore, setStoriesHasMore] = useState(false);
//   const [storiesLoadingMore, setStoriesLoadingMore] = useState(false);
//   const [showStoriesDropdown, setShowStoriesDropdown] = useState(false);

//   useEffect(() => {
//     fetchData();
//   }, []);

//   useEffect(() => {
//     if (task) {
//       setFormData({
//         title: task.title || '',
//         description: task.description || '',
//         project_id: task.project_id || '',
//         type: task.type || 'development',
//         priority: task.priority || 'medium',
//         story_points: task.story_points || 0,
//         estimated_hours: task.estimated_hours || 0,
//         assigned_to: task.assigned_to || '',
//         user_story_id: task.user_story_id || '',
//         status: task.status || 'todo'
//       });
//       setIsBugTask(task.type === 'bug_fix');
//     }
//   }, [task]);

//   useEffect(() => {
//     if (formData.type === 'bug_fix') {
//       setIsBugTask(true);
//       setFormData(prev => ({ ...prev, user_story_id: '' }));
//     } else {
//       setIsBugTask(false);
//     }
//   }, [formData.type]);

//   useEffect(() => {
//     if (formData.project_id && !isBugTask) {
//       fetchUserStories(formData.project_id);
//     } else {
//       setUserStories([]);
//       setStoriesTotalCount(0);
//       setStoriesHasMore(false);
//     }
//   }, [formData.project_id, isBugTask]);

//   const fetchData = async () => {
//     try {
//       const [projectsRes, usersRes] = await Promise.all([
//         projectsAPI.getAll(),
//         authAPI.getUsers()
//       ]);
//       setProjects(projectsRes.data || []);
//       setUsers(usersRes.data || []);
//     } catch (error) {
//       console.error('Error fetching data:', error);
//       toast.error('Failed to load form data');
//     }
//   };

//   // 🔹 Fetch initial page of user stories
//   const fetchUserStories = async (projectId) => {
//     try {
//       const res = await backlogsAPI.getAll({ 
//         project_id: projectId,
//         approval_status: 'approved',
//         skip: 0,
//         limit: storiesPageSize
//       });
      
//       const data = res.data || {};
//       const stories = data.backlogs || [];
//       const total = data.count || stories.length;
      
//       setUserStories(stories);
//       setStoriesTotalCount(total);
//       setStoriesHasMore(stories.length < total);
//     } catch (error) {
//       console.error('Error fetching user stories:', error);
//       setUserStories([]);
//       setStoriesTotalCount(0);
//       setStoriesHasMore(false);
//     }
//   };

//   // 🔹 Load more user stories
//   const loadMoreStories = async () => {
//     if (!formData.project_id || storiesLoadingMore) return;
    
//     try {
//       setStoriesLoadingMore(true);
      
//       const res = await backlogsAPI.getAll({ 
//         project_id: formData.project_id,
//         approval_status: 'approved',
//         skip: userStories.length,
//         limit: storiesPageSize
//       });
      
//       const data = res.data || {};
//       const newStories = data.backlogs || [];
//       const total = data.count || storiesTotalCount;
      
//       setStoriesTotalCount(total);
//       setUserStories(prev => {
//         const combined = [...prev, ...newStories];
//         setStoriesHasMore(combined.length < total);
//         return combined;
//       });
//     } catch (error) {
//       console.error('Error loading more user stories:', error);
//       toast.error('Failed to load more user stories');
//     } finally {
//       setStoriesLoadingMore(false);
//     }
//   };

//   const handleChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value
//     }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');

//     if (!formData.title.trim()) {
//       setError('Task title is required');
//       return;
//     }
//     if (!formData.project_id) {
//       setError('Project is required');
//       return;
//     }
//     if (formData.type !== 'bug_fix' && !formData.user_story_id) {
//       setError('User Story is required for non-bug tasks');
//       return;
//     }

//     setLoading(true);
//     try {
//       const taskData = {
//         ...formData,
//         project_id: parseInt(formData.project_id),
//         assigned_to: formData.assigned_to ? parseInt(formData.assigned_to) : null,
//         user_story_id: formData.user_story_id ? parseInt(formData.user_story_id) : null,
//         story_points: parseInt(formData.story_points) || 0,
//         estimated_hours: parseInt(formData.estimated_hours) || 0
//       };

//       if (task) {
//         await tasksAPI.update(task.id, taskData);
//         toast.success('✅ Task updated successfully!');
//       } else {
//         await tasksAPI.create(taskData);
//         toast.success('✅ Task created successfully!');
//       }
      
//       onSuccess();
//     } catch (error) {
//       console.error('Error saving task:', error);
//       setError(error.response?.data?.detail || 'Failed to save task');
//       toast.error(error.response?.data?.detail || 'Failed to save task');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const taskTypes = [
//     { value: 'development', label: 'Development', icon: '💻' },
//     { value: 'testing', label: 'Testing', icon: '🧪' },
//     { value: 'bug_fix', label: 'Bug Fix', icon: '🐛' }
//   ];

//   const priorityOptions = [
//     { value: 'low', label: 'Low' },
//     { value: 'medium', label: 'Medium' },
//     { value: 'high', label: 'High' },
//     { value: 'critical', label: 'Critical' }
//   ];

//   return (
//     <div className="max-w-4xl mx-auto bg-white border-2 border-slate-200 rounded-3xl shadow-xl p-10 mt-6">
//       <form onSubmit={handleSubmit} className="space-y-6">
//         {/* Header */}
//         <div className="flex justify-between items-center mb-6 border-b-2 border-slate-100 pb-4">
//           <div>
//             <h2 className="text-3xl font-black text-slate-900">
//               {task ? 'Edit Task' : 'Create New Task'}
//             </h2>
//             <p className="text-sm text-slate-600 mt-1">
//               {isBugTask
//                 ? 'Create a bug task (no user story required)'
//                 : 'Create a task under an approved user story'}
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={onCancel}
//             className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
//           >
//             <X className="h-6 w-6 text-slate-400" />
//           </button>
//         </div>

//         {error && (
//           <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl flex items-start gap-3">
//             <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
//             <p className="text-sm font-medium">{error}</p>
//           </div>
//         )}

//         {/* Task Title */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//             <FileText className="h-4 w-4 text-[#FF3C1F]" />
//             Task Title<span className="text-red-500">*</span>
//           </label>
//           <input
//             type="text"
//             name="title"
//             value={formData.title}
//             onChange={handleChange}
//             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//             placeholder="e.g., Implement user authentication"
//           />
//         </div>

//         {/* Description */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-2">
//             Description
//           </label>
//           <textarea
//             name="description"
//             value={formData.description}
//             onChange={handleChange}
//             rows="4"
//             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium resize-none transition-all"
//             placeholder="Describe the task in detail..."
//           />
//         </div>

//         {/* Project */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//             <Briefcase className="h-4 w-4 text-[#FF3C1F]" />
//             Project<span className="text-red-500">*</span>
//           </label>
//           <select
//             name="project_id"
//             value={formData.project_id}
//             onChange={handleChange}
//             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//           >
//             <option value="">Select a project</option>
//             {projects.map(project => (
//               <option key={project.id} value={project.id}>
//                 {project.title}
//               </option>
//             ))}
//           </select>
//         </div>

//         {/* Task Type */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-3">
//             Task Type<span className="text-red-500 ml-1">*</span>
//           </label>
//           <div className="grid grid-cols-3 gap-4">
//             {taskTypes.map(type => (
//               <label
//                 key={type.value}
//                 className={`relative flex flex-col items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
//                   formData.type === type.value
//                     ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
//                     : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
//                 }`}
//               >
//                 <div className="text-3xl mb-2">{type.icon}</div>
//                 <span
//                   className={`text-sm font-bold ${
//                     formData.type === type.value
//                       ? 'text-[#FF3C1F]'
//                       : 'text-slate-700'
//                   }`}
//                 >
//                   {type.label}
//                 </span>
//                 <input
//                   type="radio"
//                   name="type"
//                   value={type.value}
//                   checked={formData.type === type.value}
//                   onChange={handleChange}
//                   className="absolute top-3 right-3 w-4 h-4 text-[#FF3C1F]"
//                 />
//               </label>
//             ))}
//           </div>
//         </div>

//         {/* User Story (with Load More) - hidden for bug tasks */}
//         {!isBugTask && (
//           <div>
//             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//               <Target className="h-4 w-4 text-[#FF3C1F]" />
//               User Story<span className="text-red-500">*</span>
//             </label>
            
//             {/* Custom dropdown with Load More */}
//             <div className="relative">
//               <select
//                 name="user_story_id"
//                 value={formData.user_story_id}
//                 onChange={handleChange}
//                 onFocus={() => setShowStoriesDropdown(true)}
//                 className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//               >
//                 <option value="">Select an approved user story</option>
//                 {userStories.map(story => (
//                   <option key={story.id} value={story.id}>
//                     {story.title} ({story.story_points || 0} pts)
//                   </option>
//                 ))}
//               </select>

//               {/* Info text below dropdown */}
//               <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
//                 <span>
//                   Showing {userStories.length} of {storiesTotalCount} approved stories
//                 </span>
//                 {storiesHasMore && (
//                   <button
//                     type="button"
//                     onClick={loadMoreStories}
//                     disabled={storiesLoadingMore}
//                     className="inline-flex items-center gap-1 text-[#FF3C1F] hover:text-[#E63516] font-semibold disabled:opacity-50 transition-colors"
//                   >
//                     {storiesLoadingMore ? (
//                       <>
//                         <Loader className="h-3 w-3 animate-spin" />
//                         Loading...
//                       </>
//                     ) : (
//                       <>
//                         <ChevronDown className="h-3 w-3" />
//                         Load {Math.min(storiesPageSize, storiesTotalCount - userStories.length)} more
//                       </>
//                     )}
//                   </button>
//                 )}
//               </div>
//             </div>

//             {!formData.project_id && (
//               <p className="mt-2 text-xs text-slate-500 italic">
//                 Please select a project first to see user stories
//               </p>
//             )}
//             {formData.project_id && userStories.length === 0 && (
//               <p className="mt-2 text-xs text-amber-600 italic">
//                 No approved user stories found for this project
//               </p>
//             )}
//           </div>
//         )}

//         {/* Bug Task Info */}
//         {isBugTask && (
//           <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
//             <div className="flex items-start gap-3">
//               <Bug className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
//               <div>
//                 <p className="text-sm font-bold text-amber-900 mb-1">Bug Task Mode</p>
//                 <p className="text-xs text-amber-700">
//                   Bug tasks are created directly without linking to a user story. They will appear separately in Sprint Planning.
//                 </p>
//               </div>
//             </div>
//           </div>
//         )}

//         {/* Priority */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
//             <Flag className="h-4 w-4 text-[#FF3C1F]" />
//             Priority
//           </label>
//           <div className="grid grid-cols-4 gap-3">
//             {priorityOptions.map(option => (
//               <label
//                 key={option.value}
//                 className={`relative flex items-center justify-center p-3 border-2 rounded-xl cursor-pointer transition-all ${
//                   formData.priority === option.value
//                     ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
//                     : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
//                 }`}
//               >
//                 <span
//                   className={`text-sm font-bold ${
//                     formData.priority === option.value
//                       ? 'text-[#FF3C1F]'
//                       : 'text-slate-700'
//                   }`}
//                 >
//                   {option.label}
//                 </span>
//                 <input
//                   type="radio"
//                   name="priority"
//                   value={option.value}
//                   checked={formData.priority === option.value}
//                   onChange={handleChange}
//                   className="sr-only"
//                 />
//               </label>
//             ))}
//           </div>
//         </div>

//         {/* Story Points & Hours */}
//         <div className="grid grid-cols-2 gap-4">
//           <div>
//             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//               <Target className="h-4 w-4 text-purple-600" />
//               Story Points
//             </label>
//             <input
//               type="number"
//               name="story_points"
//               value={formData.story_points}
//               onChange={handleChange}
//               min="0"
//               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//             />
//           </div>

//           <div>
//             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//               <Clock className="h-4 w-4 text-amber-600" />
//               Estimated Hours
//             </label>
//             <input
//               type="number"
//               name="estimated_hours"
//               value={formData.estimated_hours}
//               onChange={handleChange}
//               min="0"
//               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//             />
//           </div>
//         </div>

//         {/* Assigned To */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//             <User className="h-4 w-4 text-indigo-600" />
//             Assign To
//           </label>
//           <select
//             name="assigned_to"
//             value={formData.assigned_to}
//             onChange={handleChange}
//             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//           >
//             <option value="">Unassigned</option>
//             {users.map(user => (
//               <option key={user.id} value={user.id}>
//                 {user.name} ({user.role})
//               </option>
//             ))}
//           </select>
//         </div>

//         {/* Actions */}
//         <div className="flex justify-end gap-3 pt-6 border-t-2 border-slate-100">
//           <button
//             type="button"
//             onClick={onCancel}
//             className="px-6 py-3 border-2 border-slate-300 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
//             disabled={loading}
//           >
//             Cancel
//           </button>
//           <button
//             type="submit"
//             className="px-6 py-3 border-2 border-transparent rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF3C1F] to-red-600 hover:from-[#E63516] hover:to-red-700 shadow-lg hover:shadow-xl disabled:opacity-50 transition-all inline-flex items-center gap-2"
//             disabled={loading}
//           >
//             {loading ? (
//               <>
//                 <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
//                 Saving...
//               </>
//             ) : (
//               <>
//                 <CheckCircle className="h-5 w-5" />
//                 {task ? 'Update Task' : 'Create Task'}
//               </>
//             )}
//           </button>
//         </div>
//       </form>
//     </div>
//   );
// };

// export default TaskForm;



import React, { useState, useEffect, useRef } from 'react';
import { tasksAPI, projectsAPI, authAPI, backlogsAPI } from '../../services/api';
import { 
  X, CheckCircle, AlertCircle, Briefcase, User, 
  FileText, Target, Clock, Flag, Bug, ChevronDown, Loader
} from 'lucide-react';
import toast from "react-hot-toast";

const TaskForm = ({ task, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project_id: '',
    type: 'development',
    priority: 'medium',
    story_points: 0,
    estimated_hours: 0,
    assigned_to: '',
    user_story_id: '',
    status: 'todo'
  });

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [userStories, setUserStories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isBugTask, setIsBugTask] = useState(false);

  // 🔹 Pagination state for user stories
  const [storiesPageSize] = useState(10);
  const [storiesTotalCount, setStoriesTotalCount] = useState(0);
  const [storiesHasMore, setStoriesHasMore] = useState(false);
  const [storiesLoadingMore, setStoriesLoadingMore] = useState(false);
  const [showStoriesDropdown, setShowStoriesDropdown] = useState(false);
  const [storiesPage, setStoriesPage] = useState(1);
  
  const storyDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (storyDropdownRef.current && !storyDropdownRef.current.contains(event.target)) {
        setShowStoriesDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        project_id: task.project_id || '',
        type: task.type || 'development',
        priority: task.priority || 'medium',
        story_points: task.story_points || 0,
        estimated_hours: task.estimated_hours || 0,
        assigned_to: task.assigned_to || '',
        user_story_id: task.user_story_id || '',
        status: task.status || 'todo'
      });
      setIsBugTask(task.type === 'bug_fix');
    }
  }, [task]);

  useEffect(() => {
    if (formData.type === 'bug_fix') {
      setIsBugTask(true);
      setFormData(prev => ({ ...prev, user_story_id: '' }));
    } else {
      setIsBugTask(false);
    }
  }, [formData.type]);

  useEffect(() => {
    if (formData.project_id && !isBugTask) {
      fetchUserStories(formData.project_id);
    } else {
      setUserStories([]);
      setStoriesTotalCount(0);
      setStoriesHasMore(false);
    }
  }, [formData.project_id, isBugTask]);

  const fetchData = async () => {
    try {
      const [projectsRes, usersRes] = await Promise.all([
        projectsAPI.getAll(),
        authAPI.getUsers()
      ]);
      setProjects(projectsRes.data || []);
      setUsers(usersRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load form data');
    }
  };

  // 🔹 Fetch initial page of user stories
  const fetchUserStories = async (projectId, page = 1, append = false) => {
    try {
      if (!append) {
        setStoriesLoadingMore(true);
      }

      const res = await backlogsAPI.getAll({ 
        project_id: projectId,
        approval_status: 'approved',
        skip: (page - 1) * storiesPageSize,
        limit: storiesPageSize
      });
      
      const data = res.data || {};
      const stories = data.backlogs || [];
      const total = data.count || stories.length;
      
      setUserStories(prev => append ? [...prev, ...stories] : stories);
      setStoriesTotalCount(total);
      setStoriesHasMore(stories.length + (append ? userStories.length : 0) < total);
      setStoriesPage(page + 1);
    } catch (error) {
      console.error('Error fetching user stories:', error);
      setUserStories([]);
      setStoriesTotalCount(0);
      setStoriesHasMore(false);
    } finally {
      setStoriesLoadingMore(false);
    }
  };

  // 🔹 Load more user stories
  const loadMoreStories = async () => {
    if (!formData.project_id || storiesLoadingMore) return;
    await fetchUserStories(formData.project_id, storiesPage, true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Task title is required');
      return;
    }
    if (!formData.project_id) {
      setError('Project is required');
      return;
    }
    if (formData.type !== 'bug_fix' && !formData.user_story_id) {
      setError('User Story is required for non-bug tasks');
      return;
    }

    setLoading(true);
    try {
      const taskData = {
        ...formData,
        project_id: parseInt(formData.project_id),
        assigned_to: formData.assigned_to ? parseInt(formData.assigned_to) : null,
        user_story_id: formData.user_story_id ? parseInt(formData.user_story_id) : null,
        story_points: parseInt(formData.story_points) || 0,
        estimated_hours: parseInt(formData.estimated_hours) || 0
      };

      if (task) {
        await tasksAPI.update(task.id, taskData);
        toast.success('✅ Task updated successfully!');
      } else {
        await tasksAPI.create(taskData);
        toast.success('✅ Task created successfully!');
      }
      
      onSuccess();
    } catch (error) {
      console.error('Error saving task:', error);
      setError(error.response?.data?.detail || 'Failed to save task');
      toast.error(error.response?.data?.detail || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  const taskTypes = [
    { value: 'development', label: 'Development', icon: '💻' },
    { value: 'testing', label: 'Testing', icon: '🧪' },
    { value: 'bug_fix', label: 'Bug Fix', icon: '🐛' }
  ];

  const priorityOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'critical', label: 'Critical' }
  ];

  // Get selected story title
  const getSelectedStoryTitle = () => {
    const story = userStories.find(s => s.id === parseInt(formData.user_story_id));
    return story ? `${story.title} (${story.story_points || 0} pts)` : 'Select an approved user story';
  };

  return (
    <div className="max-w-4xl mx-auto bg-white border-2 border-slate-200 rounded-3xl shadow-xl p-10 mt-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 border-b-2 border-slate-100 pb-4">
          <div>
            <h2 className="text-3xl font-black text-slate-900">
              {task ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isBugTask
                ? 'Create a bug task (no user story required)'
                : 'Create a task under an approved user story'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="h-6 w-6 text-slate-400" />
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl flex items-start gap-3">
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Task Title */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#FF3C1F]" />
            Task Title<span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
            placeholder="e.g., Implement user authentication"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="4"
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium resize-none transition-all"
            placeholder="Describe the task in detail..."
          />
        </div>

        {/* Project */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#FF3C1F]" />
            Project<span className="text-red-500">*</span>
          </label>
          <select
            name="project_id"
            value={formData.project_id}
            onChange={handleChange}
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
          >
            <option value="">Select a project</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
        </div>

        {/* Task Type */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-3">
            Task Type<span className="text-red-500 ml-1">*</span>
          </label>
          <div className="grid grid-cols-3 gap-4">
            {taskTypes.map(type => (
              <label
                key={type.value}
                className={`relative flex flex-col items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                  formData.type === type.value
                    ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                }`}
              >
                <div className="text-3xl mb-2">{type.icon}</div>
                <span
                  className={`text-sm font-bold ${
                    formData.type === type.value
                      ? 'text-[#FF3C1F]'
                      : 'text-slate-700'
                  }`}
                >
                  {type.label}
                </span>
                <input
                  type="radio"
                  name="type"
                  value={type.value}
                  checked={formData.type === type.value}
                  onChange={handleChange}
                  className="absolute top-3 right-3 w-4 h-4 text-[#FF3C1F]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* User Story (with Load More) - hidden for bug tasks */}
        {!isBugTask && (
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
              <Target className="h-4 w-4 text-[#FF3C1F]" />
              User Story<span className="text-red-500">*</span>
            </label>
            
            {/* Custom dropdown with Load More */}
            <div className="relative" ref={storyDropdownRef}>
              {/* Selected Story Display / Trigger */}
              <button
                type="button"
                onClick={() => setShowStoriesDropdown(!showStoriesDropdown)}
                disabled={!formData.project_id}
                className={`w-full px-4 py-3 text-left border-2 rounded-xl focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all flex items-center justify-between ${
                  !formData.project_id 
                    ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200' 
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className={formData.user_story_id ? "text-slate-900" : "text-slate-500"}>
                  {formData.user_story_id ? getSelectedStoryTitle() : 'Select an approved user story'}
                </span>
                <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${showStoriesDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Custom Dropdown */}
              {showStoriesDropdown && formData.project_id && (
                <div className="absolute z-50 w-full mt-2 bg-white border-2 border-slate-200 rounded-xl shadow-2xl max-h-80 overflow-hidden">
                  <div className="max-h-72 overflow-y-auto">
                    {/* Clear Selection Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, user_story_id: '' }));
                        setShowStoriesDropdown(false);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-100 text-slate-500 italic"
                    >
                      Clear Selection
                    </button>

                    {/* Story Options */}
                    {userStories.map(story => (
                      <button
                        type="button"
                        key={story.id}
                        onClick={() => {
                          setFormData(prev => ({ ...prev, user_story_id: String(story.id) }));
                          setShowStoriesDropdown(false);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-[#FF3C1F]/5 border-b border-slate-100 transition-colors ${
                          formData.user_story_id === String(story.id) ? 'bg-[#FF3C1F]/10 font-semibold' : ''
                        }`}
                      >
                        <div className="font-medium text-slate-900">{story.title}</div>
                        
                      </button>
                    ))}

                    {/* Load More Button */}
                    {storiesHasMore && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          loadMoreStories();
                        }}
                        disabled={storiesLoadingMore}
                        className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 border-t-2 border-slate-200 text-[#FF3C1F] font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {storiesLoadingMore ? (
                          <>
                            <Loader className="h-4 w-4 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4" />
                            Load More Stories
                          </>
                        )}
                      </button>
                    )}

                    {/* No stories message */}
                    {userStories.length === 0 && !storiesLoadingMore && (
                      <div className="px-4 py-8 text-center">
                        <p className="text-slate-500 text-sm">No approved user stories found for this project</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Info text below dropdown */}
              <div className="mt-2 text-xs text-slate-500">
                {!formData.project_id ? (
                  <p className="italic">Please select a project first to see user stories</p>
                ) : userStories.length > 0 ? (
                  <p>Showing {userStories.length} of {storiesTotalCount} approved stories</p>
                ) : (
                  <p className="text-amber-600 italic">No approved user stories found for this project</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Bug Task Info */}
        {isBugTask && (
          <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
            <div className="flex items-start gap-3">
              <Bug className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-amber-900 mb-1">Bug Task Mode</p>
                <p className="text-xs text-amber-700">
                  Bug tasks are created directly without linking to a user story. They will appear separately in Sprint Planning.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Priority */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
            <Flag className="h-4 w-4 text-[#FF3C1F]" />
            Priority
          </label>
          <div className="grid grid-cols-4 gap-3">
            {priorityOptions.map(option => (
              <label
                key={option.value}
                className={`relative flex items-center justify-center p-3 border-2 rounded-xl cursor-pointer transition-all ${
                  formData.priority === option.value
                    ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                }`}
              >
                <span
                  className={`text-sm font-bold ${
                    formData.priority === option.value
                      ? 'text-[#FF3C1F]'
                      : 'text-slate-700'
                  }`}
                >
                  {option.label}
                </span>
                <input
                  type="radio"
                  name="priority"
                  value={option.value}
                  checked={formData.priority === option.value}
                  onChange={handleChange}
                  className="sr-only"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Story Points & Hours */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
              <Target className="h-4 w-4 text-purple-600" />
              Story Points
            </label>
            <input
              type="number"
              name="story_points"
              value={formData.story_points}
              onChange={handleChange}
              min="0"
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              Estimated Hours
            </label>
            <input
              type="number"
              name="estimated_hours"
              value={formData.estimated_hours}
              onChange={handleChange}
              min="0"
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
            />
          </div>
        </div>

        {/* Assigned To */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
            <User className="h-4 w-4 text-indigo-600" />
            Assign To
          </label>
          <select
            name="assigned_to"
            value={formData.assigned_to}
            onChange={handleChange}
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
          >
            <option value="">Unassigned</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.role})
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-6 border-t-2 border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 border-2 border-slate-300 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-3 border-2 border-transparent rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF3C1F] to-red-600 hover:from-[#E63516] hover:to-red-700 shadow-lg hover:shadow-xl disabled:opacity-50 transition-all inline-flex items-center gap-2"
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="h-5 w-5" />
                {task ? 'Update Task' : 'Create Task'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TaskForm;