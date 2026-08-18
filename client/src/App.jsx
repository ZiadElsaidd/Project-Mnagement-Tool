import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { ProjectView } from './pages/ProjectView';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { CreateProjectModal } from './components/CreateProjectModal';
import api from './services/api';

export function App() {
  const { user, loading } = useAuth();
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'

  // Application State
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [activeView, setActiveView] = useState('dashboard'); // 'dashboard' | 'project' | 'my-tasks'
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch projects for sidebar and dashboard
  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
      if (res.data.length > 0 && !activeProjectId) {
        setActiveProjectId(res.data[0].id);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090D16] flex items-center justify-center text-slate-300">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wide text-slate-400">Loading CollabFlow...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Auth screens
  if (!user) {
    return authMode === 'login' ? (
      <Login onSwitchToRegister={() => setAuthMode('register')} />
    ) : (
      <Register onSwitchToLogin={() => setAuthMode('login')} />
    );
  }

  const currentProject = projects.find((p) => p.id === activeProjectId);

  return (
    <div className="min-h-screen bg-[#090D16] flex flex-col">
      {/* Top Navbar */}
      <Navbar
        currentProject={activeView === 'project' ? currentProject : null}
        onSearch={setSearchQuery}
        searchQuery={searchQuery}
      />

      {/* Main Workspace Layout (Sidebar + Content Area) */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          projects={projects}
          activeProjectId={activeProjectId}
          onSelectProject={(id) => {
            setActiveProjectId(id);
            setActiveView('project');
          }}
          onOpenCreateProject={() => setShowCreateProject(true)}
          activeView={activeView}
          onSelectView={(view) => setActiveView(view)}
        />

        <main className="flex-1 flex flex-col overflow-hidden">
          {activeView === 'dashboard' && (
            <Dashboard
              projects={projects}
              onSelectProject={(id) => {
                setActiveProjectId(id);
                setActiveView('project');
              }}
              onOpenCreateProject={() => setShowCreateProject(true)}
            />
          )}

          {activeView === 'project' && activeProjectId && (
            <ProjectView
              projectId={activeProjectId}
              onProjectUpdated={fetchProjects}
            />
          )}

          {activeView === 'my-tasks' && (
            <div className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-100">My Assigned Tasks</h2>
                  <p className="text-xs text-slate-400 mt-1">All tasks across your projects assigned to you</p>
                </div>
              </div>

              <div className="bg-[#0E1420] border border-slate-800 rounded-3xl p-6 shadow-xl">
                <p className="text-sm text-slate-300">
                  Select a project board on the left to review your tasks in Kanban view with your team.
                </p>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setActiveProjectId(p.id);
                        setActiveView('project');
                      }}
                      className="p-4 rounded-2xl bg-[#131B2A] border border-slate-800 hover:border-indigo-500 text-left transition-all"
                    >
                      <div className="flex items-center space-x-2 mb-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                        <span className="font-bold text-sm text-slate-200">{p.name}</span>
                      </div>
                      <span className="text-xs text-slate-400">{p._count?.tasks || 0} total tasks</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal to create a new project */}
      {showCreateProject && (
        <CreateProjectModal
          onClose={() => setShowCreateProject(false)}
          onProjectCreated={(newProject) => {
            setProjects((prev) => [newProject, ...prev]);
            setActiveProjectId(newProject.id);
            setActiveView('project');
          }}
        />
      )}
    </div>
  );
}

export default App;
