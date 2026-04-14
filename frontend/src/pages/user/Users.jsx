// // // import React, { useState, useEffect } from 'react';
// // // import { useAuth } from '../../contexts/AuthContext';
// // // import { authAPI } from '../../services/api';
// // // import { 
// // //   Plus, Edit, Trash2, User, Mail, Shield, 
// // //   Eye, EyeOff, Search, Filter
// // // } from 'lucide-react';

// // // const Users = () => {
// // //   const { user } = useAuth();
// // //   const [users, setUsers] = useState([]);
// // //   const [loading, setLoading] = useState(true);
// // //   const [showForm, setShowForm] = useState(false);
// // //   const [editingUser, setEditingUser] = useState(null);
// // //   const [searchTerm, setSearchTerm] = useState('');
// // //   const [filterRole, setFilterRole] = useState('all');
// // //   const [formData, setFormData] = useState({
// // //     name: '',
// // //     email: '',
// // //     password: '',
// // //     role: 'developer'
// // //   });
// // //   const [showPassword, setShowPassword] = useState(false);
// // //   const [error, setError] = useState('');
// // //   const [formLoading, setFormLoading] = useState(false);

// // //   useEffect(() => {
// // //     fetchUsers();
// // //   }, []);

// // //   const fetchUsers = async () => {
// // //     try {
// // //       setLoading(true);
// // //       const response = await authAPI.getUsers();
// // //       setUsers(response.data);
// // //     } catch (error) {
// // //       console.error('Error fetching users:', error);
// // //     } finally {
// // //       setLoading(false);
// // //     }
// // //   };

// // //   const handleCreateEdit = () => {
// // //     fetchUsers();
// // //     setShowForm(false);
// // //     setEditingUser(null);
// // //     setFormData({ name: '', email: '', password: '', role: 'developer' });
// // //     setError('');
// // //   };

// // //   const handleEdit = (user) => {
// // //     setEditingUser(user);
// // //     setFormData({
// // //       name: user.name,
// // //       email: user.email,
// // //       password: '',
// // //       role: user.role
// // //     });
// // //     setShowForm(true);
// // //   };

// // //   const handleDelete = async (userId) => {
// // //     if (!window.confirm('Are you sure you want to delete this user?')) return;

// // //     try {
// // //       await authAPI.delete(userId);
// // //       fetchUsers();
// // //     } catch (error) {
// // //       console.error('Error deleting user:', error);
// // //       alert('Failed to delete user');
// // //     }
// // //   };

// // //   const handleSubmit = async (e) => {
// // //     e.preventDefault();
// // //     setError('');

// // //     // Validation
// // //     if (!formData.name.trim()) {
// // //       setError('Name is required');
// // //       return;
// // //     }
// // //     if (!formData.email.trim()) {
// // //       setError('Email is required');
// // //       return;
// // //     }
// // //     if (!editingUser && !formData.password) {
// // //       setError('Password is required for new users');
// // //       return;
// // //     }

// // //     setFormLoading(true);
// // //     try {
// // //       if (editingUser) {
// // //         // Update user
// // //         const updateData = {
// // //           name: formData.name,
// // //           email: formData.email,
// // //           role: formData.role
// // //         };
// // //         if (formData.password) {
// // //           updateData.password = formData.password;
// // //         }
// // //         await authAPI.update(editingUser.id, updateData);
// // //       } else {
// // //         // Create new user
// // //         await authAPI.register(formData);
// // //       }
// // //       handleCreateEdit();
// // //     } catch (error) {
// // //       console.error('Error saving user:', error);
// // //       setError(error.response?.data?.detail || 'Failed to save user');
// // //     } finally {
// // //       setFormLoading(false);
// // //     }
// // //   };

// // //   const handleChange = (e) => {
// // //     const { name, value } = e.target;
// // //     setFormData(prev => ({
// // //       ...prev,
// // //       [name]: value
// // //     }));
// // //   };

// // //   const getRoleBadgeColor = (role) => {
// // //     switch(role) {
// // //       case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
// // //       case 'developer': return 'bg-blue-100 text-blue-800 border-blue-200';
// // //       case 'tester': return 'bg-green-100 text-green-800 border-green-200';
// // //       default: return 'bg-gray-100 text-gray-800 border-gray-200';
// // //     }
// // //   };

// // //   const getRoleIcon = (role) => {
// // //     switch(role) {
// // //       case 'admin': return '👑';
// // //       case 'developer': return '💻';
// // //       case 'tester': return '🧪';
// // //       case 'scrum_master': return '📊';
// // //       case 'product_owner': return '📌';
// // //       case 'client': return '🤝';
// // //       default: return '👤';
// // //     }
// // //   };

// // //   // Filter users
// // //   const filteredUsers = users.filter(u => {
// // //     const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
// // //                           u.email.toLowerCase().includes(searchTerm.toLowerCase());
// // //     const matchesRole = filterRole === 'all' || u.role === filterRole;
// // //     return matchesSearch && matchesRole;
// // //   });

// // //   const isAdmin = user?.role === 'admin' || user?.role === 'scrum_master';

// // //   if (!isAdmin) {
// // //     return (
// // //       <div className="text-center py-12">
// // //         <Shield className="mx-auto h-12 w-12 text-gray-400" />
// // //         <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
// // //         <p className="mt-1 text-sm text-gray-500">
// // //           You don't have permission to view this page.
// // //         </p>
// // //       </div>
// // //     );
// // //   }

// // //   if (loading) {
// // //     return (
// // //       <div className="flex justify-center items-center h-64">
// // //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
// // //       </div>
// // //     );
// // //   }

// // //   return (
// // //     <div>
// // //       {/* Header */}
// // //       <div className="mb-6">
// // //         <div className="flex justify-between items-center">
// // //           <div>
// // //             <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
// // //             <p className="mt-1 text-sm text-gray-500">
// // //               Manage user accounts and permissions ({filteredUsers.length} users)
// // //             </p>
// // //           </div>
// // //           <button
// // //             onClick={() => setShowForm(true)}
// // //             className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
// // //           >
// // //             <Plus className="h-4 w-4 mr-2" />
// // //             Add User
// // //           </button>
// // //         </div>

// // //         {/* Search and Filter */}
// // //         <div className="mt-4 flex flex-col sm:flex-row gap-3">
// // //           <div className="relative flex-1">
// // //             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
// // //             <input
// // //               type="text"
// // //               placeholder="Search users by name or email..."
// // //               value={searchTerm}
// // //               onChange={(e) => setSearchTerm(e.target.value)}
// // //               className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// // //             />
// // //           </div>
// // //           <select
// // //             value={filterRole}
// // //             onChange={(e) => setFilterRole(e.target.value)}
// // //             className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// // //           >
// // //             <option value="all">All Roles</option>
// // //             <option value="admin">Admin</option>
// // //             <option value="developer">Developer</option>
// // //             <option value="tester">Tester</option>
// // //           </select>
// // //         </div>
// // //       </div>

// // //       {/* User Form Modal */}
// // //       {showForm && (
// // //         <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
// // //           <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
// // //             <form onSubmit={handleSubmit} className="space-y-4">
// // //               <div className="flex justify-between items-center mb-4">
// // //                 <h2 className="text-2xl font-bold text-gray-900">
// // //                   {editingUser ? 'Edit User' : 'Add New User'}
// // //                 </h2>
// // //               </div>

// // //               {error && (
// // //                 <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
// // //                   {error}
// // //                 </div>
// // //               )}

// // //               {/* Name */}
// // //               <div>
// // //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// // //                   Full Name *
// // //                 </label>
// // //                 <input
// // //                   type="text"
// // //                   name="name"
// // //                   value={formData.name}
// // //                   onChange={handleChange}
// // //                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// // //                   placeholder="John Doe"
// // //                   required
// // //                 />
// // //               </div>

// // //               {/* Email */}
// // //               <div>
// // //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// // //                   Email *
// // //                 </label>
// // //                 <input
// // //                   type="email"
// // //                   name="email"
// // //                   value={formData.email}
// // //                   onChange={handleChange}
// // //                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// // //                   placeholder="john@example.com"
// // //                   required
// // //                 />
// // //               </div>

// // //               {/* Password */}
// // //               <div>
// // //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// // //                   Password {editingUser && '(leave blank to keep current)'}
// // //                 </label>
// // //                 <div className="relative">
// // //                   <input
// // //                     type={showPassword ? 'text' : 'password'}
// // //                     name="password"
// // //                     value={formData.password}
// // //                     onChange={handleChange}
// // //                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// // //                     placeholder={editingUser ? 'Leave blank to keep current' : 'Enter password'}
// // //                   />
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => setShowPassword(!showPassword)}
// // //                     className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
// // //                   >
// // //                     {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
// // //                   </button>
// // //                 </div>
// // //               </div>

// // //               {/* Role */}
// // // <div>
// // //   <label className="block text-sm font-medium text-gray-700 mb-1">
// // //     Role *
// // //   </label>

// // //   <select
// // //     name="role"
// // //     value={formData.role}
// // //     onChange={handleChange}
// // //     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// // //     required
// // //   >
// // //     <option value="developer">Developer</option>
// // //     <option value="tester">Tester</option>
// // //     <option value="admin">Admin</option>

// // //     {/* NEW ROLES */}
// // //     <option value="scrum_master">Scrum Master</option>
// // //     <option value="product_owner">Product Owner</option>
// // //     <option value="client">Client</option>
// // //   </select>

// // //   {/* Role Descriptions */}
// // //   <p className="mt-1 text-xs text-gray-500">
// // //     {formData.role === 'admin' && '👑 Full system access'}
// // //     {formData.role === 'developer' && '💻 Can work on tasks'}
// // //     {formData.role === 'tester' && '🧪 Can test and report bugs'}
// // //     {formData.role === 'scrum_master' && '📊 Manages sprints, tasks, and workflow'}
// // //     {formData.role === 'product_owner' && '📌 Manages product backlog & prioritization'}
// // //     {formData.role === 'client' && '🤝 Read-only access to view project progress'}
// // //   </p>
// // // </div>


// // //               {/* Actions */}
// // //               <div className="flex justify-end space-x-3 pt-4 border-t">
// // //                 <button
// // //                   type="button"
// // //                   onClick={() => {
// // //                     setShowForm(false);
// // //                     setEditingUser(null);
// // //                     setFormData({ name: '', email: '', password: '', role: 'developer' });
// // //                     setError('');
// // //                   }}
// // //                   className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
// // //                   disabled={formLoading}
// // //                 >
// // //                   Cancel
// // //                 </button>
// // //                 <button
// // //                   type="submit"
// // //                   className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
// // //                   disabled={formLoading}
// // //                 >
// // //                   {formLoading ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
// // //                 </button>
// // //               </div>
// // //             </form>
// // //           </div>
// // //         </div>
// // //       )}

// // //       {/* Users List */}
// // //       {filteredUsers.length === 0 ? (
// // //         <div className="text-center py-12 bg-white rounded-lg shadow">
// // //           <User className="mx-auto h-12 w-12 text-gray-400" />
// // //           <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
// // //           <p className="mt-1 text-sm text-gray-500">
// // //             {searchTerm || filterRole !== 'all' 
// // //               ? 'Try adjusting your search or filter'
// // //               : 'Get started by creating a new user'
// // //             }
// // //           </p>
// // //         </div>
// // //       ) : (
// // //         <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
// // //           {filteredUsers.map((u) => (
// // //             <div
// // //               key={u.id}
// // //               className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
// // //             >
// // //               <div className="p-6">
// // //                 {/* User Icon and Role Badge */}
// // //                 <div className="flex items-start justify-between mb-4">
// // //                   <div className="flex items-center space-x-3">
// // //                     <div className="flex-shrink-0">
// // //                       <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-2xl">
// // //                         {getRoleIcon(u.role)}
// // //                       </div>
// // //                     </div>
// // //                     <div>
// // //                       <h3 className="text-lg font-semibold text-gray-900">{u.name}</h3>
// // //                       <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleBadgeColor(u.role)}`}>
// // //                         {u.role.toUpperCase()}
// // //                       </span>
// // //                     </div>
// // //                   </div>
// // //                 </div>

// // //                 {/* Email */}
// // //                 <div className="mb-4">
// // //                   <div className="flex items-center text-sm text-gray-500">
// // //                     <Mail className="h-4 w-4 mr-2" />
// // //                     <span className="truncate">{u.email}</span>
// // //                   </div>
// // //                 </div>

// // //                 {/* Actions */}
// // //                 <div className="flex space-x-2 pt-4 border-t border-gray-200">
// // //                   <button
// // //                     onClick={() => handleEdit(u)}
// // //                     className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
// // //                   >
// // //                     <Edit className="h-4 w-4 mr-1" />
// // //                     Edit
// // //                   </button>
// // //                   {u.id !== user.id && ( // Can't delete yourself
// // //                     <button
// // //                       onClick={() => handleDelete(u.id)}
// // //                       className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50"
// // //                     >
// // //                       <Trash2 className="h-4 w-4 mr-1" />
// // //                       Delete
// // //                     </button>
// // //                   )}
// // //                 </div>
// // //               </div>
// // //             </div>
// // //           ))}
// // //         </div>
// // //       )}

// // //       {/* Stats Summary */}
// // //       <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
// // //         <div className="bg-purple-50 overflow-hidden shadow rounded-lg">
// // //           <div className="p-5">
// // //             <div className="flex items-center">
// // //               <div className="flex-shrink-0">
// // //                 <Shield className="h-6 w-6 text-purple-600" />
// // //               </div>
// // //               <div className="ml-5 w-0 flex-1">
// // //                 <dl>
// // //                   <dt className="text-sm font-medium text-gray-500 truncate">
// // //                     Admins
// // //                   </dt>
// // //                   <dd className="text-2xl font-semibold text-gray-900">
// // //                     {users.filter(u => u.role === 'admin').length}
// // //                   </dd>
// // //                 </dl>
// // //               </div>
// // //             </div>
// // //           </div>
// // //         </div>

// // //         <div className="bg-blue-50 overflow-hidden shadow rounded-lg">
// // //           <div className="p-5">
// // //             <div className="flex items-center">
// // //               <div className="flex-shrink-0">
// // //                 <User className="h-6 w-6 text-blue-600" />
// // //               </div>
// // //               <div className="ml-5 w-0 flex-1">
// // //                 <dl>
// // //                   <dt className="text-sm font-medium text-gray-500 truncate">
// // //                     Developers
// // //                   </dt>
// // //                   <dd className="text-2xl font-semibold text-gray-900">
// // //                     {users.filter(u => u.role === 'developer').length}
// // //                   </dd>
// // //                 </dl>
// // //               </div>
// // //             </div>
// // //           </div>
// // //         </div>

// // //         <div className="bg-green-50 overflow-hidden shadow rounded-lg">
// // //           <div className="p-5">
// // //             <div className="flex items-center">
// // //               <div className="flex-shrink-0">
// // //                 <User className="h-6 w-6 text-green-600" />
// // //               </div>
// // //               <div className="ml-5 w-0 flex-1">
// // //                 <dl>
// // //                   <dt className="text-sm font-medium text-gray-500 truncate">
// // //                     Testers
// // //                   </dt>
// // //                   <dd className="text-2xl font-semibold text-gray-900">
// // //                     {users.filter(u => u.role === 'tester').length}
// // //                   </dd>
// // //                 </dl>
// // //               </div>
// // //             </div>
// // //           </div>
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // };

// // // export default Users;



// // import React, { useState, useEffect } from 'react';
// // import { useAuth } from '../../contexts/AuthContext';
// // import { authAPI } from '../../services/api';
// // import { 
// //   Plus, Edit, Trash2, User, Mail, Shield, 
// //   Eye, EyeOff, Search, Filter, Users as UsersIcon
// // } from 'lucide-react';

// // const Users = () => {
// //   const { user } = useAuth();
// //   const [users, setUsers] = useState([]);
// //   const [loading, setLoading] = useState(true);
// //   const [showForm, setShowForm] = useState(false);
// //   const [editingUser, setEditingUser] = useState(null);
// //   const [searchTerm, setSearchTerm] = useState('');
// //   const [filterRole, setFilterRole] = useState('all');
// //   const [formData, setFormData] = useState({
// //     name: '',
// //     email: '',
// //     password: '',
// //     role: 'developer',
// //     team_name: ''
// //   });
// //   const [showPassword, setShowPassword] = useState(false);
// //   const [error, setError] = useState('');
// //   const [formLoading, setFormLoading] = useState(false);

// //   useEffect(() => {
// //     fetchUsers();
// //   }, []);

// //   const fetchUsers = async () => {
// //     try {
// //       setLoading(true);
// //       const response = await authAPI.getUsers();
// //       setUsers(response.data);
// //     } catch (error) {
// //       console.error('Error fetching users:', error);
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const handleCreateEdit = () => {
// //     fetchUsers();
// //     setShowForm(false);
// //     setEditingUser(null);
// //     setFormData({ name: '', email: '', password: '', role: 'developer', team_name: '' });
// //     setError('');
// //   };

// //   const handleEdit = (user) => {
// //     setEditingUser(user);
// //     setFormData({
// //       name: user.name,
// //       email: user.email,
// //       password: '',
// //       role: user.role,
// //       team_name: user.team_name || ''
// //     });
// //     setShowForm(true);
// //   };

// //   const handleDelete = async (userId) => {
// //     if (!window.confirm('Are you sure you want to delete this user?')) return;

// //     try {
// //       await authAPI.delete(userId);
// //       fetchUsers();
// //     } catch (error) {
// //       console.error('Error deleting user:', error);
// //       alert('Failed to delete user');
// //     }
// //   };

// //   const handleSubmit = async (e) => {
// //     e.preventDefault();
// //     setError('');

// //     // Validation
// //     if (!formData.name.trim()) {
// //       setError('Name is required');
// //       return;
// //     }
// //     if (!formData.email.trim()) {
// //       setError('Email is required');
// //       return;
// //     }
// //     if (!editingUser && !formData.password) {
// //       setError('Password is required for new users');
// //       return;
// //     }

// //     setFormLoading(true);
// //     try {
// //       if (editingUser) {
// //         // Update user
// //         const updateData = {
// //           name: formData.name,
// //           email: formData.email,
// //           role: formData.role,
// //           team_name: formData.team_name.trim() || null
// //         };
// //         if (formData.password) {
// //           updateData.password = formData.password;
// //         }
// //         await authAPI.update(editingUser.id, updateData);
// //       } else {
// //         // Create new user
// //         const createData = {
// //           ...formData,
// //           team_name: formData.team_name.trim() || null
// //         };
// //         await authAPI.register(createData);
// //       }
// //       handleCreateEdit();
// //     } catch (error) {
// //       console.error('Error saving user:', error);
// //       setError(error.response?.data?.detail || 'Failed to save user');
// //     } finally {
// //       setFormLoading(false);
// //     }
// //   };

// //   const handleChange = (e) => {
// //     const { name, value } = e.target;
// //     setFormData(prev => ({
// //       ...prev,
// //       [name]: value
// //     }));
// //   };

// //   const getRoleBadgeColor = (role) => {
// //     switch(role) {
// //       case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
// //       case 'developer': return 'bg-blue-100 text-blue-800 border-blue-200';
// //       case 'tester': return 'bg-green-100 text-green-800 border-green-200';
// //       case 'scrum_master': return 'bg-orange-100 text-orange-800 border-orange-200';
// //       case 'product_owner': return 'bg-pink-100 text-pink-800 border-pink-200';
// //       case 'client': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
// //       default: return 'bg-gray-100 text-gray-800 border-gray-200';
// //     }
// //   };

// //   const getRoleIcon = (role) => {
// //     switch(role) {
// //       case 'admin': return '👑';
// //       case 'developer': return '💻';
// //       case 'tester': return '🧪';
// //       case 'scrum_master': return '📊';
// //       case 'product_owner': return '📌';
// //       case 'client': return '🤝';
// //       default: return '👤';
// //     }
// //   };

// //   // Filter users
// //   const filteredUsers = users.filter(u => {
// //     const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //                           u.email.toLowerCase().includes(searchTerm.toLowerCase());
// //     const matchesRole = filterRole === 'all' || u.role === filterRole;
// //     return matchesSearch && matchesRole;
// //   });

// //   // Group users by team - only if they have team_name
// //   const groupedUsers = () => {
// //     const groups = {};
// //     const usersWithTeams = [];
// //     const usersWithoutTeams = [];

// //     filteredUsers.forEach(u => {
// //       if (u.team_name && u.team_name.trim()) {
// //         usersWithTeams.push(u);
// //         if (!groups[u.team_name]) {
// //           groups[u.team_name] = [];
// //         }
// //         groups[u.team_name].push(u);
// //       } else {
// //         usersWithoutTeams.push(u);
// //       }
// //     });

// //     return { groups, usersWithoutTeams, hasTeams: Object.keys(groups).length > 0 };
// //   };

// //   const isAdmin = user?.role === 'admin' || user?.role === 'scrum_master';

// //   if (!isAdmin) {
// //     return (
// //       <div className="text-center py-12">
// //         <Shield className="mx-auto h-12 w-12 text-gray-400" />
// //         <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
// //         <p className="mt-1 text-sm text-gray-500">
// //           You don't have permission to view this page.
// //         </p>
// //       </div>
// //     );
// //   }

// //   if (loading) {
// //     return (
// //       <div className="flex justify-center items-center h-64">
// //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
// //       </div>
// //     );
// //   }

// //   const { groups, usersWithoutTeams, hasTeams } = groupedUsers();

// //   return (
// //     <div>
// //       {/* Header */}
// //       <div className="mb-6">
// //         <div className="flex justify-between items-center">
// //           <div>
// //             <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
// //             <p className="mt-1 text-sm text-gray-500">
// //               Manage user accounts and permissions ({filteredUsers.length} users)
// //             </p>
// //           </div>
// //           <button
// //             onClick={() => setShowForm(true)}
// //             className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
// //           >
// //             <Plus className="h-4 w-4 mr-2" />
// //             Add User
// //           </button>
// //         </div>

// //         {/* Search and Filter */}
// //         <div className="mt-4 flex flex-col sm:flex-row gap-3">
// //           <div className="relative flex-1">
// //             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
// //             <input
// //               type="text"
// //               placeholder="Search users by name or email..."
// //               value={searchTerm}
// //               onChange={(e) => setSearchTerm(e.target.value)}
// //               className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //             />
// //           </div>
// //           <select
// //             value={filterRole}
// //             onChange={(e) => setFilterRole(e.target.value)}
// //             className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //           >
// //             <option value="all">All Roles</option>
// //             <option value="admin">Admin</option>
// //             <option value="developer">Developer</option>
// //             <option value="tester">Tester</option>
// //             <option value="scrum_master">Scrum Master</option>
// //             <option value="product_owner">Product Owner</option>
// //             <option value="client">Client</option>
// //           </select>
// //         </div>
// //       </div>

// //       {/* User Form Modal */}
// //       {showForm && (
// //         <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
// //           <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
// //             <form onSubmit={handleSubmit} className="space-y-4">
// //               <div className="flex justify-between items-center mb-4">
// //                 <h2 className="text-2xl font-bold text-gray-900">
// //                   {editingUser ? 'Edit User' : 'Add New User'}
// //                 </h2>
// //               </div>

// //               {error && (
// //                 <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
// //                   {error}
// //                 </div>
// //               )}

// //               {/* Name */}
// //               <div>
// //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// //                   Full Name *
// //                 </label>
// //                 <input
// //                   type="text"
// //                   name="name"
// //                   value={formData.name}
// //                   onChange={handleChange}
// //                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //                   placeholder="John Doe"
// //                   required
// //                 />
// //               </div>

// //               {/* Email */}
// //               <div>
// //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// //                   Email *
// //                 </label>
// //                 <input
// //                   type="email"
// //                   name="email"
// //                   value={formData.email}
// //                   onChange={handleChange}
// //                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //                   placeholder="john@example.com"
// //                   required
// //                 />
// //               </div>

// //               {/* Password */}
// //               <div>
// //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// //                   Password {editingUser && '(leave blank to keep current)'}
// //                 </label>
// //                 <div className="relative">
// //                   <input
// //                     type={showPassword ? 'text' : 'password'}
// //                     name="password"
// //                     value={formData.password}
// //                     onChange={handleChange}
// //                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //                     placeholder={editingUser ? 'Leave blank to keep current' : 'Enter password'}
// //                   />
// //                   <button
// //                     type="button"
// //                     onClick={() => setShowPassword(!showPassword)}
// //                     className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
// //                   >
// //                     {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
// //                   </button>
// //                 </div>
// //               </div>

// //               {/* Role */}
// //               <div>
// //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// //                   Role *
// //                 </label>
// //                 <select
// //                   name="role"
// //                   value={formData.role}
// //                   onChange={handleChange}
// //                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //                   required
// //                 >
// //                   <option value="developer">Developer</option>
// //                   <option value="tester">Tester</option>
// //                   <option value="admin">Admin</option>
// //                   <option value="scrum_master">Scrum Master</option>
// //                   <option value="product_owner">Product Owner</option>
// //                   <option value="client">Client</option>
// //                 </select>

// //                 {/* Role Descriptions */}
// //                 <p className="mt-1 text-xs text-gray-500">
// //                   {formData.role === 'admin' && '👑 Full system access'}
// //                   {formData.role === 'developer' && '💻 Can work on tasks'}
// //                   {formData.role === 'tester' && '🧪 Can test and report bugs'}
// //                   {formData.role === 'scrum_master' && '📊 Manages sprints, tasks, and workflow'}
// //                   {formData.role === 'product_owner' && '📌 Manages product backlog & prioritization'}
// //                   {formData.role === 'client' && '🤝 Read-only access to view project progress'}
// //                 </p>
// //               </div>

// //               {/* Team Name (Optional - Simple Text Input) */}
// //               <div>
// //                 <label className="block text-sm font-medium text-gray-700 mb-1">
// //                   Team Name (Optional)
// //                 </label>
// //                 <input
// //                   type="text"
// //                   name="team_name"
// //                   value={formData.team_name}
// //                   onChange={handleChange}
// //                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
// //                   placeholder="e.g., Backend Team, Frontend Team"
// //                 />
// //                 <p className="mt-1 text-xs text-gray-500">
// //                   Enter a team name to group users together
// //                 </p>
// //               </div>

// //               {/* Actions */}
// //               <div className="flex justify-end space-x-3 pt-4 border-t">
// //                 <button
// //                   type="button"
// //                   onClick={() => {
// //                     setShowForm(false);
// //                     setEditingUser(null);
// //                     setFormData({ name: '', email: '', password: '', role: 'developer', team_name: '' });
// //                     setError('');
// //                   }}
// //                   className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
// //                   disabled={formLoading}
// //                 >
// //                   Cancel
// //                 </button>
// //                 <button
// //                   type="submit"
// //                   className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
// //                   disabled={formLoading}
// //                 >
// //                   {formLoading ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
// //                 </button>
// //               </div>
// //             </form>
// //           </div>
// //         </div>
// //       )}

// //       {/* Users List */}
// //       {filteredUsers.length === 0 ? (
// //         <div className="text-center py-12 bg-white rounded-lg shadow">
// //           <User className="mx-auto h-12 w-12 text-gray-400" />
// //           <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
// //           <p className="mt-1 text-sm text-gray-500">
// //             {searchTerm || filterRole !== 'all'
// //               ? 'Try adjusting your search or filter'
// //               : 'Get started by creating a new user'
// //             }
// //           </p>
// //         </div>
// //       ) : (
// //         <div className="space-y-8">
// //           {/* Users with Teams - Grouped */}
// //           {hasTeams && Object.entries(groups).map(([teamName, teamUsers]) => (
// //             <div key={teamName}>
// //               <div className="mb-4 flex items-center">
// //                 <UsersIcon className="h-5 w-5 text-indigo-600 mr-2" />
// //                 <h2 className="text-xl font-semibold text-gray-900">
// //                   {teamName}
// //                 </h2>
// //                 <span className="ml-2 px-2.5 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-800 rounded-full">
// //                   {teamUsers.length} {teamUsers.length === 1 ? 'member' : 'members'}
// //                 </span>
// //               </div>

// //               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
// //                 {teamUsers.map((u) => (
// //                   <div
// //                     key={u.id}
// //                     className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow border-l-4 border-indigo-500"
// //                   >
// //                     <div className="p-6">
// //                       {/* User Icon and Role Badge */}
// //                       <div className="flex items-start justify-between mb-4">
// //                         <div className="flex items-center space-x-3">
// //                           <div className="flex-shrink-0">
// //                             <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-2xl">
// //                               {getRoleIcon(u.role)}
// //                             </div>
// //                           </div>
// //                           <div>
// //                             <h3 className="text-lg font-semibold text-gray-900">{u.name}</h3>
// //                             <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleBadgeColor(u.role)}`}>
// //                               {u.role.replace('_', ' ').toUpperCase()}
// //                             </span>
// //                           </div>
// //                         </div>
// //                       </div>

// //                       {/* Email */}
// //                       <div className="mb-4">
// //                         <div className="flex items-center text-sm text-gray-500">
// //                           <Mail className="h-4 w-4 mr-2" />
// //                           <span className="truncate">{u.email}</span>
// //                         </div>
// //                       </div>

// //                       {/* Actions */}
// //                       <div className="flex space-x-2 pt-4 border-t border-gray-200">
// //                         <button
// //                           onClick={() => handleEdit(u)}
// //                           className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
// //                         >
// //                           <Edit className="h-4 w-4 mr-1" />
// //                           Edit
// //                         </button>
// //                         {u.id !== user.id && (
// //                           <button
// //                             onClick={() => handleDelete(u.id)}
// //                             className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50"
// //                           >
// //                             <Trash2 className="h-4 w-4 mr-1" />
// //                             Delete
// //                           </button>
// //                         )}
// //                       </div>
// //                     </div>
// //                   </div>
// //                 ))}
// //               </div>
// //             </div>
// //           ))}

// //           {/* Users without Teams - Regular Display */}
// //           {usersWithoutTeams.length > 0 && (
// //             <div>
// //               {hasTeams && (
// //                 <div className="mb-4">
// //                   <h2 className="text-xl font-semibold text-gray-900">
// //                     Other Users
// //                   </h2>
// //                   <p className="text-sm text-gray-500">Users not assigned to any team</p>
// //                 </div>
// //               )}

// //               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
// //                 {usersWithoutTeams.map((u) => (
// //                   <div
// //                     key={u.id}
// //                     className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
// //                   >
// //                     <div className="p-6">
// //                       {/* User Icon and Role Badge */}
// //                       <div className="flex items-start justify-between mb-4">
// //                         <div className="flex items-center space-x-3">
// //                           <div className="flex-shrink-0">
// //                             <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-2xl">
// //                               {getRoleIcon(u.role)}
// //                             </div>
// //                           </div>
// //                           <div>
// //                             <h3 className="text-lg font-semibold text-gray-900">{u.name}</h3>
// //                             <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleBadgeColor(u.role)}`}>
// //                               {u.role.replace('_', ' ').toUpperCase()}
// //                             </span>
// //                           </div>
// //                         </div>
// //                       </div>

// //                       {/* Email */}
// //                       <div className="mb-4">
// //                         <div className="flex items-center text-sm text-gray-500">
// //                           <Mail className="h-4 w-4 mr-2" />
// //                           <span className="truncate">{u.email}</span>
// //                         </div>
// //                       </div>

// //                       {/* Actions */}
// //                       <div className="flex space-x-2 pt-4 border-t border-gray-200">
// //                         <button
// //                           onClick={() => handleEdit(u)}
// //                           className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
// //                         >
// //                           <Edit className="h-4 w-4 mr-1" />
// //                           Edit
// //                         </button>
// //                         {u.id !== user.id && (
// //                           <button
// //                             onClick={() => handleDelete(u.id)}
// //                             className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50"
// //                           >
// //                             <Trash2 className="h-4 w-4 mr-1" />
// //                             Delete
// //                           </button>
// //                         )}
// //                       </div>
// //                     </div>
// //                   </div>
// //                 ))}
// //               </div>
// //             </div>
// //           )}
// //         </div>
// //       )}

// //       {/* Stats Summary */}
// //       <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
// //         <div className="bg-purple-50 overflow-hidden shadow rounded-lg">
// //           <div className="p-5">
// //             <div className="flex items-center">
// //               <div className="flex-shrink-0">
// //                 <Shield className="h-6 w-6 text-purple-600" />
// //               </div>
// //               <div className="ml-5 w-0 flex-1">
// //                 <dl>
// //                   <dt className="text-sm font-medium text-gray-500 truncate">
// //                     Admins
// //                   </dt>
// //                   <dd className="text-2xl font-semibold text-gray-900">
// //                     {users.filter(u => u.role === 'admin').length}
// //                   </dd>
// //                 </dl>
// //               </div>
// //             </div>
// //           </div>
// //         </div>

// //         <div className="bg-blue-50 overflow-hidden shadow rounded-lg">
// //           <div className="p-5">
// //             <div className="flex items-center">
// //               <div className="flex-shrink-0">
// //                 <User className="h-6 w-6 text-blue-600" />
// //               </div>
// //               <div className="ml-5 w-0 flex-1">
// //                 <dl>
// //                   <dt className="text-sm font-medium text-gray-500 truncate">
// //                     Developers
// //                   </dt>
// //                   <dd className="text-2xl font-semibold text-gray-900">
// //                     {users.filter(u => u.role === 'developer').length}
// //                   </dd>
// //                 </dl>
// //               </div>
// //             </div>
// //           </div>
// //         </div>

// //         <div className="bg-green-50 overflow-hidden shadow rounded-lg">
// //           <div className="p-5">
// //             <div className="flex items-center">
// //               <div className="flex-shrink-0">
// //                 <User className="h-6 w-6 text-green-600" />
// //               </div>
// //               <div className="ml-5 w-0 flex-1">
// //                 <dl>
// //                   <dt className="text-sm font-medium text-gray-500 truncate">
// //                     Testers
// //                   </dt>
// //                   <dd className="text-2xl font-semibold text-gray-900">
// //                     {users.filter(u => u.role === 'tester').length}
// //                   </dd>
// //                 </dl>
// //               </div>
// //             </div>
// //           </div>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // export default Users;



// import React, { useState, useEffect } from 'react';
// import { useAuth } from '../../contexts/AuthContext';
// import { authAPI } from '../../services/api';
// import { 
//   Plus, Edit, Trash2, User, Mail, Shield, 
//   Eye, EyeOff, Search, Filter, Users as UsersIcon,
//   Crown, Briefcase
// } from 'lucide-react';

// const Users = () => {
//   const { user } = useAuth();
//   const [users, setUsers] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [showForm, setShowForm] = useState(false);
//   const [editingUser, setEditingUser] = useState(null);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [filterRole, setFilterRole] = useState('all');
//   const [formData, setFormData] = useState({
//     name: '',
//     email: '',
//     password: '',
//     role: 'developer',
//     team_name: ''
//   });
//   const [showPassword, setShowPassword] = useState(false);
//   const [error, setError] = useState('');
//   const [formLoading, setFormLoading] = useState(false);

//   useEffect(() => {
//     fetchUsers();
//   }, []);

//   const fetchUsers = async () => {
//     try {
//       setLoading(true);
//       const response = await authAPI.getUsers();
//       setUsers(response.data);
//     } catch (error) {
//       console.error('Error fetching users:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleCreateEdit = () => {
//     fetchUsers();
//     setShowForm(false);
//     setEditingUser(null);
//     setFormData({ name: '', email: '', password: '', role: 'developer', team_name: '' });
//     setError('');
//   };

//   const handleEdit = (user) => {
//     setEditingUser(user);
//     setFormData({
//       name: user.name,
//       email: user.email,
//       password: '',
//       role: user.role,
//       team_name: user.team_name || ''
//     });
//     setShowForm(true);
//   };

//   const handleDelete = async (userId) => {
//     if (!window.confirm('Are you sure you want to delete this user?')) return;

//     try {
//       await authAPI.delete(userId);
//       fetchUsers();
//     } catch (error) {
//       console.error('Error deleting user:', error);
//       alert('Failed to delete user');
//     }
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');

//     // Validation
//     if (!formData.name.trim()) {
//       setError('Name is required');
//       return;
//     }
//     if (!formData.email.trim()) {
//       setError('Email is required');
//       return;
//     }
//     if (!editingUser && !formData.password) {
//       setError('Password is required for new users');
//       return;
//     }

//     setFormLoading(true);
//     try {
//       if (editingUser) {
//         // Update user
//         const updateData = {
//           name: formData.name,
//           email: formData.email,
//           role: formData.role,
//           team_name: formData.team_name.trim() || null
//         };
//         if (formData.password) {
//           updateData.password = formData.password;
//         }
//         await authAPI.update(editingUser.id, updateData);
//       } else {
//         // Create new user
//         const createData = {
//           ...formData,
//           team_name: formData.team_name.trim() || null
//         };
//         await authAPI.register(createData);
//       }
//       handleCreateEdit();
//     } catch (error) {
//       console.error('Error saving user:', error);
//       setError(error.response?.data?.detail || 'Failed to save user');
//     } finally {
//       setFormLoading(false);
//     }
//   };

//   const handleChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value
//     }));
//   };

//   const getRoleBadgeColor = (role) => {
//     switch(role) {
//       case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
//       case 'scrum_master': return 'bg-orange-100 text-orange-800 border-orange-200';
//       case 'product_owner': return 'bg-pink-100 text-pink-800 border-pink-200';
//       case 'developer': return 'bg-blue-100 text-blue-800 border-blue-200';
//       case 'tester': return 'bg-green-100 text-green-800 border-green-200';
//       case 'client': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
//       default: return 'bg-gray-100 text-gray-800 border-gray-200';
//     }
//   };

//   const getRoleIcon = (role) => {
//     switch(role) {
//       case 'admin': return '👑';
//       case 'scrum_master': return '📊';
//       case 'product_owner': return '📌';
//       case 'developer': return '💻';
//       case 'tester': return '🧪';
//       case 'client': return '🤝';
//       default: return '👤';
//     }
//   };

//   // Filter users
//   const filteredUsers = users.filter(u => {
//     const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//                           u.email.toLowerCase().includes(searchTerm.toLowerCase());
//     const matchesRole = filterRole === 'all' || u.role === filterRole;
//     return matchesSearch && matchesRole;
//   });

//   // Organize users hierarchically
//   const organizeUsers = () => {
//     const management = []; // Admin, Scrum Master, Product Owner
//     const teamGroups = {}; // Users with team_name
//     const others = []; // Others without team

//     filteredUsers.forEach(u => {
//       // Management roles (top level)
//       if (['admin', 'client', 'scrum_master', 'product_owner'].includes(u.role)) {
//         management.push(u);
//       }
//       // Users with teams (middle level)
//       else if (u.team_name && u.team_name.trim()) {
//         if (!teamGroups[u.team_name]) {
//           teamGroups[u.team_name] = [];
//         }
//         teamGroups[u.team_name].push(u);
//       }
//       // Others (bottom level)
//       else {
//         others.push(u);
//       }
//     });

//     return { management, teamGroups, others };
//   };

//   const isAdmin = user?.role === 'admin' || user?.role === 'scrum_master';

//   if (!isAdmin) {
//     return (
//       <div className="text-center py-12">
//         <Shield className="mx-auto h-12 w-12 text-gray-400" />
//         <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
//         <p className="mt-1 text-sm text-gray-500">
//           You don't have permission to view this page.
//         </p>
//       </div>
//     );
//   }

//   if (loading) {
//     return (
//       <div className="flex justify-center items-center h-64">
//         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
//       </div>
//     );
//   }

//   const { management, teamGroups, others } = organizeUsers();

//   const renderUserCard = (u, borderColor = 'border-gray-200') => (
//     <div
//       key={u.id}
//       className={`bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow border-l-4 ${borderColor}`}
//     >
//       <div className="p-6">
//         {/* User Icon and Role Badge */}
//         <div className="flex items-start justify-between mb-4">
//           <div className="flex items-center space-x-3">
//             <div className="flex-shrink-0">
//               <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-2xl">
//                 {getRoleIcon(u.role)}
//               </div>
//             </div>
//             <div>
//               <h3 className="text-lg font-semibold text-gray-900">{u.name}</h3>
//               <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleBadgeColor(u.role)}`}>
//                 {u.role.replace('_', ' ').toUpperCase()}
//               </span>
//             </div>
//           </div>
//         </div>

//         {/* Email */}
//         <div className="mb-4">
//           <div className="flex items-center text-sm text-gray-500">
//             <Mail className="h-4 w-4 mr-2" />
//             <span className="truncate">{u.email}</span>
//           </div>
//         </div>

//         {/* Actions */}
//         <div className="flex space-x-2 pt-4 border-t border-gray-200">
//           <button
//             onClick={() => handleEdit(u)}
//             className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
//           >
//             <Edit className="h-4 w-4 mr-1" />
//             Edit
//           </button>
//           {u.id !== user.id && (
//             <button
//               onClick={() => handleDelete(u.id)}
//               className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50"
//             >
//               <Trash2 className="h-4 w-4 mr-1" />
//               Delete
//             </button>
//           )}
//         </div>
//       </div>
//     </div>
//   );

//   return (
//     <div>
//       {/* Header */}
//       <div className="mb-6">
//         <div className="flex justify-between items-center">
//           <div>
//             <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
//             <p className="mt-1 text-sm text-gray-500">
//               Manage user accounts and permissions ({filteredUsers.length} users)
//             </p>
//           </div>
//           <button
//             onClick={() => setShowForm(true)}
//             className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
//           >
//             <Plus className="h-4 w-4 mr-2" />
//             Add User
//           </button>
//         </div>

//         {/* Search and Filter */}
//         <div className="mt-4 flex flex-col sm:flex-row gap-3">
//           <div className="relative flex-1">
//             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
//             <input
//               type="text"
//               placeholder="Search users by name or email..."
//               value={searchTerm}
//               onChange={(e) => setSearchTerm(e.target.value)}
//               className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//             />
//           </div>
//           <select
//             value={filterRole}
//             onChange={(e) => setFilterRole(e.target.value)}
//             className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//           >
//             <option value="all">All Roles</option>
//             <option value="admin">Admin</option>
//             <option value="scrum_master">Scrum Master</option>
//             <option value="product_owner">Product Owner</option>
//             <option value="developer">Developer</option>
//             <option value="tester">Tester</option>
//             <option value="client">Client</option>
//           </select>
//         </div>
//       </div>

//       {/* User Form Modal */}
//       {showForm && (
//         <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
//           <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
//             <form onSubmit={handleSubmit} className="space-y-4">
//               <div className="flex justify-between items-center mb-4">
//                 <h2 className="text-2xl font-bold text-gray-900">
//                   {editingUser ? 'Edit User' : 'Add New User'}
//                 </h2>
//               </div>

//               {error && (
//                 <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
//                   {error}
//                 </div>
//               )}

//               {/* Name */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Full Name *
//                 </label>
//                 <input
//                   type="text"
//                   name="name"
//                   value={formData.name}
//                   onChange={handleChange}
//                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//                   placeholder="John Doe"
//                   required
//                 />
//               </div>

//               {/* Email */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Email *
//                 </label>
//                 <input
//                   type="email"
//                   name="email"
//                   value={formData.email}
//                   onChange={handleChange}
//                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//                   placeholder="john@example.com"
//                   required
//                 />
//               </div>

//               {/* Password */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Password {editingUser && '(leave blank to keep current)'}
//                 </label>
//                 <div className="relative">
//                   <input
//                     type={showPassword ? 'text' : 'password'}
//                     name="password"
//                     value={formData.password}
//                     onChange={handleChange}
//                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//                     placeholder={editingUser ? 'Leave blank to keep current' : 'Enter password'}
//                   />
//                   <button
//                     type="button"
//                     onClick={() => setShowPassword(!showPassword)}
//                     className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
//                   >
//                     {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
//                   </button>
//                 </div>
//               </div>

//               {/* Role */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Role *
//                 </label>
//                 <select
//                   name="role"
//                   value={formData.role}
//                   onChange={handleChange}
//                   className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//                   required
//                 >
//                   <option value="developer">Developer</option>
//                   <option value="tester">Tester</option>
//                   <option value="admin">Admin</option>
//                   <option value="scrum_master">Scrum Master</option>
//                   <option value="product_owner">Product Owner</option>
//                   <option value="client">Client</option>
//                 </select>

//                 {/* Role Descriptions */}
//                 <p className="mt-1 text-xs text-gray-500">
//                   {formData.role === 'admin' && '👑 Full system access'}
//                   {formData.role === 'developer' && '💻 Can work on tasks'}
//                   {formData.role === 'tester' && '🧪 Can test and report bugs'}
//                   {formData.role === 'scrum_master' && '📊 Manages sprints, tasks, and workflow'}
//                   {formData.role === 'product_owner' && '📌 Manages product backlog & prioritization'}
//                   {formData.role === 'client' && '🤝 Read-only access to view project progress'}
//                 </p>
//               </div>

//               {/* Team Name (Optional - Only show for non-management roles) */}
//               {!['admin','client', 'scrum_master', 'product_owner'].includes(formData.role) && (
//                 <div>
//                   <label className="block text-sm font-medium text-gray-700 mb-1">
//                     Team Name (Optional)
//                   </label>
//                   <input
//                     type="text"
//                     name="team_name"
//                     value={formData.team_name}
//                     onChange={handleChange}
//                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
//                     placeholder="e.g., Backend Team, Frontend Team"
//                   />
//                   <p className="mt-1 text-xs text-gray-500">
//                     Enter a team name to group users together
//                   </p>
//                 </div>
//               )}

//               {/* Actions */}
//               <div className="flex justify-end space-x-3 pt-4 border-t">
//                 <button
//                   type="button"
//                   onClick={() => {
//                     setShowForm(false);
//                     setEditingUser(null);
//                     setFormData({ name: '', email: '', password: '', role: 'developer', team_name: '' });
//                     setError('');
//                   }}
//                   className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
//                   disabled={formLoading}
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   type="submit"
//                   className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
//                   disabled={formLoading}
//                 >
//                   {formLoading ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//       {/* Users List */}
//       {filteredUsers.length === 0 ? (
//         <div className="text-center py-12 bg-white rounded-lg shadow">
//           <User className="mx-auto h-12 w-12 text-gray-400" />
//           <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
//           <p className="mt-1 text-sm text-gray-500">
//             {searchTerm || filterRole !== 'all'
//               ? 'Try adjusting your search or filter'
//               : 'Get started by creating a new user'
//             }
//           </p>
//         </div>
//       ) : (
//         <div className="space-y-8">
//           {/* LEVEL 1: Management (Admin, Scrum Master, Product Owner) */}
//           {management.length > 0 && (
//             <div>
//               <div className="mb-4 flex items-center">
//                 <Crown className="h-6 w-6 text-purple-600 mr-2" />
//                 <h2 className="text-2xl font-bold text-gray-900">
//                   Management
//                 </h2>
//                 <span className="ml-3 px-3 py-1 text-sm font-medium bg-purple-100 text-purple-800 rounded-full">
//                   {management.length} {management.length === 1 ? 'member' : 'members'}
//                 </span>
//               </div>
//               <p className="text-sm text-gray-600 mb-4">
//                 Admins, Scrum Masters, and Product Owners with full project oversight
//               </p>

//               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
//                 {management.map((u) => renderUserCard(u, 'border-purple-500'))}
//               </div>
//             </div>
//           )}

//           {/* LEVEL 2: Team Members (Grouped by Team) */}
//           {Object.keys(teamGroups).length > 0 && (
//             <div>
//               <div className="mb-6 flex items-center">
//                 <UsersIcon className="h-6 w-6 text-indigo-600 mr-2" />
//                 <h2 className="text-2xl font-bold text-gray-900">
//                   Team Members
//                 </h2>
//                 <span className="ml-3 px-3 py-1 text-sm font-medium bg-indigo-100 text-indigo-800 rounded-full">
//                   {Object.values(teamGroups).flat().length} members in {Object.keys(teamGroups).length} {Object.keys(teamGroups).length === 1 ? 'team' : 'teams'}
//                 </span>
//               </div>

//               <div className="space-y-6">
//                 {Object.entries(teamGroups).map(([teamName, teamUsers]) => (
//                   <div key={teamName} className="bg-gray-50 rounded-lg p-4">
//                     <div className="mb-4 flex items-center">
//                       <Briefcase className="h-5 w-5 text-indigo-600 mr-2" />
//                       <h3 className="text-lg font-semibold text-gray-900">
//                         {teamName}
//                       </h3>
//                       <span className="ml-2 px-2.5 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-800 rounded-full">
//                         {teamUsers.length} {teamUsers.length === 1 ? 'member' : 'members'}
//                       </span>
//                     </div>

//                     <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
//                       {teamUsers.map((u) => renderUserCard(u, 'border-indigo-500'))}
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           )}

//           {/* LEVEL 3: Other Users (No Team) */}
//           {others.length > 0 && (
//             <div>
//               <div className="mb-4 flex items-center">
//                 <User className="h-6 w-6 text-gray-600 mr-2" />
//                 <h2 className="text-2xl font-bold text-gray-900">
//                   Other Users
//                 </h2>
//                 <span className="ml-3 px-3 py-1 text-sm font-medium bg-gray-100 text-gray-800 rounded-full">
//                   {others.length} {others.length === 1 ? 'user' : 'users'}
//                 </span>
//               </div>
//               <p className="text-sm text-gray-600 mb-4">
//                 Users not assigned to any team
//               </p>

//               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
//                 {others.map((u) => renderUserCard(u, 'border-gray-300'))}
//               </div>
//             </div>
//           )}
//         </div>
//       )}

//       {/* Stats Summary */}
//       <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
//         <div className="bg-purple-50 overflow-hidden shadow rounded-lg">
//           <div className="p-5">
//             <div className="flex items-center">
//               <div className="flex-shrink-0">
//                 <Crown className="h-6 w-6 text-purple-600" />
//               </div>
//               <div className="ml-5 w-0 flex-1">
//                 <dl>
//                   <dt className="text-sm font-medium text-gray-500 truncate">
//                     Management
//                   </dt>
//                   <dd className="text-2xl font-semibold text-gray-900">
//                     {users.filter(u => ['admin', 'client', 'scrum_master', 'product_owner'].includes(u.role)).length}
//                   </dd>
//                 </dl>
//               </div>
//             </div>
//           </div>
//         </div>

//         <div className="bg-blue-50 overflow-hidden shadow rounded-lg">
//           <div className="p-5">
//             <div className="flex items-center">
//               <div className="flex-shrink-0">
//                 <User className="h-6 w-6 text-blue-600" />
//               </div>
//               <div className="ml-5 w-0 flex-1">
//                 <dl>
//                   <dt className="text-sm font-medium text-gray-500 truncate">
//                     Developers
//                   </dt>
//                   <dd className="text-2xl font-semibold text-gray-900">
//                     {users.filter(u => u.role === 'developer').length}
//                   </dd>
//                 </dl>
//               </div>
//             </div>
//           </div>
//         </div>

//         <div className="bg-green-50 overflow-hidden shadow rounded-lg">
//           <div className="p-5">
//             <div className="flex items-center">
//               <div className="flex-shrink-0">
//                 <User className="h-6 w-6 text-green-600" />
//               </div>
//               <div className="ml-5 w-0 flex-1">
//                 <dl>
//                   <dt className="text-sm font-medium text-gray-500 truncate">
//                     Testers
//                   </dt>
//                   <dd className="text-2xl font-semibold text-gray-900">
//                     {users.filter(u => u.role === 'tester').length}
//                   </dd>
//                 </dl>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Users;


import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { authAPI } from '../../services/api';
import {
  Plus, Edit, Trash2, User, Mail, Shield,
  Eye, EyeOff, Search, Filter, Users as UsersIcon,
  Crown, Briefcase
} from 'lucide-react';

const Users = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'developer',
    team_name: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await authAPI.getUsers();
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEdit = () => {
    fetchUsers();
    setShowForm(false);
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: 'developer', team_name: '' });
    setError('');
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      team_name: user.team_name || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      await authAPI.delete(userId);
      fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Failed to delete user');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.name.trim()) {
      setError('Name is required');
      return;
    }
    if (!formData.email.trim()) {
      setError('Email is required');
      return;
    }

    setFormLoading(true);
    try {
      if (editingUser) {
        // Update user
        const updateData = {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          team_name: formData.team_name.trim() || null
        };
        if (formData.password) {
          updateData.password = formData.password;
        }
        await authAPI.update(editingUser.id, updateData);
      } else {
        // Create new user - password will be auto-generated on backend
        const createData = {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          team_name: formData.team_name.trim() || null
        };
        await authAPI.register(createData);
      }
      handleCreateEdit();
    } catch (error) {
      console.error('Error saving user:', error);
      setError(error.response?.data?.detail || 'Failed to save user');
    } finally {
      setFormLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'scrum_master': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'product_owner': return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'developer': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'tester': return 'bg-green-100 text-green-800 border-green-200';
      case 'client': return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return '👑';
      case 'scrum_master': return '📊';
      case 'product_owner': return '📌';
      case 'developer': return '💻';
      case 'tester': return '🧪';
      case 'client': return '🤝';
      default: return '👤';
    }
  };

  // Filter users
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || u.role === filterRole;
    return matchesSearch && matchesRole;
  });

  // Organize users hierarchically
  const organizeUsers = () => {
    const management = []; // Admin, Scrum Master, Product Owner
    const teamGroups = {}; // Users with team_name
    const others = []; // Others without team

    filteredUsers.forEach(u => {
      // Management roles (top level)
      if (['admin', 'client', 'scrum_master', 'product_owner'].includes(u.role)) {
        management.push(u);
      }
      // Users with teams (middle level)
      else if (u.team_name && u.team_name.trim()) {
        if (!teamGroups[u.team_name]) {
          teamGroups[u.team_name] = [];
        }
        teamGroups[u.team_name].push(u);
      }
      // Others (bottom level)
      else {
        others.push(u);
      }
    });

    return { management, teamGroups, others };
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'scrum_master';

  if (!isAdmin) {
    return (
      <div className="text-center py-12">
        <Shield className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
        <p className="mt-1 text-sm text-gray-500">
          You don't have permission to view this page.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const { management, teamGroups, others } = organizeUsers();

  const renderUserCard = (u, borderColor = 'border-gray-200') => (
    <div
      key={u.id}
      className={`bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow border-l-4 ${borderColor}`}
    >
      <div className="p-6">
        {/* User Icon and Role Badge */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-2xl">
                {getRoleIcon(u.role)}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{u.name}</h3>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleBadgeColor(u.role)}`}>
                {u.role.replace('_', ' ').toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Email */}
        <div className="mb-4">
          <div className="flex items-center text-sm text-gray-500">
            <Mail className="h-4 w-4 mr-2" />
            <span className="truncate">{u.email}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-2 pt-4 border-t border-gray-200">
          <button
            onClick={() => handleEdit(u)}
            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </button>
          {u.id !== user.id && (
            <button
              onClick={() => handleDelete(u.id)}
              className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage user accounts and permissions ({filteredUsers.length} users)
            </p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add User
          </button>
        </div>

        {/* Search and Filter */}
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="scrum_master">Scrum Master</option>
            <option value="product_owner">Product Owner</option>
            <option value="developer">Developer</option>
            <option value="tester">Tester</option>
            <option value="client">Client</option>
          </select>
        </div>
      </div>

      {/* User Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingUser ? 'Edit User' : 'Add New User'}
                </h2>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              {/* Info message for new user */}
              {!editingUser && (
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded text-sm">
                  <strong>Note:</strong> Password will be auto-generated from the email address and sent to the user via email.
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="John Doe"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="john@example.com"
                  required
                />
              </div>

              {/* Password - Only show when editing */}
              {editingUser && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password (leave blank to keep current)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Leave blank to keep current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
              )}

              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role *
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                >
                  <option value="developer">Developer</option>
                  <option value="tester">Tester</option>
                  <option value="admin">Admin</option>
                  <option value="scrum_master">Scrum Master</option>
                  <option value="product_owner">Product Owner</option>
                  <option value="client">Client</option>
                </select>

                {/* Role Descriptions */}
                <p className="mt-1 text-xs text-gray-500">
                  {formData.role === 'admin' && '👑 Full system access'}
                  {formData.role === 'developer' && '💻 Can work on tasks'}
                  {formData.role === 'tester' && '🧪 Can test and report bugs'}
                  {formData.role === 'scrum_master' && '📊 Manages sprints, tasks, and workflow'}
                  {formData.role === 'product_owner' && '📌 Manages product backlog & prioritization'}
                  {formData.role === 'client' && '🤝 Read-only access to view project progress'}
                </p>
              </div>

              {/* Team Name (Optional - Only show for non-management roles) */}
              {!['admin', 'client', 'scrum_master', 'product_owner'].includes(formData.role) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Team Name (Optional)
                  </label>
                  <input
                    type="text"
                    name="team_name"
                    value={formData.team_name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g., Backend Team, Frontend Team"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Enter a team name to group users together
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingUser(null);
                    setFormData({ name: '', email: '', password: '', role: 'developer', team_name: '' });
                    setError('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  disabled={formLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                  disabled={formLoading}
                >
                  {formLoading ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Users List */}
      {filteredUsers.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <User className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || filterRole !== 'all'
              ? 'Try adjusting your search or filter'
              : 'Get started by creating a new user'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* LEVEL 1: Management (Admin, Scrum Master, Product Owner) */}
          {management.length > 0 && (
            <div>
              <div className="mb-4 flex items-center">
                <Crown className="h-6 w-6 text-purple-600 mr-2" />
                <h2 className="text-2xl font-bold text-gray-900">
                  Management
                </h2>
                <span className="ml-3 px-3 py-1 text-sm font-medium bg-purple-100 text-purple-800 rounded-full">
                  {management.length} {management.length === 1 ? 'member' : 'members'}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Admins, Scrum Masters, and Product Owners with full project oversight
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {management.map((u) => renderUserCard(u, 'border-purple-500'))}
              </div>
            </div>
          )}

          {/* LEVEL 2: Team Members (Grouped by Team) */}
          {Object.keys(teamGroups).length > 0 && (
            <div>
              <div className="mb-6 flex items-center">
                <UsersIcon className="h-6 w-6 text-indigo-600 mr-2" />
                <h2 className="text-2xl font-bold text-gray-900">
                  Team Members
                </h2>
                <span className="ml-3 px-3 py-1 text-sm font-medium bg-indigo-100 text-indigo-800 rounded-full">
                  {Object.values(teamGroups).flat().length} members in {Object.keys(teamGroups).length} {Object.keys(teamGroups).length === 1 ? 'team' : 'teams'}
                </span>
              </div>

              <div className="space-y-6">
                {Object.entries(teamGroups).map(([teamName, teamUsers]) => (
                  <div key={teamName} className="bg-gray-50 rounded-lg p-4">
                    <div className="mb-4 flex items-center">
                      <Briefcase className="h-5 w-5 text-indigo-600 mr-2" />
                      <h3 className="text-lg font-semibold text-gray-900">
                        {teamName}
                      </h3>
                      <span className="ml-2 px-2.5 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-800 rounded-full">
                        {teamUsers.length} {teamUsers.length === 1 ? 'member' : 'members'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {teamUsers.map((u) => renderUserCard(u, 'border-indigo-500'))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LEVEL 3: Other Users (No Team) */}
          {others.length > 0 && (
            <div>
              <div className="mb-4 flex items-center">
                <User className="h-6 w-6 text-gray-600 mr-2" />
                <h2 className="text-2xl font-bold text-gray-900">
                  Other Users
                </h2>
                <span className="ml-3 px-3 py-1 text-sm font-medium bg-gray-100 text-gray-800 rounded-full">
                  {others.length} {others.length === 1 ? 'user' : 'users'}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Users not assigned to any team
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {others.map((u) => renderUserCard(u, 'border-gray-300'))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stats Summary */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bg-purple-50 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Crown className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Management
                  </dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {users.filter(u => ['admin', 'client', 'scrum_master', 'product_owner'].includes(u.role)).length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <User className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Developers
                  </dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {users.filter(u => u.role === 'developer').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <User className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Testers
                  </dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {users.filter(u => u.role === 'tester').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Users;