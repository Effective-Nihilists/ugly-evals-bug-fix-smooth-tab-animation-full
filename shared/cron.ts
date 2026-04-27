/* eslint-disable @typescript-eslint/no-unused-vars */
// Coverage exempt: generated/config-only file with no runtime logic
import { cronTask, defineCronTasks } from 'ugly-app/shared';

export const cronTasks = defineCronTasks({
  dailyCleanup: cronTask({
    schedule: '0 3 * * *', // 3 AM UTC daily
    description: 'Delete completed todos older than 30 days',
  }),
});
