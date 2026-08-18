const prisma = require('../prisma');

exports.createTask = async (req, res) => {
  try {
    const { title, description, priority = 'MEDIUM', dueDate, tags, columnId, projectId, assigneeId } = req.body;
    const userId = req.user.id;

    if (!title || !columnId || !projectId) {
      return res.status(400).json({ message: 'Title, columnId, and projectId are required' });
    }

    // Get current highest order in column to append to bottom
    const lastTask = await prisma.task.findFirst({
      where: { columnId },
      orderBy: { order: 'desc' }
    });
    const order = lastTask ? lastTask.order + 1 : 0;

    const task = await prisma.task.create({
      data: {
        title,
        description,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
        tags: tags ? (typeof tags === 'string' ? tags : JSON.stringify(tags)) : null,
        order,
        columnId,
        projectId,
        creatorId: userId,
        assigneeId: assigneeId || null
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        creator: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { comments: true } }
      }
    });

    // Notify assignee if assigned to someone else
    if (assigneeId && assigneeId !== userId) {
      const project = await prisma.project.findUnique({ where: { id: projectId } });
      await prisma.notification.create({
        data: {
          userId: assigneeId,
          title: 'New Task Assigned',
          message: `${req.user.name} assigned you to "${title}" in "${project?.name || 'project'}"`,
          type: 'TASK_ASSIGNED',
          link: `/projects/${projectId}`
        }
      });

      const io = req.app.get('io');
      if (io) {
        io.to(`user_${assigneeId}`).emit('notification', {
          title: 'New Task Assigned',
          message: `${req.user.name} assigned you to "${title}"`
        });
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${projectId}`).emit('task_created', task);
    }

    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Failed to create task', error: error.message });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        creator: { select: { id: true, name: true, email: true, avatar: true } },
        column: true,
        project: {
          include: {
            members: {
              include: {
                user: { select: { id: true, name: true, email: true, avatar: true } }
              }
            }
          }
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } }
          }
        }
      }
    });

    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch task', error: error.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, priority, dueDate, tags, assigneeId, columnId } = req.body;
    const userId = req.user.id;

    const oldTask = await prisma.task.findUnique({
      where: { id },
      include: { project: true }
    });

    if (!oldTask) return res.status(404).json({ message: 'Task not found' });

    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(priority && { priority }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(tags !== undefined && { tags: typeof tags === 'string' ? tags : JSON.stringify(tags) }),
        ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
        ...(columnId && { columnId })
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        creator: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { comments: true } }
      }
    });

    // Notify if assignee changed
    if (assigneeId && assigneeId !== oldTask.assigneeId && assigneeId !== userId) {
      await prisma.notification.create({
        data: {
          userId: assigneeId,
          title: 'Task Assigned',
          message: `${req.user.name} assigned you to task "${updatedTask.title}"`,
          type: 'TASK_ASSIGNED',
          link: `/projects/${oldTask.projectId}`
        }
      });

      const io = req.app.get('io');
      if (io) {
        io.to(`user_${assigneeId}`).emit('notification', {
          title: 'Task Assigned',
          message: `${req.user.name} assigned you to "${updatedTask.title}"`
        });
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${oldTask.projectId}`).emit('task_updated', updatedTask);
    }

    res.json(updatedTask);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Failed to update task', error: error.message });
  }
};

exports.moveTask = async (req, res) => {
  try {
    const { taskId, sourceColumnId, targetColumnId, newIndex, targetTaskIds } = req.body;

    if (!taskId || !targetColumnId) {
      return res.status(400).json({ message: 'taskId and targetColumnId are required' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { column: true, project: true }
    });

    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Update target tasks orders if list provided
    if (Array.isArray(targetTaskIds) && targetTaskIds.length > 0) {
      await prisma.$transaction(
        targetTaskIds.map((id, index) =>
          prisma.task.update({
            where: { id },
            data: {
              columnId: targetColumnId,
              order: index
            }
          })
        )
      );
    } else {
      await prisma.task.update({
        where: { id: taskId },
        data: {
          columnId: targetColumnId,
          order: newIndex !== undefined ? newIndex : 0
        }
      });
    }

    const updatedTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        creator: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { comments: true } }
      }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.projectId}`).emit('task_moved', {
        taskId,
        sourceColumnId,
        targetColumnId,
        newIndex,
        targetTaskIds,
        task: updatedTask,
        userId: req.user.id
      });
    }

    res.json({ message: 'Task moved successfully', task: updatedTask });
  } catch (error) {
    console.error('Move task error:', error);
    res.status(500).json({ message: 'Failed to move task', error: error.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    await prisma.task.delete({ where: { id } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.projectId}`).emit('task_deleted', {
        taskId: id,
        columnId: task.columnId
      });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
};
