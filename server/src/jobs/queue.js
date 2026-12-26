const { Queue } = require('bullmq');
const env = require('../config/env');
const { getRedisStatus } = require('../config/redis');

const REMINDER_QUEUE_NAME = 'daymark-reminders';

let reminderQueue = null;

function buildConnectionOptions() {
  const url = new URL(env.redisUrl);
  return {
    host: url.hostname || '127.0.0.1',
    port: Number(url.port || 6379),
    password: url.password || undefined,
    maxRetriesPerRequest: null,
  };
}

function getReminderQueue() {
  if (!getRedisStatus().connected) return null;
  if (!reminderQueue) {
    reminderQueue = new Queue(REMINDER_QUEUE_NAME, {
      connection: buildConnectionOptions(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }
  return reminderQueue;
}

/**
 * Computes the timestamp when a calendar event reminder should fire.
 */
function computeReminderDate(eventDoc) {
  if (!eventDoc || eventDoc.reminderMinutesBefore === null || eventDoc.reminderMinutesBefore === undefined) {
    return null;
  }
  if (!eventDoc.startDate) return null;
  const timePart = eventDoc.startTime && /^\d{2}:\d{2}$/.test(eventDoc.startTime)
    ? eventDoc.startTime
    : '09:00';
  const eventStart = new Date(`${eventDoc.startDate}T${timePart}:00`);
  if (Number.isNaN(eventStart.getTime())) return null;
  return new Date(eventStart.getTime() - eventDoc.reminderMinutesBefore * 60 * 1000);
}

async function scheduleEventReminder(eventDoc) {
  const queue = getReminderQueue();
  if (!queue) return { scheduled: false, jobId: null, reason: 'redis_unavailable' };

  const fireAt = computeReminderDate(eventDoc);
  if (!fireAt) return { scheduled: false, jobId: null, reason: 'no_reminder_configured' };

  const delay = fireAt.getTime() - Date.now();
  if (delay <= 0) return { scheduled: false, jobId: null, reason: 'in_past' };

  const jobId = `event-reminder-${String(eventDoc._id)}`;

  // Cancel any existing job for this event before rescheduling
  await cancelReminderJob(jobId);

  const job = await queue.add(
    'event-reminder',
    {
      eventId: String(eventDoc._id),
      userId: String(eventDoc.userId),
      title: eventDoc.title,
      startDate: eventDoc.startDate,
      startTime: eventDoc.startTime || '',
      recurrence: eventDoc.recurrence || 'none',
    },
    { jobId, delay }
  );

  return { scheduled: true, jobId: String(job.id), fireAt };
}

async function cancelReminderJob(jobId) {
  if (!jobId) return false;
  const queue = getReminderQueue();
  if (!queue) return false;
  try {
    const job = await queue.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function closeReminderQueue() {
  if (reminderQueue) {
    try {
      await reminderQueue.close();
    } catch {
      // Ignore shutdown errors
    }
    reminderQueue = null;
  }
}

module.exports = {
  REMINDER_QUEUE_NAME,
  buildConnectionOptions,
  getReminderQueue,
  computeReminderDate,
  scheduleEventReminder,
  cancelReminderJob,
  closeReminderQueue,
};
