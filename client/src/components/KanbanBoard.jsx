import React, { useState } from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { TaskCard } from './TaskCard';
import { Plus, MoreHorizontal, CheckCircle2, ListTodo, PlayCircle, Eye } from 'lucide-react';

const COLUMN_THEMES = {
  'To Do': {
    accent: 'bg-slate-400',
    border: 'border-slate-700/80',
    icon: ListTodo,
    tagColor: 'text-slate-400 bg-slate-800/80'
  },
  'In Progress': {
    accent: 'bg-indigo-500',
    border: 'border-indigo-500/30',
    icon: PlayCircle,
    tagColor: 'text-indigo-400 bg-indigo-500/10'
  },
  'In Review': {
    accent: 'bg-amber-500',
    border: 'border-amber-500/30',
    icon: Eye,
    tagColor: 'text-amber-400 bg-amber-500/10'
  },
  'Done': {
    accent: 'bg-emerald-500',
    border: 'border-emerald-500/30',
    icon: CheckCircle2,
    tagColor: 'text-emerald-400 bg-emerald-500/10'
  }
};

export const KanbanBoard = ({ 
  columns = [], 
  onTaskMove, 
  onTaskClick, 
  onQuickCreateTask,
  filterAssignee,
  filterPriority,
  searchQuery
}) => {
  const [quickAddColumnId, setQuickAddColumnId] = useState(null);
  const [quickTitle, setQuickTitle] = useState('');

  const handleDragEnd = (result) => {
    const { source, destination, draggableId } = result;

    // Dropped outside a valid droppable
    if (!destination) return;

    // Dropped in same place
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    onTaskMove({
      taskId: draggableId,
      sourceColumnId: source.droppableId,
      targetColumnId: destination.droppableId,
      sourceIndex: source.index,
      destinationIndex: destination.index
    });
  };

  const handleQuickAddSubmit = (columnId) => {
    if (!quickTitle.trim()) return;
    onQuickCreateTask({
      title: quickTitle.trim(),
      columnId
    });
    setQuickTitle('');
    setQuickAddColumnId(null);
  };

  // Helper to filter tasks
  const filterTasks = (tasks = []) => {
    return tasks.filter((task) => {
      // Search text filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = task.description?.toLowerCase().includes(query);
        const matchesTags = task.tags?.toLowerCase().includes(query);
        const matchesAssignee = task.assignee?.name.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesTags && !matchesAssignee) return false;
      }

      // Priority filter
      if (filterPriority && filterPriority !== 'ALL') {
        if (task.priority !== filterPriority) return false;
      }

      // Assignee filter
      if (filterAssignee && filterAssignee !== 'ALL') {
        if (task.assigneeId !== filterAssignee) return false;
      }

      return true;
    });
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex-1 overflow-x-auto p-6 flex gap-6 items-start h-[calc(100vh-8.5rem)]">
        {columns.map((column) => {
          const theme = COLUMN_THEMES[column.title] || {
            accent: 'bg-indigo-500',
            border: 'border-slate-700/80',
            icon: ListTodo,
            tagColor: 'text-indigo-400 bg-indigo-500/10'
          };
          const Icon = theme.icon;
          const filteredTasks = filterTasks(column.tasks);

          return (
            <div
              key={column.id}
              className="w-80 shrink-0 bg-[#0E1420]/80 rounded-2xl border border-slate-800/80 flex flex-col max-h-full shadow-lg backdrop-blur-sm"
            >
              {/* Column Header */}
              <div className="p-4 flex items-center justify-between border-b border-slate-800/60">
                <div className="flex items-center space-x-2.5">
                  <div className={`w-2 h-2 rounded-full ${theme.accent}`} />
                  <Icon className="w-4 h-4 text-slate-400" />
                  <h3 className="font-bold text-sm text-slate-200 tracking-tight">{column.title}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${theme.tagColor}`}>
                    {filteredTasks.length}
                  </span>
                </div>

                <button
                  onClick={() => setQuickAddColumnId(column.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                  title="Add task"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Tasks List Drop Area */}
              <Droppable droppableId={column.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 overflow-y-auto p-3 transition-colors duration-200 min-h-[120px] ${
                      snapshot.isDraggingOver ? 'bg-indigo-950/20 ring-1 ring-indigo-500/30 rounded-xl' : ''
                    }`}
                  >
                    {filteredTasks.map((task, index) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        index={index}
                        onClick={onTaskClick}
                      />
                    ))}
                    {provided.placeholder}

                    {filteredTasks.length === 0 && !snapshot.isDraggingOver && (
                      <div className="py-8 text-center border-2 border-dashed border-slate-800/60 rounded-xl text-slate-500 text-xs">
                        No tasks in this column
                      </div>
                    )}
                  </div>
                )}
              </Droppable>

              {/* Quick Add Task Input / Button */}
              <div className="p-3 border-t border-slate-800/60">
                {quickAddColumnId === column.id ? (
                  <div className="space-y-2 animate-fade-in">
                    <textarea
                      autoFocus
                      placeholder="What needs to be done?"
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleQuickAddSubmit(column.id);
                        }
                        if (e.key === 'Escape') {
                          setQuickAddColumnId(null);
                          setQuickTitle('');
                        }
                      }}
                      className="w-full bg-[#131B2A] border border-indigo-500/50 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                      rows={2}
                    />
                    <div className="flex items-center space-x-2 justify-end">
                      <button
                        onClick={() => {
                          setQuickAddColumnId(null);
                          setQuickTitle('');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleQuickAddSubmit(column.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30"
                      >
                        Add Card
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setQuickAddColumnId(column.id)}
                    className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Task</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
};
