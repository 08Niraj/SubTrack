import bcrypt from "bcrypt";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Subscription } from "../models/Subscription.js";
import { User } from "../models/User.js";
import { addUTCDays, getUTCToday } from "./billingDates.js";

const SALT_ROUNDS = 10;

// Helper to get a UTC date relative to today (negative = past, positive = future)
const daysFromToday = (offset) => {
  return addUTCDays(getUTCToday(), offset);
};

const demoUsers = [
  {
    name: "Aarav Sharma",
    email: "aarav@subtrack.dev",
    password: "Password123",
    defaultCurrency: "INR",
    subscriptions: [
      {
        name: "Netflix Standard",
        amount: 499,
        currency: "INR",
        category: "Entertainment",
        billingCycle: "monthly",
        startDate: daysFromToday(-180),
        nextBillingDate: daysFromToday(3),
        reminderDaysBefore: 3,
        paymentMethod: "HDFC Credit Card",
        status: "active",
      },
      {
        name: "Spotify Individual",
        amount: 119,
        currency: "INR",
        category: "Entertainment",
        billingCycle: "monthly",
        startDate: daysFromToday(-240),
        nextBillingDate: daysFromToday(12),
        reminderDaysBefore: 2,
        paymentMethod: "UPI AutoPay",
        status: "active",
      },
      {
        name: "Notion Plus",
        amount: 850,
        currency: "INR",
        category: "Productivity",
        billingCycle: "monthly",
        startDate: daysFromToday(-90),
        nextBillingDate: daysFromToday(8),
        reminderDaysBefore: 3,
        paymentMethod: "ICICI Debit Card",
        status: "active",
      },
      {
        name: "DigitalOcean Droplet",
        amount: 540,
        currency: "INR",
        category: "Cloud & Hosting",
        billingCycle: "monthly",
        startDate: daysFromToday(-300),
        nextBillingDate: daysFromToday(20),
        reminderDaysBefore: 5,
        paymentMethod: "HDFC Credit Card",
        status: "active",
      },
      {
        name: "Microsoft 365 Personal",
        amount: 4899,
        currency: "INR",
        category: "Software",
        billingCycle: "yearly",
        startDate: daysFromToday(-340),
        nextBillingDate: daysFromToday(25),
        reminderDaysBefore: 7,
        paymentMethod: "SBI Credit Card",
        status: "active",
      },
      {
        name: "The Hindu Digital",
        amount: 399,
        currency: "INR",
        category: "News & Media",
        billingCycle: "quarterly",
        startDate: daysFromToday(-100),
        nextBillingDate: daysFromToday(-4), // overdue sample (SubTrack won't auto-advance)
        reminderDaysBefore: 3,
        paymentMethod: "UPI AutoPay",
        status: "active",
      },
      {
        name: "Weekly Meal Prep Box",
        amount: 799,
        currency: "INR",
        category: "Shopping",
        billingCycle: "weekly",
        startDate: daysFromToday(-35),
        nextBillingDate: daysFromToday(2),
        reminderDaysBefore: 1,
        paymentMethod: "Paytm UPI",
        status: "active",
      },
      {
        name: "Cult.fit Gym Pass",
        amount: 1499,
        currency: "INR",
        category: "Health & Fitness",
        billingCycle: "monthly",
        startDate: daysFromToday(-150),
        nextBillingDate: daysFromToday(15),
        reminderDaysBefore: 3,
        paymentMethod: "HDFC Credit Card",
        status: "paused",
      },
      {
        name: "Adobe Creative Cloud",
        amount: 1675,
        currency: "INR",
        category: "Software",
        billingCycle: "monthly",
        startDate: daysFromToday(-210),
        nextBillingDate: daysFromToday(10),
        reminderDaysBefore: 5,
        paymentMethod: "ICICI Credit Card",
        status: "cancelled",
        cancelledAt: daysFromToday(-18),
        cancellationNote: "Cancelled on Adobe account portal, ref #AD-9042",
      },
      {
        name: "Coursera Plus Trial",
        amount: 3999,
        currency: "INR",
        category: "Education",
        billingCycle: "yearly",
        startDate: daysFromToday(-395),
        nextBillingDate: daysFromToday(-30),
        reminderDaysBefore: 7,
        paymentMethod: "SBI Debit Card",
        status: "expired",
      },
    ],
  },
  {
    name: "Priya Nair",
    email: "priya@subtrack.dev",
    password: "Password123",
    defaultCurrency: "INR",
    subscriptions: [
      {
        name: "Amazon Prime",
        amount: 1499,
        currency: "INR",
        category: "Entertainment",
        billingCycle: "yearly",
        startDate: daysFromToday(-200),
        nextBillingDate: daysFromToday(165),
        reminderDaysBefore: 7,
        paymentMethod: "Amazon Pay ICICI",
        status: "active",
      },
      {
        name: "Google One (200 GB)",
        amount: 210,
        currency: "INR",
        category: "Cloud & Hosting",
        billingCycle: "monthly",
        startDate: daysFromToday(-120),
        nextBillingDate: daysFromToday(6),
        reminderDaysBefore: 3,
        paymentMethod: "Google Pay UPI",
        status: "active",
      },
      {
        name: "Zerodha Coin SIP Alert",
        amount: 500,
        currency: "INR",
        category: "Finance",
        billingCycle: "monthly",
        startDate: daysFromToday(-60),
        nextBillingDate: daysFromToday(14),
        reminderDaysBefore: 2,
        paymentMethod: "NetBanking",
        status: "active",
      },
      {
        name: "Canva Pro",
        amount: 499,
        currency: "INR",
        category: "Productivity",
        billingCycle: "monthly",
        startDate: daysFromToday(-95),
        nextBillingDate: daysFromToday(5),
        reminderDaysBefore: 3,
        paymentMethod: "Axis Credit Card",
        status: "paused",
      },
    ],
  },
];

const seedDatabase = async () => {
  const shouldReset = process.argv.includes("--reset");

  try {
    await connectDB(env.mongoUri);
    console.log("Connected to MongoDB for seeding...");

    for (const demoUser of demoUsers) {
      let user = await User.findOne({ email: demoUser.email });

      if (user && shouldReset) {
        await Subscription.deleteMany({ userId: user._id });
        console.log(`Cleared existing subscriptions for ${demoUser.email}`);
      }

      if (!user) {
        const passwordHash = await bcrypt.hash(demoUser.password, SALT_ROUNDS);
        user = await User.create({
          name: demoUser.name,
          email: demoUser.email,
          passwordHash,
          defaultCurrency: demoUser.defaultCurrency,
        });
        console.log(`Created demo user: ${demoUser.email}`);
      } else {
        console.log(`Demo user already exists: ${demoUser.email}`);
      }

      let addedCount = 0;
      for (const sub of demoUser.subscriptions) {
        const exists = await Subscription.findOne({
          userId: user._id,
          name: sub.name,
        });

        if (!exists) {
          await Subscription.create({
            ...sub,
            userId: user._id,
          });
          addedCount += 1;
        }
      }

      console.log(`  -> Added ${addedCount} subscription(s) for ${demoUser.email}`);
    }

    console.log("\nSeeding complete!");
    console.log("Demo accounts (local dev only):");
    console.log("  1) aarav@subtrack.dev  / Password123");
    console.log("  2) priya@subtrack.dev  / Password123");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seedDatabase();
