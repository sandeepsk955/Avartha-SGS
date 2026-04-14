import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { TrendingDown, Calendar, Target, CheckSquare, AlertTriangle, ArrowLeft, Zap, TrendingUp } from 'lucide-react';
import { sprintsAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
const SprintBurndown = () => {
  const { id } = useParams();
  const [sprint, setSprint] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [burndownData, setBurndownData] = useState([]);

  useEffect(() => {
    if (id) {
      fetchSprintData();
    }
  }, [id]);

  const fetchSprintData = async () => {
    try {
      setLoading(true);

      // 1) Load sprint
      const sprintRes = await sprintsAPI.getOne(id);
      const foundSprint = sprintRes?.data;
      if (!foundSprint) {
        toast.error('Sprint not found');
        return;
      }
      setSprint(foundSprint);

      // 2) Load tasks
      const tasksRes = await sprintsAPI.getTasks(id);
      const raw = tasksRes?.data ?? [];

      // ✅ Normalize tasks payload so it's always an array
      let sprintTasks;
      if (Array.isArray(raw)) {
        sprintTasks = raw;
      } else if (Array.isArray(raw.items)) {
        sprintTasks = raw.items;
      } else if (Array.isArray(raw.data)) {
        sprintTasks = raw.data;
      } else {
        console.warn('Unexpected tasks payload:', raw);
        sprintTasks = [];
      }

      const getStatus = (t) =>
        typeof t.status === 'string' ? t.status : t.status?.value;

      const completedTasks = sprintTasks.filter((t) => {
        const status = getStatus(t);
        return status === 'completed' || status === 'COMPLETED';
      });

      const totalStoryPoints = sprintTasks.reduce(
        (sum, t) => sum + (t.story_points || 0),
        0
      );
      const completedStoryPoints = completedTasks.reduce(
        (sum, t) => sum + (t.story_points || 0),
        0
      );

      setStats({
        total_tasks: sprintTasks.length,
        completed_tasks: completedTasks.length,
        total_story_points: totalStoryPoints,
        completed_story_points: completedStoryPoints,
      });

      // 3) Generate burndown data
      generateBurndownData(foundSprint, sprintTasks);
    } catch (error) {
      console.error('Error fetching sprint data:', error);
      toast.error('Failed to load sprint data');
    } finally {
      setLoading(false);
    }
  };

  const generateBurndownData = (sprint, tasks) => {
    const startDate = new Date(sprint.start_date);
    const endDate = new Date(sprint.end_date);
    const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    const totalPoints = tasks.reduce((sum, t) => sum + (t.story_points || 1), 0);

    const data = [];
    for (let i = 0; i <= totalDays; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);

      const idealRemaining = totalPoints - (totalPoints / totalDays) * i;

      let actualRemaining = totalPoints;
      if (i > 0) {
        const completedByDay = tasks.filter((t) => {
          const status =
            typeof t.status === 'string' ? t.status : t.status?.value;

          if ((status === 'completed' || status === 'COMPLETED') && t.completed_at) {
            const completedDate = new Date(t.completed_at);
            return completedDate <= currentDate;
          }
          return false;
        });

        const completedPoints = completedByDay.reduce((sum, t) => sum + (t.story_points || 1), 0);
        actualRemaining = totalPoints - completedPoints;
      }

      data.push({
        day: i,
        date: currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        ideal: Math.max(0, idealRemaining),
        actual: Math.max(0, actualRemaining)
      });
    }

    setBurndownData(data);
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-[#FF3C1F] absolute top-0 left-0"></div>
        </div>
        <p className="mt-4 text-slate-600 font-medium">Loading burndown chart...</p>
      </div>
    );
  }

  if (!sprint || !stats) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">Sprint not found</p>
      </div>
    );
  }

  const totalDays = Math.ceil(
    (new Date(sprint.end_date) - new Date(sprint.start_date)) / (1000 * 60 * 60 * 24)
  );
  const daysElapsed = Math.max(0, Math.ceil(
    (new Date() - new Date(sprint.start_date)) / (1000 * 60 * 60 * 24)
  ));
  const daysRemaining = Math.max(0, totalDays - daysElapsed);

  const progress = stats.total_story_points > 0
    ? (stats.completed_story_points / stats.total_story_points) * 100
    : 0;

  const isOnTrack = daysElapsed > 0 && totalDays > 0
    ? stats.completed_story_points >= (stats.total_story_points * (daysElapsed / totalDays))
    : true;

  // Chart dimensions
  const chartWidth = 800;
  const chartHeight = 400;
  const padding = { top: 20, right: 40, bottom: 60, left: 60 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;

  const maxPoints = Math.max(...burndownData.map(d => Math.max(d.ideal, d.actual)));
  const xScale = (day) => (day / totalDays) * innerWidth;
  const yScale = (points) => innerHeight - (points / maxPoints) * innerHeight;

  return (
    <div className="space-y-8 pb-8">
      {/* Enhanced Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-purple-50/30 to-indigo-50/40 rounded-3xl shadow-lg border border-purple-100/50 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 rounded-full blur-3xl"></div>

        <div className="relative">
          <Link
            to={`/sprints/${id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sprint
          </Link>

          <div className="flex items-center gap-3 mb-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 px-4 py-2 shadow-lg">
              <TrendingDown className="h-4 w-4 text-white" />
              <span className="text-xs font-bold text-white uppercase tracking-wide">
                Analytics
              </span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            Sprint Burndown Chart
          </h1>
          <p className="text-base text-slate-600">{sprint.name}</p>
        </div>
      </div>

      {/* Sprint Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl shadow-lg border-2 border-blue-100 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-blue-100 rounded-xl">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">Days Left</p>
          </div>
          <p className="text-5xl font-black text-blue-700 mb-1">{daysRemaining}</p>
          <p className="text-xs text-blue-600 font-medium">of {totalDays} total days</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl shadow-lg border-2 border-purple-100 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-purple-100 rounded-xl">
              <Target className="h-6 w-6 text-purple-600" />
            </div>
            <p className="text-xs font-bold text-purple-600 uppercase tracking-wider">Points Done</p>
          </div>
          <p className="text-5xl font-black text-purple-700 mb-1">{stats.completed_story_points}</p>
          <p className="text-xs text-purple-600 font-medium">of {stats.total_story_points} total</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl shadow-lg border-2 border-emerald-100 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-emerald-100 rounded-xl">
              <CheckSquare className="h-6 w-6 text-emerald-600" />
            </div>
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Tasks Done</p>
          </div>
          <p className="text-5xl font-black text-emerald-700 mb-1">{stats.completed_tasks}</p>
          <p className="text-xs text-emerald-600 font-medium">of {stats.total_tasks} total</p>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl shadow-lg border-2 border-red-100 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-xl">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
            <p className="text-xs font-bold text-[#FF3C1F] uppercase tracking-wider">Progress</p>
          </div>
          <p className="text-5xl font-black text-[#FF3C1F] mb-2">{Math.round(progress)}%</p>
          <div className="w-full bg-red-100 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-[#FF3C1F] to-red-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Burndown Chart */}
      <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border-2 border-slate-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-xl">
              <TrendingDown className="h-6 w-6 text-white" />
            </div>
            Burndown Chart
          </h2>
          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-12 h-0.5 bg-slate-400 border-t-2 border-dashed"></div>
              <span className="font-semibold text-slate-600">Ideal</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-12 h-1 bg-gradient-to-r from-[#FF3C1F] to-red-600 rounded"></div>
              <span className="font-semibold text-slate-600">Actual</span>
            </div>
          </div>
        </div>

        {/* SVG Chart */}
        <div className="overflow-x-auto">
          <svg width={chartWidth} height={chartHeight} className="mx-auto">
            {/* Grid lines */}
            <g>
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = padding.top + ratio * innerHeight;
                const points = maxPoints * (1 - ratio);
                return (
                  <g key={i}>
                    <line
                      x1={padding.left}
                      y1={y}
                      x2={chartWidth - padding.right}
                      y2={y}
                      stroke="#e5e7eb"
                      strokeWidth="1"
                    />
                    <text
                      x={padding.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="#6b7280"
                      fontWeight="600"
                    >
                      {Math.round(points)}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* X-axis labels */}
            <g>
              {burndownData.map((point, i) => {
                if (i % Math.ceil(totalDays / 7) === 0 || i === burndownData.length - 1) {
                  const x = padding.left + xScale(point.day);
                  return (
                    <text
                      key={i}
                      x={x}
                      y={chartHeight - padding.bottom + 20}
                      textAnchor="middle"
                      fontSize="12"
                      fill="#6b7280"
                      fontWeight="600"
                    >
                      Day {point.day}
                    </text>
                  );
                }
                return null;
              })}
            </g>

            {/* Y-axis label */}
            <text
              x={20}
              y={chartHeight / 2}
              textAnchor="middle"
              fontSize="14"
              fill="#374151"
              fontWeight="700"
              transform={`rotate(-90, 20, ${chartHeight / 2})`}
            >
              Story Points Remaining
            </text>

            {/* X-axis label */}
            <text
              x={chartWidth / 2}
              y={chartHeight - 10}
              textAnchor="middle"
              fontSize="14"
              fill="#374151"
              fontWeight="700"
            >
              Sprint Days
            </text>

            {/* Ideal line (dashed) */}
            <path
              d={burndownData.map((point, i) => {
                const x = padding.left + xScale(point.day);
                const y = padding.top + yScale(point.ideal);
                return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
              }).join(' ')}
              fill="none"
              stroke="#9ca3af"
              strokeWidth="2"
              strokeDasharray="5,5"
            />

            {/* Actual line */}
            <path
              d={burndownData.map((point, i) => {
                const x = padding.left + xScale(point.day);
                const y = padding.top + yScale(point.actual);
                return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
              }).join(' ')}
              fill="none"
              stroke="url(#redGradient)"
              strokeWidth="3"
            />

            {/* Gradient definition */}
            <defs>
              <linearGradient id="redGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FF3C1F" />
                <stop offset="100%" stopColor="#dc2626" />
              </linearGradient>
            </defs>

            {/* Data points on actual line */}
            {burndownData.map((point, i) => {
              if (i <= daysElapsed) {
                const x = padding.left + xScale(point.day);
                const y = padding.top + yScale(point.actual);
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="5"
                    fill="#FF3C1F"
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              }
              return null;
            })}

            {/* Current day marker */}
            {daysElapsed <= totalDays && daysElapsed > 0 && (
              <g>
                <line
                  x1={padding.left + xScale(daysElapsed)}
                  y1={padding.top}
                  x2={padding.left + xScale(daysElapsed)}
                  y2={chartHeight - padding.bottom}
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeDasharray="3,3"
                />
                <text
                  x={padding.left + xScale(daysElapsed)}
                  y={padding.top - 5}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#ef4444"
                  fontWeight="bold"
                >
                  Today
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Analysis & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sprint Analysis */}
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border-2 border-slate-200 p-8">
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl">
              <AlertTriangle className="h-5 w-5 text-white" />
            </div>
            Sprint Analysis
          </h3>
          <div className="space-y-4">
            <div className={`p-5 rounded-2xl border-2 ${isOnTrack ? 'bg-gradient-to-br from-emerald-50 to-green-50 border-emerald-200' : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200'}`}>
              <p className={`font-bold text-lg mb-2 ${isOnTrack ? 'text-emerald-900' : 'text-orange-900'}`}>
                {isOnTrack ? '✅ On Track' : '⚠️ Behind Schedule'}
              </p>
              <p className={`text-sm ${isOnTrack ? 'text-emerald-700' : 'text-orange-700'}`}>
                {isOnTrack
                  ? 'The team is on track or ahead of schedule. Keep up the good work!'
                  : 'The team is behind the ideal burndown line. Consider discussing impediments in the daily standup.'}
              </p>
            </div>

            <div className="p-5 bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-2xl">
              <p className="font-bold text-blue-900 mb-2">Current Velocity</p>
              <p className="text-sm text-blue-700">
                {daysElapsed > 0
                  ? `${(stats.completed_story_points / daysElapsed).toFixed(1)} points per day`
                  : 'Sprint just started'}
              </p>
            </div>

            <div className="p-5 bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-2xl">
              <p className="font-bold text-purple-900 mb-2">Projected Completion</p>
              <p className="text-sm text-purple-700">
                {daysElapsed > 0 && stats.completed_story_points > 0
                  ? (() => {
                    const velocity = stats.completed_story_points / daysElapsed;
                    const remainingPoints = stats.total_story_points - stats.completed_story_points;
                    const daysNeeded = Math.ceil(remainingPoints / velocity);

                    return daysNeeded <= daysRemaining
                      ? `Expected to complete on time (${daysNeeded} days needed)`
                      : `May need ${daysNeeded - daysRemaining} extra days`;
                  })()
                  : 'Insufficient data for projection'}
              </p>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-xl border-2 border-slate-200 p-8">
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-xl">
              <Zap className="h-5 w-5 text-white" />
            </div>
            Recommendations
          </h3>
          <div className="space-y-4">
            {!isOnTrack && (
              <div className="flex items-start gap-4 p-4 bg-orange-50 rounded-2xl border border-orange-200">
                <div className="flex-shrink-0 p-2 bg-orange-100 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="font-bold text-orange-900 mb-1">Review Sprint Scope</p>
                  <p className="text-sm text-orange-700">
                    Consider removing lower-priority tasks or moving them to the next sprint.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-2xl border border-blue-200">
              <div className="flex-shrink-0 p-2 bg-blue-100 rounded-lg">
                <CheckSquare className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-bold text-blue-900 mb-1">Daily Standups</p>
                <p className="text-sm text-blue-700">
                  Ensure daily standups are happening to identify and remove blockers quickly.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-green-50 rounded-2xl border border-green-200">
              <div className="flex-shrink-0 p-2 bg-green-100 rounded-lg">
                <Target className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-bold text-green-900 mb-1">Focus on High Priority</p>
                <p className="text-sm text-green-700">
                  Prioritize completing high-value tasks that align with the sprint goal.
                </p>
              </div>
            </div>

            {daysRemaining <= 2 && stats.completed_story_points < stats.total_story_points && (
              <div className="flex items-start gap-4 p-4 bg-red-50 rounded-2xl border border-red-200">
                <div className="flex-shrink-0 p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="font-bold text-red-900 mb-1">Sprint Ending Soon</p>
                  <p className="text-sm text-red-700">
                    Review remaining work and plan for sprint retrospective.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SprintBurndown;