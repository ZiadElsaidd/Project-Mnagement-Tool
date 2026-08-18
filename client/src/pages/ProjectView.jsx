import React, { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { KanbanBoard } from '../components/KanbanBoard';
import { TaskModal } from '../components/TaskModal';
import { InviteMemberModal } from '../components/InviteMemberModal';
import { 
  UserPlus, 
  Filter, 
  Kanban, 
  ListFilter, 
  BarChart2, 
  Plus, 
  Users, 
  Calendar, 
  CheckCircle2,
  Clock,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ProjectView = ({ projectId, onProjectUpdated }) => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list' | 'metrics'

  // Filters
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterAssignee, setFilterAssignee] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch project data
  const fetchProject = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/projects/${projectId}`);
      setProject(res.data);
    } catch (err) {
      console.error('Failed to load project:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchProject();
    }
  }, [projectId]);

  // Real-time socket room and updates
  useEffect(() => {
    if (socket && projectId) {
      socket.emit('join_project', projectId);

      const handleTaskCreated = (newTask) => {
        setProject((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            columns: prev.columns.map((col) => {
              if (col.id === newTask.columnId) {
                // Avoid duplicate if added locally
                if (col.tasks?.some(t => t.id === newTask.id)) return col;
                return {
                  ...col,
                  tasks: [...(col.tasks || []), newTask]
                };
              }
              return col;
            })
          };
        });
      };

      const handleTaskUpdated = (updatedTask) => {
        setProject((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            columns: prev.columns.map((col) => ({
              ...col,
              tasks: (col.tasks || []).map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t))
            }))
          };
        });

        // Update selected task if open in modal
        setSelectedTask((curr) => (curr && curr.id === updatedTask.id ? { ...curr, ...updatedTask } : curr));
      };

      const handleTaskMoved = ({ taskId, sourceColumnId, targetColumnId, newIndex, task }) => {
        // Trigger celebration confetti if moved to "Done"
        setProject((prev) => {
          if (!prev) return prev;
          let movedItem = null;

          // Remove from source
          const updatedColumns = prev.columns.map((col) => {
            if (col.id === sourceColumnId) {
              movedItem = col.tasks?.find(t => t.id === taskId) || task;
              return {
                ...col,
                tasks: (col.tasks || []).filter(t => t.id !== taskId)
              };
            }
            return col;
          });

          // If target is "Done" column, shoot subtle confetti
          const targetCol = prev.columns.find(c => c.id === targetColumnId);
          if (targetCol && targetCol.title === 'Done') {
            confetti({
              particleCount: 40,
              spread: 60,
              origin: { y: 0.8 }
            });
          }

          // Add to target
          return {
            ...prev,
            columns: updatedColumns.map((col) => {
              if (col.id === targetColumnId && movedItem) {
                const targetTasks = [...(col.tasks || [])];
                const itemToInsert = { ...movedItem, columnId: targetColumnId };
                targetTasks.splice(newIndex, 0, itemToInsert);
                return { ...col, tasks: targetTasks };
              }
              return col;
            })
          };
        });
      };

      const handleTaskDeleted = ({ taskId, columnId }) => {
        setProject((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            columns: prev.columns.map((col) => {
              if (col.id === columnId) {
                return {
                  ...col,
                  tasks: (col.tasks || []).filter(t => t.id !== taskId)
                };
              }
              return col;
            })
          };
        });
      };

      const handleMemberAdded = (newMember) => {
        setProject((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            members: [...(prev.members || []), newMember]
          };
        });
      };

      socket.on('task_created', handleTaskCreated);
      socket.on('task_updated', handleTaskUpdated);
      socket.on('task_moved', handleTaskMoved);
      socket.on('task_deleted', handleTaskDeleted);
      socket.on('member_added', handleMemberAdded);

      return () => {
        socket.emit('leave_project', projectId);
        socket.off('task_created', handleTaskCreated);
        socket.off('task_updated', handleTaskUpdated);
        socket.off('task_moved', handleTaskMoved);
        socket.off('task_deleted', handleTaskDeleted);
        socket.off('member_added', handleMemberAdded);
      };
    }
  }, [socket, projectId]);

  // Handle task drag and drop
  const handleTaskMove = async ({ taskId, sourceColumnId, targetColumnId, sourceIndex, destinationIndex }) => {
    if (!project) return;

    // Optimistic UI update
    const sourceCol = project.columns.find(c => c.id === sourceColumnId);
    const targetCol = project.columns.find(c => c.id === targetColumnId);
    if (!sourceCol || !targetCol) return;

    const sourceTasks = [...(sourceCol.tasks || [])];
    const [movedTask] = sourceTasks.splice(sourceIndex, 1);
    if (!movedTask) return;

    let targetTasks = sourceColumnId === targetColumnId ? sourceTasks : [...(targetCol.tasks || [])];
    targetTasks.splice(destinationIndex, 0, { ...movedTask, columnId: targetColumnId });

    // Build array of ids for order
    const targetTaskIds = targetTasks.map(t => t.id);

    setProject(prev => ({
      ...prev,
      columns: prev.columns.map(col => {
        if (col.id === sourceColumnId && sourceColumnId === targetColumnId) {
          return { ...col, tasks: targetTasks };
        }
        if (col.id === sourceColumnId) {
          return { ...col, tasks: sourceTasks };
        }
        if (col.id === targetColumnId) {
          return { ...col, tasks: targetTasks };
        }
        return col;
      })
    }));

    if (targetCol.title === 'Done') {
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.7 }
      });
    }

    try {
      await api.post('/tasks/move', {
        taskId,
        sourceColumnId,
        targetColumnId,
        newIndex: destinationIndex,
        targetTaskIds
      });
    } catch (err) {
      console.error('Failed to move task:', err);
      fetchProject(); // Revert on failure
    }
  };

  // Quick Task Creation
  const handleQuickCreateTask = async ({ title, columnId }) => {
    try {
      const res = await api.post('/tasks', {
        title,
        columnId,
        projectId
      });

      setProject(prev => ({
        ...prev,
        columns: prev.columns.map(col => {
          if (col.id === columnId) {
            return { ...col, tasks: [...(col.tasks || []), res.data] };
          }
          return col;
        })
      }));
    } catch (err) {
      console.error('Failed to quick create task:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading project board...</span>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
        Project not found or access denied.
      </div>
    );
  }

  // Calculate project metrics
  const allTasks = project.columns?.flatMap(c => c.tasks || []) || [];
  const completedTasks = project.columns?.find(c => c.title === 'Done')?.tasks || [];
  const completionPercentage = allTasks.length > 0 ? Math.round((completedTasks.length / allTasks.length) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-[#090D16]">
      {/* Project Subheader Toolbar */}
      <div className="px-6 py-3.5 border-b border-slate-800/80 bg-[#0E1420]/50 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
        {/* Left Toolbar: View Switcher & Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* View Mode Buttons */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'kanban' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Board</span>
            </button>

            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'list' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>List</span>
            </button>

            <button
              onClick={() => setViewMode('metrics')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'metrics' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>
          </div>

          <div className="h-5 w-[1px] bg-slate-800" />

          {/* Priority Filter */}
          <div className="flex items-center space-x-1">
            <Filter className="w-3.5 h-3.5 text-slate-500 mr-1" />
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          {/* Assignee Filter */}
          <select
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Members</option>
            {project.members?.map(m => (
              <option key={m.userId} value={m.userId}>
                {m.user?.name}
              </option>
            ))}
          </select>
        </div>

        {/* Right Toolbar: Invite Members & Progress Pill */}
        <div className="flex items-center gap-3">
          {/* Progress Pill */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
            <span className="text-xs font-bold text-slate-300">{completionPercentage}% done</span>
          </div>

          {/* Invite Member Button */}
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-indigo-400" />
            <span>Invite</span>
          </button>
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === 'kanban' && (
        <KanbanBoard
          columns={project.columns}
          onTaskMove={handleTaskMove}
          onTaskClick={(task) => setSelectedTask(task)}
          onQuickCreateTask={handleQuickCreateTask}
          filterAssignee={filterAssignee}
          filterPriority={filterPriority}
          searchQuery={searchQuery}
        />
      )}

      {viewMode === 'list' && (
        <div className="flex-1 overflow-y-auto p-6 max-w-5xl mx-auto w-full">
          <div className="bg-[#0E1420] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 bg-[#131B2A]/50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200">Tasks List View</h3>
              <span className="text-xs text-slate-400">{allTasks.length} total tasks</span>
            </div>

            <div className="divide-y divide-slate-800/80">
              {allTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="p-4 flex items-center justify-between hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <div className="flex items-center space-x-4 min-w-0">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      task.priority === 'URGENT' ? 'bg-rose-500/20 text-rose-400' :
                      task.priority === 'HIGH' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-indigo-500/20 text-indigo-400'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-sm font-semibold text-slate-200 truncate">{task.title}</span>
                  </div>

                  <div className="flex items-center space-x-6 text-xs text-slate-400 shrink-0">
                    {task.dueDate && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}

                    {task.assignee && (
                      <div className="flex items-center gap-1.5">
                        <img
                          src={task.assignee.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${task.assignee.name}`}
                          alt={task.assignee.name}
                          className="w-5 h-5 rounded-full object-cover"
                        />
                        <span className="text-slate-300">{task.assignee.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'metrics' && (
        <div className="flex-1 overflow-y-auto p-8 max-w-5xl mx-auto w-full space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#0E1420] border border-slate-800 rounded-3xl p-6 shadow-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Completion Rate</h4>
              <p className="text-3xl font-black text-emerald-400">{completionPercentage}%</p>
              <p className="text-xs text-slate-500 mt-1">{completedTasks.length} of {allTasks.length} tasks finished</p>
            </div>

            <div className="bg-[#0E1420] border border-slate-800 rounded-3xl p-6 shadow-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Team Members</h4>
              <p className="text-3xl font-black text-indigo-400">{project.members?.length || 1}</p>
              <p className="text-xs text-slate-500 mt-1">Collaborating in real-time</p>
            </div>

            <div className="bg-[#0E1420] border border-slate-800 rounded-3xl p-6 shadow-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Urgent Issues</h4>
              <p className="text-3xl font-black text-rose-400">
                {allTasks.filter(t => t.priority === 'URGENT').length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Require immediate attention</p>
            </div>
          </div>

          {/* Member Workload Breakdown */}
          <div className="bg-[#0E1420] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h4 className="text-sm font-bold text-slate-200">Team Workload Distribution</h4>
            <div className="space-y-3">
              {project.members?.map((m) => {
                const memberTasks = allTasks.filter(t => t.assigneeId === m.userId);
                const pct = allTasks.length > 0 ? Math.round((memberTasks.length / allTasks.length) * 100) : 0;
                return (
                  <div key={m.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <img
                          src={m.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user?.name}`}
                          alt={m.user?.name}
                          className="w-5 h-5 rounded-full object-cover"
                        />
                        <span className="font-semibold text-slate-200">{m.user?.name}</span>
                        <span className="text-slate-500 text-[11px]">({m.role})</span>
                      </div>
                      <span className="text-slate-400 font-medium">{memberTasks.length} tasks ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Task Modal Popup */}
      {selectedTask && (
        <TaskModal
          taskId={selectedTask.id}
          projectId={projectId}
          projectMembers={project.members}
          columns={project.columns}
          onClose={() => setSelectedTask(null)}
          onTaskUpdated={(updated) => {
            setProject(prev => ({
              ...prev,
              columns: prev.columns.map(col => ({
                ...col,
                tasks: (col.tasks || []).map(t => (t.id === updated.id ? { ...t, ...updated } : t))
              }))
            }));
          }}
          onTaskDeleted={(deletedId) => {
            setProject(prev => ({
              ...prev,
              columns: prev.columns.map(col => ({
                ...col,
                tasks: (col.tasks || []).filter(t => t.id !== deletedId)
              }))
            }));
          }}
        />
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <InviteMemberModal
          projectId={projectId}
          projectName={project.name}
          onClose={() => setShowInviteModal(false)}
          onMemberAdded={(newMember) => {
            setProject(prev => ({
              ...prev,
              members: [...(prev.members || []), newMember]
            }));
          }}
        />
      )}
    </div>
  );
};
