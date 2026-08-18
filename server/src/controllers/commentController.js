const prisma = require('../prisma');

exports.getCommentsByTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    const comments = await prisma.comment.findMany({
      where: { taskId },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch comments', error: error.message });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content cannot be empty' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true }
    });

    if (!task) return res.status(404).json({ message: 'Task not found' });

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        taskId,
        userId
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    // Notify task assignee / creator if they aren't the comment author
    const recipientsToNotify = new Set();
    if (task.assigneeId && task.assigneeId !== userId) recipientsToNotify.add(task.assigneeId);
    if (task.creatorId && task.creatorId !== userId) recipientsToNotify.add(task.creatorId);

    for (const recipientId of recipientsToNotify) {
      await prisma.notification.create({
        data: {
          userId: recipientId,
          title: 'New Comment',
          message: `${req.user.name} commented on "${task.title}": "${content.length > 50 ? content.substring(0, 47) + '...' : content}"`,
          type: 'COMMENT_ADDED',
          link: `/projects/${task.projectId}`
        }
      });

      const io = req.app.get('io');
      if (io) {
        io.to(`user_${recipientId}`).emit('notification', {
          title: 'New Comment',
          message: `${req.user.name} commented on "${task.title}"`
        });
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.projectId}`).emit('new_comment', {
        taskId,
        comment
      });
    }

    res.status(201).json(comment);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Failed to add comment', error: error.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const comment = await prisma.comment.findUnique({
      where: { id },
      include: { task: true }
    });

    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    if (comment.userId !== userId) {
      return res.status(403).json({ message: 'You can only delete your own comments' });
    }

    await prisma.comment.delete({ where: { id } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${comment.task.projectId}`).emit('comment_deleted', {
        commentId: id,
        taskId: comment.taskId
      });
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete comment', error: error.message });
  }
};
