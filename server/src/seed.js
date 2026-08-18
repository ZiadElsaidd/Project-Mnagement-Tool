require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('./prisma');

async function main() {
  console.log('🌱 Seeding database with demo users, projects, and tasks...');

  // Clean old data
  await prisma.notification.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.column.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Demo Users
  const user1 = await prisma.user.create({
    data: {
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    }
  });

  const user2 = await prisma.user.create({
    data: {
      name: 'Sarah Connor',
      email: 'sarah@example.com',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
    }
  });

  const user3 = await prisma.user.create({
    data: {
      name: 'David Chen',
      email: 'david@example.com',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
    }
  });

  // 2. Create Demo Project 1: "SaaS Platform Redesign"
  const project1 = await prisma.project.create({
    data: {
      name: 'SaaS Platform Redesign',
      description: 'Complete overhaul of the web app interface with modern design tokens, real-time collaboration, and improved UX.',
      color: '#6366f1',
      ownerId: user1.id,
      members: {
        create: [
          { userId: user1.id, role: 'OWNER' },
          { userId: user2.id, role: 'ADMIN' },
          { userId: user3.id, role: 'MEMBER' }
        ]
      },
      columns: {
        create: [
          { title: 'To Do', order: 0 },
          { title: 'In Progress', order: 1 },
          { title: 'In Review', order: 2 },
          { title: 'Done', order: 3 }
        ]
      }
    },
    include: { columns: true }
  });

  const cols1 = project1.columns.reduce((acc, col) => {
    acc[col.title] = col.id;
    return acc;
  }, {});

  // 3. Create Tasks in Project 1
  const task1 = await prisma.task.create({
    data: {
      title: 'Design Dark Mode Design System',
      description: 'Define HSL color palettes, typography tokens, elevation shadows, and component states.',
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      tags: JSON.stringify(['Design', 'UI/UX', 'Figma']),
      order: 0,
      columnId: cols1['In Progress'],
      projectId: project1.id,
      creatorId: user1.id,
      assigneeId: user2.id
    }
  });

  const task2 = await prisma.task.create({
    data: {
      title: 'Implement WebSocket Real-Time Sync',
      description: 'Integrate Socket.io on backend and frontend for instant board updates and notifications.',
      priority: 'URGENT',
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      tags: JSON.stringify(['Backend', 'Socket.io', 'Realtime']),
      order: 0,
      columnId: cols1['In Review'],
      projectId: project1.id,
      creatorId: user2.id,
      assigneeId: user3.id
    }
  });

  const task3 = await prisma.task.create({
    data: {
      title: 'Setup Database Migrations & Relations',
      description: 'Configure Prisma schema with SQLite/Postgres for Users, Projects, Columns, Tasks and Comments.',
      priority: 'MEDIUM',
      dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      tags: JSON.stringify(['Database', 'Prisma']),
      order: 0,
      columnId: cols1['Done'],
      projectId: project1.id,
      creatorId: user1.id,
      assigneeId: user1.id
    }
  });

  const task4 = await prisma.task.create({
    data: {
      title: 'Add Drag-and-Drop Kanban Board',
      description: 'Allow smooth reordering of cards within columns and dragging across columns.',
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      tags: JSON.stringify(['Frontend', 'React', 'DnD']),
      order: 0,
      columnId: cols1['To Do'],
      projectId: project1.id,
      creatorId: user1.id,
      assigneeId: user2.id
    }
  });

  // 4. Add comments to task 1 & 2
  await prisma.comment.create({
    data: {
      content: 'I have uploaded the initial color palette draft in Figma. Please review when free!',
      taskId: task1.id,
      userId: user2.id
    }
  });

  await prisma.comment.create({
    data: {
      content: 'Looks awesome! The high-contrast dark mode is crisp.',
      taskId: task1.id,
      userId: user1.id
    }
  });

  await prisma.comment.create({
    data: {
      content: 'Sockets are connected and tested with latency under 15ms.',
      taskId: task2.id,
      userId: user3.id
    }
  });

  // 5. Create Demo Project 2: "Mobile App Launch"
  await prisma.project.create({
    data: {
      name: 'Mobile App Launch',
      description: 'Preparing iOS and Android app release, App Store assets, and analytics.',
      color: '#10b981',
      ownerId: user2.id,
      members: {
        create: [
          { userId: user2.id, role: 'OWNER' },
          { userId: user1.id, role: 'MEMBER' }
        ]
      },
      columns: {
        create: [
          { title: 'To Do', order: 0 },
          { title: 'In Progress', order: 1 },
          { title: 'In Review', order: 2 },
          { title: 'Done', order: 3 }
        ]
      }
    }
  });

  // Notifications
  await prisma.notification.create({
    data: {
      userId: user1.id,
      title: 'Task Assigned',
      message: 'You have been assigned to "Setup Database Migrations & Relations"',
      type: 'TASK_ASSIGNED',
      link: `/projects/${project1.id}`
    }
  });

  console.log('✅ Seeding completed successfully!');
  console.log('Test Accounts:');
  console.log('1. alex@example.com / password123');
  console.log('2. sarah@example.com / password123');
  console.log('3. david@example.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
