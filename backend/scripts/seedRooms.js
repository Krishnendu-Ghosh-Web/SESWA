import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Chat from '../models/Chat.model.js';

dotenv.config();

const seedRooms = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    // Default chat rooms
    const defaultRooms = [
      {
        type: 'room',
        name: 'General',
        description: 'General discussion for all members',
        roomType: 'general',
        allowedUserTypes: ['student', 'alumni', 'representative', 'admin'],
        participants: [],
        admins: []
      },
      {
        type: 'room',
        name: 'Students',
        description: 'Chat room for current students',
        roomType: 'students',
        allowedUserTypes: ['student', 'admin'],
        participants: [],
        admins: []
      },
      {
        type: 'room',
        name: 'Alumni',
        description: 'Chat room for alumni members',
        roomType: 'alumni',
        allowedUserTypes: ['alumni', 'admin'],
        participants: [],
        admins: []
      },
      {
        type: 'room',
        name: 'Representatives',
        description: 'Chat room for college representatives',
        roomType: 'representatives',
        allowedUserTypes: ['representative', 'admin'],
        participants: [],
        admins: []
      },
      {
        type: 'room',
        name: 'Admins',
        description: 'Private chat room for administrators',
        roomType: 'admins',
        allowedUserTypes: ['admin'],
        participants: [],
        admins: []
      }
    ];

    // Create rooms if they don't exist
    for (const roomData of defaultRooms) {
      const existingRoom = await Chat.findOne({
        type: 'room',
        name: roomData.name
      });

      if (!existingRoom) {
        await Chat.create(roomData);
        console.log(`✅ Created room: ${roomData.name}`);
      } else {
        console.log(`⚠️  Room already exists: ${roomData.name}`);
      }
    }

    console.log('✅ Default chat rooms seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding rooms:', error);
    process.exit(1);
  }
};

seedRooms();

