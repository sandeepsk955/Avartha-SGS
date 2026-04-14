import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { projectsAPI, tasksAPI, bugsAPI } from '../../services/api';
import {
  Briefcase,
  CheckCircle,
  Clock,
  AlertCircle,
  Activity,
  ListChecks,
  Bug,
  LayoutPanelLeft,
  TrendingUp,
  Zap,
  Wrench,
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    testingTasks: 0,
    bugTasks: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [todaysLeaves, setTodaysLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDashboardData = async () => {
  try {
    let projectsRes, tasksRes, bugStatsRes;

    if (
      user?.role === 'admin' ||
      user?.role === 'scrum_master' ||
      user?.role === 'product_owner' ||
      user?.role === 'tester'
    ) {
      [projectsRes, tasksRes, bugStatsRes] = await Promise.all([
        projectsAPI.getAll(),
        tasksAPI.getAll(),
        bugsAPI.getDashboardStats(),
      ]);
    } else if (user?.role === 'developer') {
      [projectsRes, tasksRes, bugStatsRes] = await Promise.all([
        projectsAPI.getAll(),
        tasksAPI.getMyTasks(),
        bugsAPI.getDashboardStats(),
      ]);
    } else if (user?.role === 'tester') {
      [projectsRes, tasksRes, bugStatsRes] = await Promise.all([
        projectsAPI.getAll(),
        tasksAPI.getAll({ status: 'ready_for_testing' }),
        bugsAPI.getDashboardStats(),
      ]);
    } else {
      [projectsRes, tasksRes, bugStatsRes] = await Promise.all([
        projectsAPI.getAll(),
        tasksAPI.getMyTasks(),
        bugsAPI.getDashboardStats(),
      ]);
    }

    const projects = projectsRes.data || [];
    console.log("tasksRes", tasksRes)
    // 🔧 Normalize tasks payload so it's ALWAYS an array
    const rawTasks = tasksRes?.data ?? [];
    let tasks;
    if (Array.isArray(rawTasks)) {
      tasks = rawTasks;
    } else if (Array.isArray(rawTasks.tasks)) {
      // e.g. { count, tasks: [...] }
      tasks = rawTasks.tasks;
    } else if (Array.isArray(rawTasks.items)) {
      tasks = rawTasks.items;
    } else if (Array.isArray(rawTasks.data)) {
      tasks = rawTasks.data;
    } else {
      console.warn('Unexpected tasks payload:', rawTasks);
      tasks = [];
    }

    const bugStats = bugStatsRes.data || {};

    console.log('Fetched tasks:', rawTasks);
    console.log('Fetched bug stats:', bugStats);

    const getStatus = (t) =>
      typeof t.status === 'string' ? t.status : t.status?.value;

    const completedTasks = tasks.filter(
      (t) => getStatus(t) === 'completed' || getStatus(t) === 'COMPLETED'
    ).length;

    const testingTasks = tasks.filter((t) => {
      const s = getStatus(t);
      return s === 'ready_for_testing' || s === 'testing';
    }).length;

    const pendingTasks = tasks.filter((t) => {
      const s = getStatus(t);
      return s === 'todo' || s === 'in_progress';
    }).length;

    setStats({
      totalProjects: projects.length,
      totalTasks: tasks.length,
      completedTasks,
      pendingTasks,
      testingTasks,
      bugTasks: bugStats.open_bugs || 0,
    });

    setRecentTasks(tasks.slice(0, 5));

    // Calendar integration removed — clear today's leaves
    setTodaysLeaves([]);
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  } finally {
    setLoading(false);
  }
};

  const getStatusBadge = (status) => {
    const badges = {
      todo: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/70',
      in_progress: 'bg-blue-50 text-blue-700 ring-1 ring-blue-100/70',
      ready_for_testing: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100/70',
      testing: 'bg-orange-50 text-orange-700 ring-1 ring-orange-100/70',
      bug_reported: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100/70',
      completed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100/70',
    };
    return badges[status] || 'bg-slate-100 text-slate-700';
  };

  const formatStatus = (status) =>
    status
      ? status
          .split('_')
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(' ')
      : '';

  const completionPercent =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading dashboard...</p>
      </div>
    );
  }

  // 🆕 Determine bug card title and description based on role
  const getBugCardProps = () => {
    if (user?.role === 'developer') {
      return {
        title: 'Bugs to Fix',
        description: 'Assigned to you',
        icon: Wrench,
      };
    } else if (user?.role === 'tester') {
      return {
        title: 'Testing Queue (Bugs)',
        description: 'Bugs to test',
        icon: Bug,
      };
    } else {
      // Admin and others
      return {
        title: 'Bug Reports',
        description: 'Reported issues',
        icon: Bug,
      };
    }
  };

  const bugCardProps = getBugCardProps();

  return (
    <div className="space-y-8 pb-8">
      {/* Enhanced Hero / heading */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/40 rounded-3xl shadow-lg border border-red-100/50 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-32 h-32 bg-gradient-to-tr from-red-500/10 to-pink-500/10 rounded-full blur-2xl"></div>
        
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg">
                <Activity className="h-4 w-4 text-white" />
                <span className="text-xs font-bold text-white uppercase tracking-wide">
                  {user?.role || 'USER'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-slate-200 shadow-sm">
                <Zap className="h-3 w-3 text-amber-500" />
                <span className="text-xs font-medium text-slate-700">Live</span>
              </span>
            </div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Dashboard
            </h1>
            <p className="text-base text-slate-600 flex items-center gap-2">
              Welcome back, <span className="font-semibold text-[#FF3C1F]">{user?.name || 'there'}</span> 👋 
              <span className="text-slate-400">—</span>
              <span className="text-slate-500">here's what's happening today</span>
            </p>
          </div>
          <button
            onClick={fetchDashboardData}
            className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-md hover:shadow-lg border border-slate-200 hover:border-slate-300 transition-all"
          >
            <LayoutPanelLeft className="h-5 w-5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Enhanced Stat cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          icon={Briefcase}
          title="Total Projects"
          value={stats.totalProjects}
          description="All active projects"
          color="red"
          gradient="from-[#FF3C1F] to-red-600"
        />
        <StatCard
          icon={Clock}
          title="Pending Tasks"
          value={stats.pendingTasks}
          description="To do / In progress"
          color="amber"
          gradient="from-amber-500 to-orange-600"
        />
        <StatCard
          icon={AlertCircle}
          title="Testing Queue"
          value={stats.testingTasks}
          description="Awaiting QA"
          color="violet"
          gradient="from-violet-500 to-purple-600"
        />
        <StatCard
          icon={CheckCircle}
          title="Completed"
          value={stats.completedTasks}
          description="Done and dusted"
          color="emerald"
          gradient="from-emerald-500 to-green-600"
        />
        <StatCard
          icon={Activity}
          title="Today's Leaves"
          value={todaysLeaves.length}
          description="Employees on approved leave today"
          color="rose"
          gradient="from-rose-400 to-pink-600"
        />
        {user?.role === 'developer' || user?.role === 'tester' || user?.role === 'admin' || user?.role === 'scrum_master' || user?.role === 'product_owner' ? (
          <StatCard
            icon={bugCardProps.icon}
            title={bugCardProps.title}
            value={stats.bugTasks}
            description={bugCardProps.description}
            color="rose"
            gradient="from-rose-500 to-pink-600"
          />
        ) : (
          <StatCard
            icon={ListChecks}
            title="Total Tasks"
            value={stats.totalTasks}
            description="Everything assigned"
            color="slate"
            gradient="from-slate-500 to-gray-600"
          />
        )}
      </div>

      {/* Enhanced Body grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Enhanced Recent tasks */}
        <div className="xl:col-span-2 bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border border-slate-200/60 overflow-hidden">
          <div className="px-6 py-5 flex items-center justify-between border-b-2 border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-xl shadow-lg">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Recent Tasks</h3>
                <p className="text-xs text-slate-500">
                  Your last {recentTasks?.length || 0} assigned tasks
                </p>
              </div>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTasks.length > 0 ? (
              recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-4 px-6 py-5 hover:bg-gradient-to-r hover:from-red-50/50 hover:to-transparent transition-all group"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate flex items-center gap-2 mb-1">
                      {task.title}
                      {task.priority && (
                        <span
                          className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            task.priority === 'high'
                              ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-200'
                              : task.priority === 'medium'
                              ? 'bg-amber-100 text-amber-700 ring-1 ring-amber-200'
                              : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                          }`}
                        >
                          {task.priority}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-400">#{task.id}</span>
                      <span className="text-slate-300">•</span>
                      <span>{task.project?.title || 'Unassigned project'}</span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-4 py-2 rounded-xl text-[11px] font-bold ${getStatusBadge(
                      task.status
                    )}`}
                  >
                    {formatStatus(task.status)}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-16">
                <div className="inline-flex p-4 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl mb-4">
                  <ListChecks className="h-12 w-12 text-slate-400" />
                </div>
                <p className="text-slate-600 font-medium mb-1">No tasks assigned yet</p>
                <p className="text-sm text-slate-500">New tasks will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Completion / overview */}
        <div className="space-y-6">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#FF3C1F] via-red-600 to-orange-600 rounded-3xl p-6 text-white shadow-2xl">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full blur-2xl"></div>
            
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="h-5 w-5" />
                <h3 className="text-sm font-bold uppercase tracking-wide">Task Completion</h3>
              </div>
              <div className="flex items-baseline gap-2 mb-6">
                <p className="text-5xl font-black">{completionPercent}%</p>
                <span className="text-sm font-medium opacity-90">of {stats.totalTasks} tasks</span>
              </div>
              <div className="mb-5 h-3 w-full rounded-full bg-white/20 overflow-hidden shadow-inner">
                <div
                  className="h-full bg-white rounded-full transition-all duration-700 shadow-lg"
                  style={{ width: `${completionPercent}%` }}
                ></div>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
                  <span className="w-2 h-2 bg-emerald-300 rounded-full"></span>
                  {stats.completedTasks} done
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
                  <span className="w-2 h-2 bg-amber-300 rounded-full"></span>
                  {stats.pendingTasks} pending
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
                  <span className="w-2 h-2 bg-violet-300 rounded-full"></span>
                  {stats.testingTasks} in QA
                </span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border border-slate-200/60 p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-5 flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-[#FF3C1F] to-orange-600 rounded-full"></div>
              Status Breakdown
            </h3>
            <ul className="space-y-4 text-sm">
              <BreakdownItem
                label="To Do / In Progress"
                value={stats.pendingTasks}
                color="bg-gradient-to-r from-amber-500 to-orange-600"
              />
              <BreakdownItem
                label="Testing"
                value={stats.testingTasks}
                color="bg-gradient-to-r from-violet-500 to-purple-600"
              />
              <BreakdownItem
                label={bugCardProps.title}
                value={stats.bugTasks}
                color="bg-gradient-to-r from-rose-500 to-pink-600"
              />
              <BreakdownItem
                label="Completed"
                value={stats.completedTasks}
                color="bg-gradient-to-r from-emerald-500 to-green-600"
              />
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, title, value, description, color = 'slate', gradient }) => {
  const colorMap = {
    red: 'bg-red-50 text-[#FF3C1F] border-red-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    violet: 'bg-violet-50 text-violet-600 border-violet-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    slate: 'bg-slate-50 text-slate-600 border-slate-100',
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white to-slate-50 shadow-lg hover:shadow-xl border-2 border-slate-100 hover:border-slate-200 transition-all group">
      <div className="p-6 flex items-start gap-4">
        <div className={`inline-flex rounded-xl p-3 ${colorMap[color]} border-2 shadow-sm group-hover:scale-110 transition-transform`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            {title}
          </p>
          <p className="text-3xl font-black text-slate-900 mb-1">{value}</p>
          {description && (
            <p className="text-xs text-slate-500 font-medium">{description}</p>
          )}
        </div>
      </div>
      <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${gradient}`}></div>
    </div>
  );
};

const BreakdownItem = ({ label, value, color }) => (
  <li className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-100 hover:border-slate-200 transition-all group">
    <div className="flex items-center gap-3">
      <span className={`h-3 w-3 rounded-lg ${color} shadow-sm group-hover:scale-110 transition-transform`}></span>
      <span className="text-slate-700 font-medium">{label}</span>
    </div>
    <span className="font-bold text-slate-900 text-base">{value}</span>
  </li>
);

export default Dashboard;