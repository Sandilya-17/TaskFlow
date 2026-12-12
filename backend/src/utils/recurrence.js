function nextOccurrence(date, frequency, interval = 1) {
  const next = new Date(date);

  if (!Number.isFinite(next.getTime())) {
    throw new Error('Invalid recurrence date');
  }

  if (!Number.isInteger(interval) || interval < 1) {
    throw new Error('Invalid recurrence interval');
  }

  switch (frequency) {
    case 'daily':
      next.setUTCDate(next.getUTCDate() + interval);
      break;

    case 'weekly':
      next.setUTCDate(next.getUTCDate() + interval * 7);
      break;

    case 'monthly': {
      const day = next.getUTCDate();
      next.setUTCDate(1);
      next.setUTCMonth(next.getUTCMonth() + interval);

      const lastDay = new Date(next);
      lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);

      next.setUTCDate(Math.min(day, lastDay.getUTCDate()));
      break;
    }

    default:
      throw new Error('Invalid recurrence frequency');
  }

  return next;
}

module.exports = { nextOccurrence };
