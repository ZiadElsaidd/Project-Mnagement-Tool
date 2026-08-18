import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Calendar, MessageSquare, AlertCircle, Clock, Tag } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';

const PRIORITY_STYLES = {
  URGENT: {
    bg: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dot: 'bg-rose-500',
    label: 'Urgent'
  },
  HIGH: {
    bg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-500',
    label: 'High'
  },
  MEDIUM: {
    bg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    dot: 'bg-indigo-500',
    label: 'Medium'
  },
  LOW: {
    bg: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    dot: 'bg-slate-500',
    label: 'Low'
  }
};

export const TaskCard = ({ task, index, onClick }) => {
  const priority = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.MEDIUM;

  // Parse tags
  let tags = [];
  try {
    if (task.tags) {
      tags = typeof task.tags === 'string' && (task.tags.startsWith('[') || task.tags.startsWith('{'))
        ? JSON.parse(task.tags)
        : task.tags.split(',').map(t => t.trim());
    }
  } catch (e) {
    tags = [];
  }

  // Format Due Date
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const isOverdue = dueDate && isPast(dueDate) && !isToday(dueDate);
  const isDueToday = dueDate && isToday(dueDate);

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(task)}
          className={`group bg-[#131B2A] border rounded-2xl p-4 mb-3 cursor-pointer select-none transition-all duration-200 ${
            snapshot.isDragging
              ? 'border-indigo-500 shadow-2xl scale-[1.03] rotate-1 ring-2 ring-indigo-500/40 bg-[#172235]'
              : 'border-slate-800/90 hover:border-slate-700 hover:shadow-lg hover:-translate-y-0.5'
          }`}
        >
          {/* Top Row: Priority Badge & Tags */}
          <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${priority.bg}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
              {priority.label}
            </span>

            {/* Tags */}
            <div className="flex items-center gap-1 flex-wrap">
              {tags.slice(0, 2).map((tag, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-medium text-slate-400 border border-slate-700/60"
                >
                  #{tag}
                </span>
              ))}
              {tags.length > 2 && (
                <span className="text-[10px] text-slate-500">+{tags.length - 2}</span>
              )}
            </div>
          </div>

          {/* Task Title */}
          <h4 className="text-sm font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors leading-snug line-clamp-2 mb-1.5">
            {task.title}
          </h4>

          {/* Optional Task Description */}
          {task.description && (
            <p className="text-xs text-slate-400 line-clamp-2 mb-3 leading-relaxed">
              {task.description}
            </p>
          )}

          {/* Card Footer: Due Date, Comments, Assignee */}
          <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-800/60 text-xs">
            <div className="flex items-center gap-3">
              {/* Due Date */}
              {dueDate && (
                <div
                  className={`flex items-center gap-1 text-[11px] font-medium ${
                    isOverdue
                      ? 'text-rose-400'
                      : isDueToday
                      ? 'text-amber-400'
                      : 'text-slate-400'
                  }`}
                  title={isOverdue ? 'Overdue!' : isDueToday ? 'Due today' : 'Due date'}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{format(dueDate, 'MMM d')}</span>
                </div>
              )}

              {/* Comments Count */}
              {(task._count?.comments > 0 || (task.comments && task.comments.length > 0)) && (
                <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{task._count?.comments || task.comments?.length}</span>
                </div>
              )}
            </div>

            {/* Assignee Avatar */}
            {task.assignee ? (
              <img
                src={task.assignee.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${task.assignee.name}`}
                alt={task.assignee.name}
                title={`Assigned to ${task.assignee.name}`}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-700 hover:ring-indigo-400 transition-all"
              />
            ) : (
              <div 
                className="w-6 h-6 rounded-full border border-dashed border-slate-600 text-[10px] text-slate-500 flex items-center justify-center"
                title="Unassigned"
              >
                ?
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
};
