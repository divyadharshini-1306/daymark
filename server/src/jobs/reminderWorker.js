const { Worker } = require('bullmq');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const {
  REMINDER_QUEUE_NAME,
  buildConnectionOptions,
  computeReminderDate,
  scheduleEventReminder,
} = require('./queue');
const { addDaysToDateKey } = require('../utils/dateUtils');

let workerInstance = null;

function advanceRecurringDate(dateKey, recurrence) {
  if (recurrence === 'daily') return addDaysToDateKey(dateKey, 1);
  if (recurrence === 'weekly') return addDaysToDateKey(dateKey, 7);
  if (recurrence === 'monthly') {
    const [y, m, d] = dateKey.split('-').map(Number);
    const next = new Date(y, m, Math.min(d, 28));
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
  }
  return null;
}

/**
 * Recovers any future un-sent event reminders from MongoDB when the worker starts.
 */
async function recoverPendingReminders() {
  const pendingEvents = await Event.find({
    completed: false,
    reminderSent: false,
    reminderMinutesBefore: { $ne: null },
  });

  let recovered = 0;
  for (const eventDoc of pendingEvents) {
    const fireAt = computeReminderDate(eventDoc);
    if (fireAt && fireAt.getTime() > Date.now()) {
      const result = await scheduleEventReminder(eventDoc);
      if (result.scheduled) {
        eventDoc.reminderJobId = result.jobId;
        await eventDoc.save();
        recovered += 1;
      }
    }
  }
  return recovered;
}

function startReminderWorker() {
  if (workerInstance) return workerInstance;

  workerInstance = new Worker(
    REMINDER_QUEUE_NAME,
    async (job) => {
      const { eventId, userId, title, startDate, startTime, recurrence } = job.data;

      const eventDoc = await Event.findOne({ _id: eventId, userId });
      if (!eventDoc || eventDoc.completed) {
        return { skipped: true, reason: 'event_missing_or_completed' };
      }

      // Create persistent in-app notification (MongoDB is the source of truth)
      await Notification.create({
        userId,
        type: 'event_reminder',
        title: `Reminder: ${title}`,
        message: startTime ? `Scheduled for ${startDate} at ${startTime}` : `Scheduled for ${startDate}`,
        scheduledFor: new Date(),
        relatedEventId: eventDoc._id,
        deliveryChannel: 'in_app',
      });

      if (recurrence && recurrence !== 'none') {
        const nextDate = advanceRecurringDate(eventDoc.startDate, recurrence);
        if (nextDate) {
          eventDoc.startDate = nextDate;
          eventDoc.reminderSent = false;
          const nextJob = await scheduleEventReminder(eventDoc);
          eventDoc.reminderJobId = nextJob.jobId;
          await eventDoc.save();
        }
      } else {
        eventDoc.reminderSent = true;
        eventDoc.reminderJobId = null;
        await eventDoc.save();
      }

      return { notified: true, eventId };
    },
    {
      connection: buildConnectionOptions(),
      concurrency: 5,
    }
  );

  workerInstance.on('completed', (job) => {
    console.log(`[Daymark Worker] Completed reminder job ${job.id}`);
  });

  workerInstance.on('failed', (job, err) => {
    console.error(`[Daymark Worker] Reminder job ${job?.id} failed:`, err.message);
  });

  return workerInstance;
}

async function stopReminderWorker() {
  if (workerInstance) {
    await workerInstance.close();
    workerInstance = null;
  }
}

module.exports = {
  startReminderWorker,
  stopReminderWorker,
  recoverPendingReminders,
};
