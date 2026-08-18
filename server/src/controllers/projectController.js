const prisma = require('../prisma');

// Default columns created for new projects
const DEFAULT_COLUMNS = [
  { title: 'To Do', order: 0 },
  { title: 'In Progress', order: 1 },
  { title: 'In Review', order: 2 },
  { title: 'Done', order: 3 }
];

exports.createProject = async (req, res) => {
  try {
    const { name, description, color } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    // Create project with default columns and add owner as member
    const project = await prisma.project.create({
      data: {
        name,
        description,
        color: color || '#6366f1',
        ownerId: userId,
        members: {
          create: {
            userId: userId,
            role: 'OWNER'
          }
        },
        columns: {
          create: DEFAULT_COLUMNS
        }
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } }
          }
        },
        columns: {
          orderBy: { order: 'asc' }
        }
      }
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: 'Failed to create project', error: error.message });
  }
};

exports.getProjects = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get projects where user is owner or member
    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } }
        ]
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } }
          }
        },
        _count: {
          select: { tasks: true, columns: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Failed to fetch projects', error: error.message });
  }
};

exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } }
          }
        },
        columns: {
          orderBy: { order: 'asc' },
          include: {
            tasks: {
              orderBy: { order: 'asc' },
              include: {
                assignee: { select: { id: true, name: true, email: true, avatar: true } },
                creator: { select: { id: true, name: true, email: true, avatar: true } },
                _count: { select: { comments: true } }
              }
            }
          }
        }
      }
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check user membership
    const isMember = project.members.some(m => m.userId === userId) || project.ownerId === userId;
    if (!isMember) {
      return res.status(403).json({ message: 'Access denied to this project' });
    }

    res.json(project);
  } catch (error) {
    console.error('Get project by id error:', error);
    res.status(500).json({ message: 'Failed to fetch project', error: error.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, color } = req.body;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (project.ownerId !== userId) {
      const member = await prisma.projectMember.findFirst({
        where: { projectId: id, userId, role: 'ADMIN' }
      });
      if (!member) return res.status(403).json({ message: 'Only project owner or admin can update settings' });
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(color && { color })
      }
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update project', error: error.message });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (project.ownerId !== userId) {
      return res.status(403).json({ message: 'Only the project owner can delete this project' });
    }

    await prisma.project.delete({ where: { id } });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete project', error: error.message });
  }
};

exports.addMember = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { email, role = 'MEMBER' } = req.body;
    const userId = req.user.id;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: true }
    });

    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Check permission
    const isOwnerOrAdmin = project.ownerId === userId || project.members.some(m => m.userId === userId && m.role === 'ADMIN');
    if (!isOwnerOrAdmin) {
      return res.status(403).json({ message: 'You do not have permission to invite members' });
    }

    const targetUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    });

    if (!targetUser) {
      return res.status(404).json({ message: 'No registered user found with this email' });
    }

    const alreadyMember = project.members.some(m => m.userId === targetUser.id);
    if (alreadyMember) {
      return res.status(400).json({ message: 'User is already a member of this project' });
    }

    const member = await prisma.projectMember.create({
      data: {
        projectId: id,
        userId: targetUser.id,
        role
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } }
      }
    });

    // Create a notification for the invited user
    await prisma.notification.create({
      data: {
        userId: targetUser.id,
        title: 'Project Invitation',
        message: `${req.user.name} added you to project "${project.name}"`,
        type: 'PROJECT_INVITE',
        link: `/projects/${project.id}`
      }
    });

    // If socket io instance is available
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${targetUser.id}`).emit('notification', {
        title: 'Project Invitation',
        message: `${req.user.name} added you to project "${project.name}"`
      });
      io.to(`project_${id}`).emit('member_added', member);
    }

    res.status(201).json(member);
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ message: 'Failed to add member', error: error.message });
  }
};

exports.removeMember = async (req, res) => {
  try {
    const { id, memberId } = req.params; // project id, member id
    const userId = req.user.id;

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (project.ownerId !== userId) {
      return res.status(403).json({ message: 'Only project owner can remove members' });
    }

    await prisma.projectMember.delete({
      where: { id: memberId }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${id}`).emit('member_removed', { memberId });
    }

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to remove member', error: error.message });
  }
};
