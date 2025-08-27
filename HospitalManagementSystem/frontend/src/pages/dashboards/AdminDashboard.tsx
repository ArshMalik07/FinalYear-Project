import React, { useEffect, useState } from 'react';
import { api } from '@/api/client';
import {
  Loader2,
  Users,
  BarChart2,
  RefreshCw,
  MoreVertical,
  Trash2,
  UserCheck,
  UserX,
  Filter,
  ServerCrash,
  FileText,
  Stethoscope,
  HeartPulse,
  Store,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Helper Functions for UI Enhancements ---

// Function to get a specific icon and color for each role/stat
const getStatIcon = (statName: string) => {
  const iconMap: { [key: string]: React.ReactNode } = {
    users: <Users className="h-6 w-6 text-indigo-500" />,
    doctors: <Stethoscope className="h-6 w-6 text-cyan-500" />,
    patients: <HeartPulse className="h-6 w-6 text-rose-500" />,
    prescriptions: <FileText className="h-6 w-6 text-amber-500" />,
    store: <Store className="h-6 w-6 text-emerald-500" />,
  };
  return (
    iconMap[statName.toLowerCase()] || <BarChart2 className="h-6 w-6 text-gray-500" />
  );
};

// --- Main Admin Dashboard Component ---

interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive?: boolean;
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>('');
  const roles = ['admin', 'doctor', 'patient', 'store', 'diagnostic'];
  // State to manage which user's action menu is open
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);


  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsRes, usersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} }),
        ]);
        setStats(statsRes.data);
        setUsers(usersRes.data);
      } catch (err) {
        setError('Failed to load dashboard data. The server might be down.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [roleFilter]);

  const refreshUsers = async () => {
    setLoading(true);
    const res = await api.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} });
    setUsers(res.data);
    setLoading(false);
  };

  const toggleActive = async (user: User) => {
    await api.put(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
    await refreshUsers();
  };

  const changeRole = async (user: User, newRole: string) => {
    await api.put(`/admin/users/${user.id}/role`, { role: newRole });
    await refreshUsers();
  };

  const deleteUser = async (user: User) => {
    if (!confirm(`Are you sure you want to delete ${user.fullName}? This action cannot be undone.`)) return;
    await api.delete(`/admin/users/${user.id}`);
    await refreshUsers();
  };
  
  // Close menu if clicking outside
  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);


  if (loading && !stats) { // Full page loader on initial load
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-50">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
        <p className="mt-4 text-lg text-gray-700">Fetching Dashboard Data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-red-50/50 p-4">
          <ServerCrash className="h-16 w-16 text-red-500" />
          <h2 className="mt-4 text-2xl font-bold text-red-800">Oops! Something went wrong.</h2>
          <p className="mt-2 text-center text-red-600">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white shadow-md transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
      </div>
    );
  }

  // --- Main Dashboard Render ---

  return (
    <div className="bg-gray-50/50 p-4 sm:p-6 lg:p-8 min-h-screen font-sans">
      <motion.div 
        className="space-y-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">
            A comprehensive overview of your hospital's ecosystem.
          </p>
        </header>
        
        {/* Stats Section */}
        {stats && (
          <section>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {Object.entries(stats).map(([key, value], index) => (
                <motion.div
                  key={key}
                  className="bg-white rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 p-5 border border-gray-100"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium capitalize text-gray-500">{key.replace(/_/g, ' ')}</p>
                    {getStatIcon(key)}
                  </div>
                  <p className="mt-2 text-3xl font-bold text-gray-800">{value}</p>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Users Management Section */}
        <section>
           <div className="flex flex-col sm:flex-row items-center justify-between mb-4 gap-4">
             <h2 className="text-2xl font-bold text-gray-800">User Management</h2>
             <div className="flex w-full sm:w-auto items-center gap-2">
                <div className="relative w-full sm:w-48">
                   <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                   <select 
                     aria-label="Filter by role" 
                     className="w-full appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                     value={roleFilter} 
                     onChange={(e)=>setRoleFilter(e.target.value)}
                   >
                     <option value="">All Roles</option>
                     {roles.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
                   </select>
                </div>
                <button 
                  onClick={refreshUsers} 
                  className="p-2.5 rounded-lg border bg-white shadow-sm hover:bg-gray-100 transition" 
                  aria-label="Refresh users list"
                >
                    <RefreshCw className={`h-4 w-4 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
                </button>
             </div>
           </div>

           <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
             <table className="w-full text-sm text-left text-gray-500">
               <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                 <tr>
                   <th scope="col" className="px-6 py-4">User</th>
                   <th scope="col" className="px-6 py-4">Role</th>
                   <th scope="col" className="px-6 py-4">Status</th>
                   <th scope="col" className="px-6 py-4 text-right">Actions</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                <AnimatePresence>
                  {users.length > 0 ? (
                    users.map((u) => (
                      <motion.tr
                        layout
                        key={u.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="hover:bg-gray-50/70"
                      >
                        <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                            <div className="font-bold">{u.fullName}</div>
                            <div className="text-xs text-gray-500">{u.email}</div>
                        </td>
                        <td className="px-6 py-4 capitalize">
                            <select 
                               aria-label={`Change role for ${u.fullName}`} 
                               className="rounded-md border-gray-200 bg-gray-50 p-1 text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                               value={u.role} 
                               onChange={(e)=>changeRole(u, e.target.value)}
                            >
                                {roles.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </td>
                        <td className="px-6 py-4">
                          <span 
                            className={`inline-flex items-center text-xs px-2.5 py-1 rounded-full font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-800'}`}
                          >
                            <span className={`h-2 w-2 mr-2 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-gray-500'}`}></span>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="relative inline-block text-left">
                             <button
                               onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === u.id ? null : u.id); }}
                               className="p-2 rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                             >
                                <MoreVertical className="h-5 w-5 text-gray-600"/>
                             </button>
                            {openMenuId === u.id && (
                               <motion.div
                                 initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                 animate={{ opacity: 1, scale: 1, y: 0 }}
                                 exit={{ opacity: 0, scale: 0.95 }}
                                 className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none z-10"
                               >
                                  <div className="py-1" role="menu" aria-orientation="vertical">
                                     <button onClick={() => {toggleActive(u); setOpenMenuId(null);}} className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                         {u.isActive ? <UserX className="mr-3 h-5 w-5 text-gray-400" /> : <UserCheck className="mr-3 h-5 w-5 text-gray-400" />}
                                         {u.isActive ? 'Deactivate' : 'Activate'}
                                     </button>
                                     <button onClick={() => {deleteUser(u); setOpenMenuId(null);}} className="flex items-center w-full px-4 py-2 text-sm text-red-700 hover:bg-red-50">
                                         <Trash2 className="mr-3 h-5 w-5 text-red-400" />
                                         Delete User
                                     </button>
                                  </div>
                               </motion.div>
                             )}
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-gray-500">
                         <Users className="mx-auto h-10 w-10 text-gray-400" />
                         <p className="mt-2 font-semibold">No users found</p>
                         <p className="text-sm">Try adjusting your filters or refreshing.</p>
                      </td>
                    </tr>
                  )}
                  </AnimatePresence>
               </tbody>
             </table>
           </div>
        </section>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;