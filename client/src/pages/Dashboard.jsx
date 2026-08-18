import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FolderKanban, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  Plus, 
  ArrowRight,
  Sparkles,
  Users
} from 'lucide-react';
import { format } from 'date-fns';

export const Dashboard = ({ projects = [], onSelectProject, onOpenCreateProject, onTaskClick }) => {
  const { user } = useAuth();

  // Aggregate stats across all projects
  const totalProjects = projects.length;
  let totalTasks = 0;
  let allTasks = [];

  projects.forEach((p) => {
    totalTasks += p._count?.tasks || 0;
    if (p.columns) {
      p.columns.forEach((c) => {
        if (c.tasks) {
          allTasks.push(...c.tasks.map(t => ({ ...t, projectName: p.name, projectColor: p.color })));
        }
      });
    }
  });

  const myAssignedTasks = allTasks.filter(t => t.assigneeId === user?.id);

  return (
    <div className="flex-1 overflow-y-auto p-8 space-y-8 max-w-7xl mx-auto w-full">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900/60 via-indigo-800/30 to-purple-900/40 border border-indigo-500/20 p-8 shadow-2xl backdrop-blur-md">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Collaborative Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.name}! 👋
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              Track projects, collaborate in real-time with your team, assign tasks, and monitor progress.
            </p>
          </div>

          <button
            onClick={onOpenCreateProject}
            className="self-start md:self-auto flex items-center space-x-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-xl shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Project</span>
          </button>
        </div>

        {/* Subtle decorative glow */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#131B2A]/90 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center space-x-4">
          <div className="p-3.5 rounded-2xl bg-indigo-500/15 text-indigo-400">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Projects</p>
            <h3 className="text-2xl font-black text-slate-100">{totalProjects}</h3>
          </div>
        </div>

        <div className="bg-[#131B2A]/90 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center space-x-4">
          <div className="p-3.5 rounded-2xl bg-sky-500/15 text-sky-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Tasks</p>
            <h3 className="text-2xl font-black text-slate-100">{totalTasks}</h3>
          </div>
        </div>

        <div className="bg-[#131B2A]/90 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center space-x-4">
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">My Assigned</p>
            <h3 className="text-2xl font-black text-slate-100">{myAssignedTasks.length}</h3>
          </div>
        </div>

        <div className="bg-[#131B2A]/90 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center space-x-4">
          <div className="p-3.5 rounded-2xl bg-amber-500/15 text-amber-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Real-time Sync</p>
            <h3 className="text-base font-bold text-emerald-400 flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Connected
            </h3>
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-indigo-400" />
            <span>Your Project Boards</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project.id}
              onClick={() => onSelectProject(project.id)}
              className="group bg-[#0E1420] border border-slate-800 hover:border-indigo-500/50 rounded-3xl p-6 shadow-xl cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="w-4 h-4 rounded-full ring-4 ring-opacity-20"
                    style={{ 
                      backgroundColor: project.color || '#6366f1',
                      boxShadow: `0 0 14px ${project.color || '#6366f1'}`
                    }}
                  />
                  <span className="text-xs font-semibold text-slate-400 group-hover:text-indigo-400 flex items-center gap-1">
                    Open board <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-100 group-hover:text-indigo-300 transition-colors mb-2">
                  {project.name}
                </h3>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-6">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center -space-x-2">
                  {project.members?.slice(0, 3).map((m) => (
                    <img
                      key={m.id}
                      src={m.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user?.name}`}
                      alt={m.user?.name}
                      title={m.user?.name}
                      className="w-7 h-7 rounded-full border-2 border-[#0E1420] object-cover ring-1 ring-slate-700"
                    />
                  ))}
                  {project.members?.length > 3 && (
                    <div className="w-7 h-7 rounded-full bg-slate-800 border-2 border-[#0E1420] text-[10px] font-semibold text-slate-300 flex items-center justify-center">
                      +{project.members.length - 3}
                    </div>
                  )}
                </div>

                <span className="px-2.5 py-1 rounded-full bg-slate-800 text-[11px] font-semibold text-slate-300 border border-slate-700">
                  {project._count?.tasks || 0} tasks
                </span>
              </div>
            </div>
          ))}

          {/* Add Project Card */}
          <button
            onClick={onOpenCreateProject}
            className="border-2 border-dashed border-slate-800 hover:border-indigo-500/60 rounded-3xl p-8 flex flex-col items-center justify-center text-center group transition-all duration-200 hover:bg-slate-900/30"
          >
            <div className="p-4 rounded-2xl bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition-transform mb-3">
              <Plus className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-200 group-hover:text-indigo-400">
              Create New Board
            </h4>
            <p className="text-xs text-slate-500 mt-1">Start a new project with your team</p>
          </button>
        </div>
      </div>
    </div>
  );
};
