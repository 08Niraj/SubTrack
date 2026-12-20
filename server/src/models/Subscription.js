import mongoose from 'mongoose';
import { BILLING_CYCLES } from '../utils/billingDates.js';

export const SUBSCRIPTION_STATUSES = Object.freeze([
  'active',
  'paused',
  'cancelled',
  'expired',
]);

export const SUBSCRIPTION_CATEGORIES = Object.freeze([
  'Entertainment',
  'Productivity',
  'Cloud & Hosting',
  'Utilities',
  'Software',
  'Health & Fitness',
  'Education',
  'News & Media',
  'Finance',
  'Shopping',
  'Other',
]);

const subscriptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      minlength: [1, 'Subscription name is required'],
      maxlength: [120, 'Subscription name cannot exceed 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{3}$/, 'Currency must be a valid 3-letter ISO code'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: SUBSCRIPTION_CATEGORIES,
    },
    billingCycle: {
      type: String,
      required: [true, 'Billing cycle is required'],
      enum: BILLING_CYCLES,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    nextBillingDate: {
      type: Date,
      required: [true, 'Next billing date is required'],
    },
    reminderDaysBefore: {
      type: Number,
      default: 3,
      min: [0, 'Reminder days cannot be negative'],
      max: [90, 'Reminder days cannot exceed 90'],
    },
    paymentMethod: {
      type: String,
      trim: true,
      maxlength: [80, 'Payment method cannot exceed 80 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: 'active',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationNote: {
      type: String,
      trim: true,
      maxlength: [300, 'Cancellation note cannot exceed 300 characters'],
      default: '',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

subscriptionSchema.index({ userId: 1, status: 1 });
subscriptionSchema.index({ userId: 1, category: 1 });
subscriptionSchema.index({ userId: 1, nextBillingDate: 1 });
subscriptionSchema.index({ userId: 1, createdAt: -1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
