// import React, { useState, useEffect } from 'react';
// import { sprintsAPI } from '../../services/api';
// import { Calendar, FileText, Briefcase, CheckCircle, X, AlertCircle } from 'lucide-react';
// // import { toaster } from 'react-hot-toast';
// import toast from "react-hot-toast";

// const SprintForm = ({ sprint, projects, onSuccess, onCancel }) => {
//   const [formData, setFormData] = useState({
//     name: '',
//     description: '',
//     project_id: '',
//     start_date: '',
//     end_date: '',
//     status: 'planning'
//   });
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   useEffect(() => {
//     if (sprint) {
//       setFormData({
//         name: sprint.name,
//         description: sprint.description || '',
//         project_id: sprint.project_id,
//         start_date: sprint.start_date.split('T')[0],
//         end_date: sprint.end_date.split('T')[0],
//         status: sprint.status
//       });
//     }
//   }, [sprint]);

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
    
//     if (!formData.name.trim()) {
//       setError('Sprint name is required');
//       return;
//     }
//     if (!formData.project_id) {
//       setError('Project is required');
//       return;
//     }
//     if (!formData.start_date || !formData.end_date) {
//       setError('Start and end dates are required');
//       return;
//     }
//     if (new Date(formData.end_date) < new Date(formData.start_date)) {
//       setError('End date must be after start date');
//       return;
//     }

//     setLoading(true);
//     try {
//       if (sprint) {
//         await sprintsAPI.update(sprint.id, formData);
//         toast.success('Sprint updated successfully');
//       } else {
//         await sprintsAPI.create(formData);
//         toast.success('Sprint created successfully');
//       }
//       onSuccess();
//     } catch (error) {
//       console.error('Error saving sprint:', error);
//       setError(error.response?.data?.detail || 'Failed to save sprint');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const statusOptions = [
//     { value: 'planning', label: 'Planning', icon: '📋', color: 'from-slate-500 to-gray-600' },
//     { value: 'active', label: 'Active', icon: '🚀', color: 'from-[#FF3C1F] to-red-600' },
//     { value: 'completed', label: 'Completed', icon: '✅', color: 'from-emerald-500 to-green-600' },
//   ];

//   return (
//     <form onSubmit={handleSubmit} className="p-8">
//       {/* Header */}
//       <div className="flex justify-between items-center mb-6">
//         <div>
//           <h2 className="text-3xl font-black text-slate-900">
//             {sprint ? 'Edit Sprint' : 'Create New Sprint'}
//           </h2>
//           <p className="text-sm text-slate-600 mt-1">
//             {sprint ? 'Update sprint details' : 'Set up a new sprint for your project'}
//           </p>
//         </div>
//         <button
//           type="button"
//           onClick={onCancel}
//           className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
//         >
//           <X className="h-6 w-6 text-slate-400" />
//         </button>
//       </div>

//       {error && (
//         <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl flex items-start gap-3">
//           <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
//           <p className="text-sm font-medium">{error}</p>
//         </div>
//       )}

//       <div className="space-y-5">
//         {/* Sprint Name */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//             <FileText className="h-4 w-4 text-[#FF3C1F]" />
//             Sprint Name
//             <span className="text-red-500">*</span>
//           </label>
//           <input
//             type="text"
//             name="name"
//             value={formData.name}
//             onChange={handleChange}
//             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//             placeholder="e.g., Sprint 1, Q1 Sprint, Feature Release"
//             required
//           />
//         </div>

//         {/* Project */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//             <Briefcase className="h-4 w-4 text-[#FF3C1F]" />
//             Project
//             <span className="text-red-500">*</span>
//           </label>
//           <select
//             name="project_id"
//             value={formData.project_id}
//             onChange={handleChange}
//             className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//             required
//           >
//             <option value="">Select a project</option>
//             {projects.map((project) => (
//               <option key={project.id} value={project.id}>
//                 {project.title}
//               </option>
//             ))}
//           </select>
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
//             placeholder="Describe the sprint goals and objectives..."
//           />
//         </div>

//         {/* Dates */}
//         <div className="grid grid-cols-2 gap-4">
//           <div>
//             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//               <Calendar className="h-4 w-4 text-emerald-600" />
//               Start Date
//               <span className="text-red-500">*</span>
//             </label>
//             <input
//               type="date"
//               name="start_date"
//               value={formData.start_date}
//               onChange={handleChange}
//               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//               required
//             />
//           </div>

//           <div>
//             <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
//               <Calendar className="h-4 w-4 text-rose-600" />
//               End Date
//               <span className="text-red-500">*</span>
//             </label>
//             <input
//               type="date"
//               name="end_date"
//               value={formData.end_date}
//               onChange={handleChange}
//               className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
//               required
//             />
//           </div>
//         </div>

//         {/* Status */}
//         <div>
//           <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
//             <CheckCircle className="h-4 w-4 text-[#FF3C1F]" />
//             Status
//           </label>
//           <div className="grid grid-cols-3 gap-4">
//             {statusOptions.map((option) => (
//               <label
//                 key={option.value}
//                 className={`relative flex items-center justify-between p-4 border-2 rounded-xl cursor-pointer transition-all ${
//                   formData.status === option.value
//                     ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
//                     : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
//                 }`}
//               >
//                 <div className="flex items-center gap-3">
//                   <div className={`text-2xl transition-transform ${
//                     formData.status === option.value ? 'scale-110' : 'scale-100'
//                   }`}>
//                     {option.icon}
//                   </div>
//                   <div>
//                     <p className={`text-sm font-bold ${
//                       formData.status === option.value ? 'text-[#FF3C1F]' : 'text-slate-700'
//                     }`}>
//                       {option.label}
//                     </p>
//                   </div>
//                 </div>
//                 <input
//                   type="radio"
//                   name="status"
//                   value={option.value}
//                   checked={formData.status === option.value}
//                   onChange={handleChange}
//                   className="w-5 h-5 text-[#FF3C1F] focus:ring-2 focus:ring-[#FF3C1F]"
//                 />
//               </label>
//             ))}
//           </div>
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
//                 {sprint ? 'Update Sprint' : 'Create Sprint'}
//               </>
//             )}
//           </button>
//         </div>
//       </div>
//     </form>
//   );
// };

// export default SprintForm;



import React, { useState, useEffect } from 'react';
import { sprintsAPI } from '../../services/api';
import { Calendar, FileText, Briefcase, CheckCircle, X, AlertCircle, Target } from 'lucide-react';
// import { toaster } from 'react-hot-toast';
import toast from "react-hot-toast";

const SprintForm = ({ sprint, projects, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    goal: '',
    project_id: '',
    start_date: '',
    end_date: '',
    status: 'planning'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (sprint) {
      console.log('Sprint data received:', sprint);
      console.log('Goal value:', sprint.goal);
      console.log('Goal type:', typeof sprint.goal);
      
      setFormData({
        name: sprint.name || '',
        goal: sprint.goal === null || sprint.goal === undefined ? '' : String(sprint.goal),
        project_id: sprint.project_id || '',
        start_date: sprint.start_date ? sprint.start_date.split('T')[0] : '',
        end_date: sprint.end_date ? sprint.end_date.split('T')[0] : '',
        status: sprint.status || 'planning'
      });
    } else {
      // Reset form when creating new sprint
      setFormData({
        name: '',
        goal: '',
        project_id: '',
        start_date: '',
        end_date: '',
        status: 'planning'
      });
    }
  }, [sprint]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    console.log(`Field ${name} changed to:`, value);
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!formData.name.trim()) {
      setError('Sprint name is required');
      return;
    }
    if (!formData.project_id) {
      setError('Project is required');
      return;
    }
    if (!formData.start_date || !formData.end_date) {
      setError('Start and end dates are required');
      return;
    }
    if (new Date(formData.end_date) < new Date(formData.start_date)) {
      setError('End date must be after start date');
      return;
    }

    console.log('Submitting form data:', formData);

    setLoading(true);
    try {
      if (sprint) {
        await sprintsAPI.update(sprint.id, formData);
        toast.success('Sprint updated successfully');
      } else {
        await sprintsAPI.create(formData);
        toast.success('Sprint created successfully');
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving sprint:', error);
      setError(error.response?.data?.detail || 'Failed to save sprint');
    } finally {
      setLoading(false);
    }
  };

  const statusOptions = [
    { value: 'planning', label: 'Planning', icon: '📋', color: 'from-slate-500 to-gray-600' },
    { value: 'active', label: 'Active', icon: '🚀', color: 'from-[#FF3C1F] to-red-600' },
    { value: 'completed', label: 'Completed', icon: '✅', color: 'from-emerald-500 to-green-600' },
  ];

  // Debug log to see current form state
  console.log('Current formData:', formData);

  return (
    <form onSubmit={handleSubmit} className="p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900">
            {sprint ? 'Edit Sprint' : 'Create New Sprint'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {sprint ? 'Update sprint details' : 'Set up a new sprint for your project'}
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
        <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl flex items-start gap-3">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="space-y-5">
        {/* Sprint Name */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#FF3C1F]" />
            Sprint Name
            <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
            placeholder="e.g., Sprint 1, Q1 Sprint, Feature Release"
            required
          />
        </div>

        {/* Project */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#FF3C1F]" />
            Project
            <span className="text-red-500">*</span>
          </label>
          <select
            name="project_id"
            value={formData.project_id}
            onChange={handleChange}
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
            required
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
        </div>

        {/* Goal (previously Description) */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
            <Target className="h-4 w-4 text-[#FF3C1F]" />
            Sprint Goal
          </label>
          <textarea
            name="goal"
            value={formData.goal}
            onChange={handleChange}
            rows="4"
            className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium resize-none transition-all"
            placeholder="Describe the sprint goals and objectives..."
          />
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-600" />
              Start Date
              <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="start_date"
              value={formData.start_date}
              onChange={handleChange}
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-rose-600" />
              End Date
              <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="end_date"
              value={formData.end_date}
              onChange={handleChange}
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] font-medium transition-all"
              required
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-[#FF3C1F]" />
            Status
          </label>
          <div className="grid grid-cols-3 gap-4">
            {statusOptions.map((option) => (
              <label
                key={option.value}
                className={`relative flex items-center justify-between p-4 border-2 rounded-xl cursor-pointer transition-all ${
                  formData.status === option.value
                    ? 'border-[#FF3C1F] bg-gradient-to-br from-red-50 to-orange-50 shadow-lg'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`text-2xl transition-transform ${
                    formData.status === option.value ? 'scale-110' : 'scale-100'
                  }`}>
                    {option.icon}
                  </div>
                  <div>
                    <p className={`text-sm font-bold ${
                      formData.status === option.value ? 'text-[#FF3C1F]' : 'text-slate-700'
                    }`}>
                      {option.label}
                    </p>
                  </div>
                </div>
                <input
                  type="radio"
                  name="status"
                  value={option.value}
                  checked={formData.status === option.value}
                  onChange={handleChange}
                  className="w-5 h-5 text-[#FF3C1F] focus:ring-2 focus:ring-[#FF3C1F]"
                />
              </label>
            ))}
          </div>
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
                {sprint ? 'Update Sprint' : 'Create Sprint'}
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
};

export default SprintForm;