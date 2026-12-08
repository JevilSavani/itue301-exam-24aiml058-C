require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const sampleDoctors = [
  {
    name: 'Dr. Asha Mehta',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiologist',
    consultationFee: 800,
    isAvailable: true
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatologist',
    consultationFee: 600,
    isAvailable: false
  }
];

const sampleUsers = [
  {
    name: 'Demo Patient',
    email: 'patient@medislot.com',
    password: 'Password@123',
    phone: '9876543214',
    role: 'patient'
  },
  {
    name: 'Dr. Asha Mehta',
    email: 'asha@medislot.com',
    password: 'Password@123',
    phone: '9876543211',
    role: 'doctor'
  },
  {
    name: 'Dr. Priya Sharma',
    email: 'priya@medislot.com',
    password: 'Password@123',
    phone: '9876543212',
    role: 'doctor'
  },
  {
    name: 'Dr. Rohan Patel',
    email: 'rohan@medislot.com',
    password: 'Password@123',
    phone: '9876543213',
    role: 'doctor'
  },
  {
    name: 'Clinic Admin',
    email: 'admin@medislot.com',
    password: 'Password@123',
    phone: '9876543210',
    role: 'admin'
  }
];

async function seed() {
  try {
    await connectDB();

    const doctorCount = await Doctor.countDocuments();
    if (doctorCount > 0) {
      console.log(`Doctors already seeded (${doctorCount} found). Skipping insert.`);
    } else {
      const inserted = await Doctor.insertMany(sampleDoctors);
      console.log(`Seeded ${inserted.length} doctors:`);
      inserted.forEach((doc) => {
        console.log(`- ${doc.name} (${doc.specialization}) | Fee: ₹${doc.consultationFee} | Available: ${doc.isAvailable}`);
      });
    }

    for (const u of sampleUsers) {
      const exists = await User.findOne({ email: u.email });
      if (exists) {
        console.log(`User ${u.email} (${u.role}) already exists. Skipping.`);
      } else {
        const hashedPassword = await bcrypt.hash(u.password, 10);
        await User.create({
          name: u.name,
          email: u.email,
          password: hashedPassword,
          phone: u.phone,
          role: u.role
        });
        console.log(`Seeded ${u.role} user: ${u.email}`);
      }
    }
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
