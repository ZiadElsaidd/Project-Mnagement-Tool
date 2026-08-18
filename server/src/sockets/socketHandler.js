const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log('⚡ Client connected to socket:', socket.id);

    // Join user's private notification room
    socket.on('join_user', (userId) => {
      if (userId) {
        socket.join(`user_${userId}`);
        console.log(`User ${userId} joined room user_${userId}`);
      }
    });

    // Join project room for live board updates
    socket.on('join_project', (projectId) => {
      if (projectId) {
        socket.join(`project_${projectId}`);
        console.log(`Socket ${socket.id} joined project_${projectId}`);
      }
    });

    // Leave project room
    socket.on('leave_project', (projectId) => {
      if (projectId) {
        socket.leave(`project_${projectId}`);
        console.log(`Socket ${socket.id} left project_${projectId}`);
      }
    });

    // Typing in comments
    socket.on('typing_comment', ({ projectId, taskId, userName }) => {
      socket.to(`project_${projectId}`).emit('user_typing_comment', { taskId, userName });
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
};

module.exports = socketHandler;
