require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');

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

async function seed() {
  try {
    await connectDB();
    const count = await Doctor.countDocuments();
    if (count > 0) {
      console.log(`Doctors already seeded (${count} found). Skipping insert.`);
    } else {
      const inserted = await Doctor.insertMany(sampleDoctors);
      console.log(`Seeded ${inserted.length} doctors:`);
      inserted.forEach((doc) => {
        console.log(`- ${doc.name} (${doc.specialization}) | Fee: ₹${doc.consultationFee} | Available: ${doc.isAvailable}`);
      });
    }
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
