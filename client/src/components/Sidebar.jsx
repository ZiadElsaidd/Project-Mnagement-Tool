import React from 'react';
import { 
  LayoutDashboard, 
  Kanban, 
  FolderPlus, 
  Users, 
  Sparkles, 
  FolderKanban,
  CheckSquare,
  Plus
} from 'lucide-react';

export const Sidebar = ({ 
  projects = [], 
  activeProjectId, 
  onSelectProject, 
  onOpenCreateProject,
  activeView,
  onSelectView
}) => {
  return (
    <aside className="w-64 bg-[#0E1420] border-r border-slate-800/80 flex flex-col h-[calc(100vh-4rem)] select-none shrink-0">
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-800/60">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-100 tracking-tight">CollabFlow</h2>
            <p className="text-[10px] text-indigo-400 font-medium">Workspaces</p>
          </div>
        </div>
      </div>

      {/* Navigation Main Links */}
      <div className="px-3 py-4 space-y-1">
        <button
          onClick={() => onSelectView('dashboard')}
          className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeView === 'dashboard'
              ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard Overview</span>
        </button>

        <button
          onClick={() => onSelectView('my-tasks')}
          className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeView === 'my-tasks'
              ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>My Assigned Tasks</span>
        </button>
      </div>

      {/* Projects Section */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Projects ({projects.length})
          </span>
          <button
            onClick={onOpenCreateProject}
            className="p-1 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-colors"
            title="Create Project"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1">
          {projects.map((project) => {
            const isSelected = activeView === 'project' && activeProjectId === project.id;
            return (
              <button
                key={project.id}
                onClick={() => {
                  onSelectProject(project.id);
                  onSelectView('project');
                }}
                className={`w-full group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-slate-800/90 text-white font-semibold border border-slate-700 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: project.color || '#6366f1' }}
                  />
                  <span className="truncate">{project.name}</span>
                </div>
                {project._count?.tasks !== undefined && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-500 group-hover:text-slate-300">
                    {project._count.tasks}
                  </span>
                )}
              </button>
            );
          })}

          {projects.length === 0 && (
            <div className="p-4 text-center">
              <FolderKanban className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
              <p className="text-xs text-slate-500">No projects yet.</p>
              <button
                onClick={onOpenCreateProject}
                className="mt-2 text-xs text-indigo-400 hover:underline font-medium"
              >
                Create your first project
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Workspace Action */}
      <div className="p-3 border-t border-slate-800/80">
        <button
          onClick={onOpenCreateProject}
          className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          <FolderPlus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>
    </aside>
  );
};
