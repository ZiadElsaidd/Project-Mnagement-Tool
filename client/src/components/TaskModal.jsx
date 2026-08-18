import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { 
  X, 
  Trash2, 
  Calendar, 
  User, 
  Tag, 
  MessageSquare, 
  Send, 
  Check, 
  AlertCircle,
  Clock,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { format } from 'date-fns';

const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const TaskModal = ({ 
  taskId, 
  projectId, 
  projectMembers = [], 
  columns = [], 
  onClose, 
  onTaskUpdated, 
  onTaskDeleted 
}) => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [columnId, setColumnId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);

  // Comments states
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const commentsEndRef = useRef(null);

  // Fetch full task data
  useEffect(() => {
    const fetchTask = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/tasks/${taskId}`);
        const data = res.data;
        setTask(data);
        setTitle(data.title || '');
        setDescription(data.description || '');
        setPriority(data.priority || 'MEDIUM');
        setColumnId(data.columnId || '');
        setAssigneeId(data.assigneeId || '');
        setDueDate(data.dueDate ? new Date(data.dueDate).toISOString().split('T')[0] : '');
        setComments(data.comments || []);

        // Parse tags
        try {
          if (data.tags) {
            setTags(typeof data.tags === 'string' && (data.tags.startsWith('[') || data.tags.startsWith('{'))
              ? JSON.parse(data.tags)
              : data.tags.split(',').map(t => t.trim()));
          } else {
            setTags([]);
          }
        } catch (e) {
          setTags([]);
        }
      } catch (err) {
        console.error('Failed to load task details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (taskId) fetchTask();
  }, [taskId]);

  // Real-time socket comment listener for this task
  useEffect(() => {
    if (socket) {
      const handleNewComment = ({ taskId: cTaskId, comment }) => {
        if (cTaskId === taskId) {
          setComments((prev) => {
            if (prev.some(c => c.id === comment.id)) return prev;
            return [...prev, comment];
          });
        }
      };

      const handleCommentDeleted = ({ taskId: cTaskId, commentId }) => {
        if (cTaskId === taskId) {
          setComments((prev) => prev.filter(c => c.id !== commentId));
        }
      };

      socket.on('new_comment', handleNewComment);
      socket.on('comment_deleted', handleCommentDeleted);

      return () => {
        socket.off('new_comment', handleNewComment);
        socket.off('comment_deleted', handleCommentDeleted);
      };
    }
  }, [socket, taskId]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  // Update task changes on blur or change
  const handleSaveChanges = async (overrides = {}) => {
    try {
      setSaving(true);
      const payload = {
        title: overrides.title !== undefined ? overrides.title : title,
        description: overrides.description !== undefined ? overrides.description : description,
        priority: overrides.priority !== undefined ? overrides.priority : priority,
        columnId: overrides.columnId !== undefined ? overrides.columnId : columnId,
        assigneeId: overrides.assigneeId !== undefined ? overrides.assigneeId : assigneeId,
        dueDate: overrides.dueDate !== undefined ? overrides.dueDate : (dueDate || null),
        tags: overrides.tags !== undefined ? overrides.tags : tags
      };

      const res = await api.put(`/tasks/${taskId}`, payload);
      setTask(res.data);
      onTaskUpdated(res.data);
    } catch (err) {
      console.error('Failed to save task:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim().replace(/^#/, '');
      if (!tags.includes(newTag)) {
        const newTags = [...tags, newTag];
        setTags(newTags);
        handleSaveChanges({ tags: newTags });
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    const newTags = tags.filter(t => t !== tagToRemove);
    setTags(newTags);
    handleSaveChanges({ tags: newTags });
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;

    try {
      setSubmittingComment(true);
      const res = await api.post(`/comments/task/${taskId}`, { content: commentText.trim() });
      setComments((prev) => [...prev, res.data]);
      setCommentText('');
    } catch (err) {
      console.error('Failed to post comment:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter(c => c.id !== commentId));
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  const handleDeleteTask = async () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await api.delete(`/tasks/${taskId}`);
        onTaskDeleted(taskId);
        onClose();
      } catch (err) {
        console.error('Failed to delete task:', err);
      }
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="bg-[#131B2A] p-8 rounded-2xl border border-slate-800 text-slate-300 text-sm animate-pulse">
          Loading task details...
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div 
        className="w-full max-w-4xl bg-[#0E1420] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between bg-[#131B2A]/50">
          <div className="flex items-center space-x-3">
            <span className="text-xs font-semibold text-slate-400">Status:</span>
            <select
              value={columnId}
              onChange={(e) => {
                const newCol = e.target.value;
                setColumnId(newCol);
                handleSaveChanges({ columnId: newCol });
              }}
              className="bg-slate-800 text-slate-200 text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleDeleteTask}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
              title="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body - 2 Columns (Main info + Sidebar metadata) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-800/80">
          {/* Main Left Section (Title, Description, Comments) */}
          <div className="lg:col-span-2 p-6 space-y-6">
            {/* Title Input */}
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => handleSaveChanges()}
                placeholder="Task title..."
                className="w-full bg-transparent text-xl sm:text-2xl font-bold text-slate-100 placeholder-slate-500 focus:outline-none border-b border-transparent focus:border-indigo-500 transition-all pb-1"
              />
            </div>

            {/* Description Area */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => handleSaveChanges()}
                placeholder="Add more details, links, or specifications..."
                rows={4}
                className="w-full bg-[#131B2A]/70 border border-slate-800 rounded-2xl p-3.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-y leading-relaxed"
              />
            </div>

            {/* Tags section */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Tags & Labels
              </label>
              <div className="flex flex-wrap gap-2 items-center">
                {tags.map((tag, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium"
                  >
                    #{tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-rose-400 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder="+ Add tag (Enter)"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  className="bg-slate-800/80 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 px-3 py-1 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Comments Thread Section */}
            <div className="pt-4 border-t border-slate-800/80 space-y-4">
              <div className="flex items-center space-x-2 text-slate-200 font-bold text-sm">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>Discussion ({comments.length})</span>
              </div>

              {/* Comments Timeline */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {comments.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">
                    No comments yet. Start the conversation!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="bg-[#131B2A]/90 border border-slate-800/90 rounded-2xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <img
                            src={comment.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${comment.user?.name}`}
                            alt={comment.user?.name}
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="text-xs font-semibold text-slate-200">
                            {comment.user?.name}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                          </span>
                        </div>

                        {comment.userId === user?.id && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                            title="Delete comment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 pl-8 leading-relaxed whitespace-pre-wrap">
                        {comment.content}
                      </p>
                    </div>
                  ))
                )}
                <div ref={commentsEndRef} />
              </div>

              {/* Comment Input */}
              <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 bg-[#131B2A] border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || submittingComment}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md shadow-indigo-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>

          {/* Sidebar Right Section (Priority, Due Date, Assignee, Creator) */}
          <div className="p-6 space-y-6 bg-[#0B0F17]/40">
            {/* Priority Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => {
                  const newPri = e.target.value;
                  setPriority(newPri);
                  handleSaveChanges({ priority: newPri });
                }}
                className="w-full bg-[#131B2A] border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Assignee
              </label>
              <select
                value={assigneeId}
                onChange={(e) => {
                  const newAssignee = e.target.value;
                  setAssigneeId(newAssignee);
                  handleSaveChanges({ assigneeId: newAssignee });
                }}
                className="w-full bg-[#131B2A] border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="">Unassigned</option>
                {projectMembers.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user?.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const newDate = e.target.value;
                  setDueDate(newDate);
                  handleSaveChanges({ dueDate: newDate });
                }}
                className="w-full bg-[#131B2A] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Task Meta Info */}
            <div className="pt-4 border-t border-slate-800/80 space-y-2 text-[11px] text-slate-400">
              <div className="flex justify-between">
                <span>Created by:</span>
                <span className="text-slate-200 font-medium">{task?.creator?.name || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span>Created on:</span>
                <span className="text-slate-300">{task?.createdAt ? format(new Date(task.createdAt), 'MMM d, yyyy') : '-'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
