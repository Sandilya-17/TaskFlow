const app = require('./app');
const { PORT } = require('./config/env');

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = server;

// TaskFlow recurring task automation
const recurringDb = require('mongoose');
const { startRecurringScheduler } = require('./jobs/recurringTasks');

function activateRecurringScheduler() {
  startRecurringScheduler().catch(error => {
    console.error('[Recurring scheduler]', error.message);
  });
}

if (recurringDb.connection.readyState === 1) {
  activateRecurringScheduler();
} else {
  recurringDb.connection.once(
    'connected', activateRecurringScheduler
  );
}


// TaskFlow real-time collaboration
const { initializeSocket } = require('./realtime/socket');
initializeSocket(server);
