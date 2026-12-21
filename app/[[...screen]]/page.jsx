import { notFound } from 'next/navigation';

const screens = new Set(['today','login','signup','history','settings','semesters','admin']);
const loader = '<main class="loading"><div class="loader" aria-hidden="true"></div><strong>Attendance Tracker</strong><p>Getting things ready…</p></main>';

export default async function AttendanceScreen({ params }) {
  const { screen = [] } = await params;
  const valid = screen.length === 0 ||
    (screen.length === 1 && screens.has(screen[0])) ||
    (screen.length === 2 && screen[0] === 'subject' && /^[a-f0-9-]{36}$/.test(screen[1]));
  if (!valid) notFound();

  return (
    <>
      <div id="app" aria-busy="true" suppressHydrationWarning dangerouslySetInnerHTML={{__html: loader}} />
      <div id="toast" role="status" aria-live="polite" suppressHydrationWarning />
      <dialog id="dialog" aria-labelledby="dialog-title" />
      <noscript>Enable JavaScript to use Attendance Tracker.</noscript>
      <script src="/app.js" type="module" async />
    </>
  );
}
