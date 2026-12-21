import next from 'next';
import { createApp } from './server.mjs';

const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOST || '0.0.0.0';
const dev = process.env.NODE_ENV !== 'production';
const nextApp = next({ dev, hostname, port });
try {
  // In dev, Next loads .env.local. In production prefer platform secrets.
  await nextApp.prepare();
  const handle = nextApp.getRequestHandler();
  const app = await createApp({ fallback: (req, res) => handle(req, res) });
  const server = app.listen(port, hostname, () => console.log('Attendance Tracker listening on port', port));
  server.on('error', error => {
    console.error('Could not listen:', error.code || error.name);
    process.exit(1);
  });
} catch (error) {
  console.error('Could not start Attendance Tracker:', error.message);
  process.exit(1);
}
