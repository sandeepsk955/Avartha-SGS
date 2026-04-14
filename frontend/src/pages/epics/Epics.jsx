// // pages/Epics.jsx
// import React, { useState, useEffect } from "react";
// import { epicsAPI, projectsAPI } from "../../services/api";
// import toast from "react-hot-toast";
// import {
//   Target,
//   Plus,
//   X,
//   FolderKanban,
//   Pencil,
//   Trash2,
//   ChevronDown,
//   ChevronRight,
//   Filter
// } from "lucide-react";
// import { validateSearch } from "../../services/searchValidation";

// const Epics = () => {
//   const [projects, setProjects] = useState([]);
//   const [epics, setEpics] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [showForm, setShowForm] = useState(false);
//   const [editingEpic, setEditingEpic] = useState(null);
//   const [expandedProjects, setExpandedProjects] = useState({});

//   // 🔹 Filters
//   const [projectFilter, setProjectFilter] = useState("");
//   // const [epicFilter, setEpicFilter] = useState("");
//   const [epicSearch, setEpicSearch] = useState("");

//   // 🔹 pagination state
//   const [pageSize] = useState(10);
//   const [hasMore, setHasMore] = useState(true);
//   const [loadingMore, setLoadingMore] = useState(false);

//   const [formData, setFormData] = useState({
//     project_id: "",
//     name: "",
//     description: "",
//     // priority: "medium"
//   });

//   const priorities = {
//     low: "bg-emerald-100 text-emerald-700 border-emerald-200",
//     medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
//     high: "bg-rose-100 text-rose-700 border-rose-200",
//   };

//   useEffect(() => {
//     loadData(); // initial load
//   }, [projectFilter]);
// const handleEpicFilterChange = (e) => {
//   const { value } = e.target;
//   const result = validateSearch(value);

//   if (!result.ok) {
//     toast.error(result.error);
//     return;
//   }

//   setEpicSearch(result.value);
// };

//   // 🔹 initial load / refresh (always reload from page 0)
//   const loadData = async () => {
//     try {
//       setLoading(true);

//       const epicParams = {
//         skip: 0,
//         limit: pageSize,
//         ...(projectFilter ? { project_id: projectFilter } : {}),
//       };

//       const [projectRes, epicRes] = await Promise.all([
//         projectsAPI.getAll(),                           // all projects
//         epicsAPI.getAll(epicParams), // first page of epics with filters
//       ]);

//       const projectsData = projectRes.data || [];
//       setProjects(projectsData);

//       const epicsData = epicRes.data || [];
//       setEpics(epicsData);
//       setHasMore(epicsData.length === pageSize); // if less than pageSize -> no more

//       // Auto-expand all projects initially
//       const expanded = {};
//       projectsData.forEach(p => {
//         expanded[p.id] = true;
//       });
//       setExpandedProjects(expanded);
//     } catch {
//       toast.error("Error fetching epics");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // 🔹 load next page of epics (for "See more" button)
//   const loadMoreEpics = async () => {
//     try {
//       setLoadingMore(true);
//       const res = await epicsAPI.getAll({
//         skip: epics.length,
//         limit: pageSize,
//         ...(projectFilter ? { project_id: projectFilter } : {}),
//       });
//       const newEpics = res.data || [];

//       setEpics((prev) => [...prev, ...newEpics]);
//       setHasMore(newEpics.length === pageSize);
//     } catch {
//       toast.error("Error fetching more epics");
//     } finally {
//       setLoadingMore(false);
//     }
//   };

//   // Toggle project expansion
//   const toggleProject = (projectId) => {
//     setExpandedProjects(prev => ({
//       ...prev,
//       [projectId]: !prev[projectId]
//     }));
//   };

//   // Group epics by project with filters
//   const filteredEpics = epics.filter(epic => {
//     if (epicSearch && !epic.name.toLowerCase().includes(epicSearch.toLowerCase())) {
//       return false;
//     }
//     return true;
//   });

//   const groupedEpics = projects.map(project => ({
//     project,
//     epics: filteredEpics.filter(epic => epic.project_id === project.id)
//   })).filter(group => group.epics.length > 0);

//   // --------------------- CREATE or UPDATE ------------------------
//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       if (editingEpic) {
//         await epicsAPI.update(editingEpic.id, formData);
//         toast.success("Epic updated!");
//       } else {
//         await epicsAPI.create(formData);
//         toast.success("Epic created!");
//       }

//       setShowForm(false);
//       setEditingEpic(null);
//       setFormData({
//         project_id: "",
//         name: "",
//         description: "",
//         // priority: "medium",
//       });

//       // 🔹 refresh from first page after save
//       loadData();
//     } catch (err) {
//       toast.error("Failed to save epic");
//     }
//   };

//   // ----------------------- DELETE EPIC ---------------------------
//   const deleteEpic = async (id) => {
//     if (!window.confirm("Delete this epic? This cannot be undone.")) return;

//     try {
//       await epicsAPI.delete(id);
//       toast.success("Epic deleted");

//       // 🔹 refresh from first page after delete
//       loadData();
//     } catch {
//       toast.error("Failed to delete epic");
//     }
//   };

//   const openEditForm = (epic) => {
//     setEditingEpic(epic);
//     setFormData({
//       project_id: epic.project_id,
//       name: epic.name,
//       description: epic.description,
//       priority: epic.priority,
//     });
//     setShowForm(true);
//   };

//   if (loading) {
//     return (
//       <div className="flex justify-center items-center h-96 font-semibold text-slate-700 animate-pulse">
//         Loading Epics...
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-8 pb-16">
//       {/* HEADER */}
//       <div className="relative overflow-hidden bg-gradient-to-br from-white via-rose-50 to-orange-50 rounded-3xl shadow-lg border border-red-100 p-6">
//         <div className="flex items-center justify-between mb-4">
//           <div className="flex items-center gap-3">
//             <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
//               <Target className="h-4 w-4 text-white" />
//               <span className="text-xs font-bold text-white uppercase">
//                 Epics
//               </span>
//             </div>
//             <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-medium text-slate-700">
//               {filteredEpics.length} Showing
//             </span>
//             <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-medium text-slate-700">
//               {epics.length} Total
//             </span>
//           </div>

//           <div className="flex items-center gap-3">
//             {/* 🔹 Filters */}
//             <Filter className="w-5 h-5 text-slate-500" />

//             <div className="flex items-center gap-2">
//               <label className="text-sm font-semibold text-slate-700">Project:</label>
//               <select
//                 className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors"
//                 value={projectFilter}
//                 onChange={(e) => {
//                   setProjectFilter(e.target.value);
//                 }}
//               >
//                 <option value="">All Projects</option>
//                 {projects.map((p) => (
//                   <option key={p.id} value={p.id}>
//                     {p.title}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="flex items-center gap-2">
//               <label className="text-sm font-semibold text-slate-700">Epic:</label>
//               <input
//                 type="text"
//                 className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors min-w-[200px]"
//                 placeholder="Search by name..."
//                 value={epicSearch}
//                 // onChange={(e) => setEpicSearch(e.target.value)}
//                 onChange={handleEpicFilterChange}

//               />
//             </div>

//             {/* {(projectFilter || epicSearch) && (
//               <button
//                 onClick={() => {
//                   setProjectFilter('');
//                   setEpicSearch('');
//                 }}
//                 className="text-xs font-bold text-slate-500 hover:text-slate-700 underline"
//               >
//                 Clear All
//               </button>
//             )} */}
//           </div>
//         </div>

//         <div className="flex items-start justify-between">
//           <div>
//             <h1 className="text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">
//               Manage Epics
//             </h1>
//             <p className="text-base text-slate-600">
//               Organize large product initiatives into clear goals.
//             </p>
//           </div>

//           <button
//             onClick={() => {
//               setEditingEpic(null);
//               setShowForm(true);
//             }}
//             className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg transition"
//           >
//             <Plus className="h-5 w-5" /> New Epic
//           </button>
//         </div>
//       </div>

//       {/* FORM MODAL */}
//       {showForm && (
//         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
//           <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl border p-8">
//             <div className="flex justify-between items-center mb-6">
//               <h2 className="text-2xl font-bold">
//                 {editingEpic ? "Edit Epic" : "Create Epic"}
//               </h2>
//               <button onClick={() => setShowForm(false)}>
//                 <X className="w-6 h-6 text-slate-600 hover:text-black" />
//               </button>
//             </div>

//             <form onSubmit={handleSubmit} className="space-y-5">
//               {/* Project */}
//               <div>
//                 <label className="font-semibold block mb-1">Project *</label>
//                 <select
//                   className="border rounded-lg p-2 w-full"
//                   required
//                   value={formData.project_id}
//                   onChange={(e) =>
//                     setFormData({ ...formData, project_id: e.target.value })
//                   }
//                 >
//                   <option value="">Select Project</option>
//                   {projects.map((p) => (
//                     <option key={p.id} value={p.id}>
//                       {p.title}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               {/* Name */}
//               <div>
//                 <label className="font-semibold block mb-1">Epic Name *</label>
//                 <input
//                   className="border rounded-lg p-2 w-full"
//                   value={formData.name}
//                   required
//                   onChange={(e) =>
//                     setFormData({ ...formData, name: e.target.value })
//                   }
//                 />
//               </div>

//               {/* Description */}
//               <div>
//                 <label className="font-semibold block mb-1">Description</label>
//                 <textarea
//                   rows="4"
//                   className="border rounded-lg p-2 w-full"
//                   value={formData.description}
//                   onChange={(e) =>
//                     setFormData({ ...formData, description: e.target.value })
//                   }
//                 />
//               </div>

//               {/* Priority */}
//               {/* <div>
//                 <label className="font-semibold block mb-1">Priority</label>
//                 <select
//                   className="border rounded-lg p-2 w-full"
//                   value={formData.priority}
//                   onChange={(e) =>
//                     setFormData({ ...formData, priority: e.target.value })
//                   }
//                 >
//                   <option value="low">Low</option>
//                   <option value="medium">Medium</option>
//                   <option value="high">High</option>
//                 </select>
//               </div> */}

//               <div className="flex gap-4 justify-end pt-4">
//                 <button
//                   type="button"
//                   onClick={() => setShowForm(false)}
//                   className="px-5 py-2 border rounded-lg hover:bg-slate-50"
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   className="px-6 py-2 bg-[#FF3C1F] text-white rounded-lg font-semibold hover:bg-[#E63516]"
//                 >
//                   {editingEpic ? "Update" : "Create"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//       {/* PROJECT-GROUPED LIST */}
//       {groupedEpics.length === 0 ? (
//         <div className="text-center py-20 border-2 border-dashed rounded-xl text-slate-600 bg-white">
//           <FolderKanban className="w-12 h-12 mx-auto mb-4 text-slate-400" />
//           No epics found.
//         </div>
//       ) : (
//         <>
//           <div className="space-y-4">
//             {groupedEpics.map(({ project, epics: projectEpics }) => (
//               <div key={project.id} className="bg-white rounded-2xl shadow-lg border overflow-hidden">
//                 {/* Project Header */}
//                 <button
//                   onClick={() => toggleProject(project.id)}
//                   className="w-full flex items-center justify-between p-5 bg-gradient-to-r from-slate-50 to-slate-100 hover:from-slate-100 hover:to-slate-200 transition-colors"
//                 >
//                   <div className="flex items-center gap-3">
//                     {expandedProjects[project.id] ? (
//                       <ChevronDown className="w-5 h-5 text-slate-600" />
//                     ) : (
//                       <ChevronRight className="w-5 h-5 text-slate-600" />
//                     )}
//                     <FolderKanban className="w-5 h-5 text-[#FF3C1F]" />
//                     <h3 className="text-lg font-bold text-slate-900">{project.title}</h3>
//                   </div>
//                   <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-bold text-slate-700">
//                     {projectEpics.length} {projectEpics.length === 1 ? 'Epic' : 'Epics'}
//                   </span>
//                 </button>

//                 {/* Epics List */}
//                 {expandedProjects[project.id] && (
//                   <div className="p-4 space-y-3 bg-slate-50/30">
//                     {projectEpics.map((epic) => (
//                       <div
//                         key={epic.id}
//                         className="p-5 rounded-xl bg-white border shadow-sm hover:shadow-md transition group"
//                       >
//                         <div className="flex items-start justify-between mb-3">
//                           <div className="flex-1">
//                             <h4 className="font-bold text-lg text-slate-900 mb-2">
//                               {epic.name}
//                             </h4>
//                             {epic.description && (
//                               <p className="text-sm text-slate-600 mb-3">
//                                 {epic.description}
//                               </p>
//                             )}
//                           </div>
                          
//                           {/* <span
//                             className={
//                               "border text-xs font-bold px-3 py-1 rounded-lg ml-3 whitespace-nowrap " +
//                               priorities[epic.priority]
//                             }
//                           >
//                             {epic.priority.toUpperCase()}
//                           </span> */}
//                         </div>

//                         <div className="flex items-center gap-3 pt-3 border-t">
//                           <button
//                             onClick={() => openEditForm(epic)}
//                             className="text-blue-600 hover:text-blue-800 text-sm inline-flex items-center gap-1 font-medium"
//                           >
//                             <Pencil className="w-4 h-4" /> Edit
//                           </button>

//                           <button
//                             onClick={() => deleteEpic(epic.id)}
//                             className="text-red-600 hover:text-red-800 text-sm inline-flex items-center gap-1 font-medium"
//                           >
//                             <Trash2 className="w-4 h-4" /> Delete
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             ))}
//           </div>

//           {/* 🔹 See more button */}
//           {hasMore && (
//             <div className="flex justify-center mt-6">
//               <button
//                 onClick={loadMoreEpics}
//                 disabled={loadingMore}
//                 className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
//               >
//                 {loadingMore ? (
//                   <>
//                     <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
//                     Loading...
//                   </>
//                 ) : (
//                   <>See more epics</>
//                 )}
//               </button>
//             </div>
//           )}
//         </>
//       )}
//     </div>
//   );
// };

// export default Epics;



// pages/Epics.jsx
import React, { useState, useEffect } from "react";
import { epicsAPI, projectsAPI } from "../../services/api";
import toast from "react-hot-toast";
import {
  Target,
  Plus,
  X,
  FolderKanban,
  Pencil,
  Trash2,
  Filter,
  Layers
} from "lucide-react";
import { validateSearch } from "../../services/searchValidation";

const Epics = () => {
  const [projects, setProjects] = useState([]);
  const [epics, setEpics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEpic, setEditingEpic] = useState(null);

  // 🔹 Filters
  const [projectFilter, setProjectFilter] = useState("");
  const [epicSearch, setEpicSearch] = useState("");

  // 🔹 pagination state
  const [pageSize] = useState(10);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [formData, setFormData] = useState({
    project_id: "",
    name: "",
    description: "",
  });

  const priorities = {
    low: "bg-emerald-100 text-emerald-700 border-emerald-200",
    medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
    high: "bg-rose-100 text-rose-700 border-rose-200",
  };

  useEffect(() => {
    loadData(); // initial load
  }, [projectFilter]);

  const handleEpicFilterChange = (e) => {
    const { value } = e.target;
    const result = validateSearch(value);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    setEpicSearch(result.value);
  };

  // 🔹 initial load / refresh (always reload from page 0)
  const loadData = async () => {
    try {
      setLoading(true);

      const epicParams = {
        skip: 0,
        limit: pageSize,
        ...(projectFilter ? { project_id: projectFilter } : {}),
      };

      const [projectRes, epicRes] = await Promise.all([
        projectsAPI.getAll(),
        epicsAPI.getAll(epicParams),
      ]);

      const projectsData = projectRes.data || [];
      setProjects(projectsData);

      const epicsData = epicRes.data || [];
      setEpics(epicsData);
      setHasMore(epicsData.length === pageSize);
    } catch {
      toast.error("Error fetching epics");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 load next page of epics (for "See more" button)
  const loadMoreEpics = async () => {
    try {
      setLoadingMore(true);
      const res = await epicsAPI.getAll({
        skip: epics.length,
        limit: pageSize,
        ...(projectFilter ? { project_id: projectFilter } : {}),
      });
      const newEpics = res.data || [];

      setEpics((prev) => [...prev, ...newEpics]);
      setHasMore(newEpics.length === pageSize);
    } catch {
      toast.error("Error fetching more epics");
    } finally {
      setLoadingMore(false);
    }
  };

  // Filter epics by search
  const filteredEpics = epics.filter(epic => {
    if (epicSearch && !epic.name.toLowerCase().includes(epicSearch.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Get project name helper
  const getProjectName = (projectId) => {
    return projects.find(p => p.id === projectId)?.title || 'Unknown Project';
  };

  // --------------------- CREATE or UPDATE ------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingEpic) {
        await epicsAPI.update(editingEpic.id, formData);
        toast.success("Epic updated!");
      } else {
        await epicsAPI.create(formData);
        toast.success("Epic created!");
      }

      setShowForm(false);
      setEditingEpic(null);
      setFormData({
        project_id: "",
        name: "",
        description: "",
      });

      // 🔹 refresh from first page after save
      loadData();
    } catch (err) {
      toast.error("Failed to save epic");
    }
  };

  // ----------------------- DELETE EPIC ---------------------------
  const deleteEpic = async (id) => {
    if (!window.confirm("Delete this epic? This cannot be undone.")) return;

    try {
      await epicsAPI.delete(id);
      toast.success("Epic deleted");

      // 🔹 refresh from first page after delete
      loadData();
    } catch {
      toast.error("Failed to delete epic");
    }
  };

  const openEditForm = (epic) => {
    setEditingEpic(epic);
    setFormData({
      project_id: epic.project_id,
      name: epic.name,
      description: epic.description,
      priority: epic.priority,
    });
    setShowForm(true);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96 font-semibold text-slate-700 animate-pulse">
        Loading Epics...
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-rose-50 to-orange-50 rounded-3xl shadow-lg border border-red-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
              <Target className="h-4 w-4 text-white" />
              <span className="text-xs font-bold text-white uppercase">
                Epics
              </span>
            </div>
            <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-medium text-slate-700">
              {filteredEpics.length} Showing
            </span>
            <span className="px-3 py-1 bg-white rounded-lg border shadow-sm text-xs font-medium text-slate-700">
              {epics.length} Total
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* 🔹 Filters */}
            <Filter className="w-5 h-5 text-slate-500" />

            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-slate-700">Project:</label>
              <select
                className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors"
                value={projectFilter}
                onChange={(e) => {
                  setProjectFilter(e.target.value);
                }}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-slate-700">Epic:</label>
              <input
                type="text"
                className="border-2 border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:border-[#FF3C1F] transition-colors min-w-[200px]"
                placeholder="Search by name..."
                value={epicSearch}
                onChange={handleEpicFilterChange}
              />
            </div>
          </div>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">
              Manage Epics
            </h1>
            <p className="text-base text-slate-600">
              Organize large product initiatives into clear goals.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingEpic(null);
              setShowForm(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF3C1F] hover:bg-[#E63516] text-white text-sm font-bold rounded-xl shadow-lg transition"
          >
            <Plus className="h-5 w-5" /> New Epic
          </button>
        </div>
      </div>

      {/* FORM MODAL */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl border p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">
                {editingEpic ? "Edit Epic" : "Create Epic"}
              </h2>
              <button onClick={() => setShowForm(false)}>
                <X className="w-6 h-6 text-slate-600 hover:text-black" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Project */}
              <div>
                <label className="font-semibold block mb-1">Project *</label>
                <select
                  className="border rounded-lg p-2 w-full"
                  required
                  value={formData.project_id}
                  onChange={(e) =>
                    setFormData({ ...formData, project_id: e.target.value })
                  }
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Name */}
              <div>
                <label className="font-semibold block mb-1">Epic Name *</label>
                <input
                  className="border rounded-lg p-2 w-full"
                  value={formData.name}
                  required
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>

              {/* Description */}
              <div>
                <label className="font-semibold block mb-1">Description</label>
                <textarea
                  rows="4"
                  className="border rounded-lg p-2 w-full"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>

              <div className="flex gap-4 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2 border rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  className="px-6 py-2 bg-[#FF3C1F] text-white rounded-lg font-semibold hover:bg-[#E63516]"
                >
                  {editingEpic ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLAT EPIC LIST */}
      {filteredEpics.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed rounded-xl text-slate-600 bg-white">
          <FolderKanban className="w-12 h-12 mx-auto mb-4 text-slate-400" />
          No epics found.
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {filteredEpics.map((epic) => (
              <div
                key={epic.id}
                className="p-5 rounded-xl bg-white border shadow-sm hover:shadow-md transition group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-bold text-lg text-slate-900">
                        {epic.name}
                      </h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-medium rounded border border-indigo-200">
                        <FolderKanban className="w-3 h-3" />
                        {getProjectName(epic.project_id)}
                      </span>
                    </div>
                    {epic.description && (
                      <p className="text-sm text-slate-600 mb-3">
                        {epic.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3 border-t">
                  <button
                    onClick={() => openEditForm(epic)}
                    className="text-blue-600 hover:text-blue-800 text-sm inline-flex items-center gap-1 font-medium"
                  >
                    <Pencil className="w-4 h-4" /> Edit
                  </button>

                  <button
                    onClick={() => deleteEpic(epic.id)}
                    className="text-red-600 hover:text-red-800 text-sm inline-flex items-center gap-1 font-medium"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 🔹 See more button */}
          {hasMore && (
            <div className="flex justify-center mt-6">
              <button
                onClick={loadMoreEpics}
                disabled={loadingMore}
                className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                {loadingMore ? (
                  <>
                    <span className="h-4 w-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>See more epics</>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Epics;