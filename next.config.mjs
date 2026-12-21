const config = {
  poweredByHeader: false,
  async rewrites() {
    const rawOrigin = process.env.ATTENDANCE_API_ORIGIN?.trim();
    // Render serves Express directly; Vercel can opt into the same-origin API proxy.
    if (!rawOrigin) return [];
    const upstream = new URL(rawOrigin);
    const local = upstream.protocol === 'http:' &&
      ['localhost','127.0.0.1','[::1]'].includes(upstream.hostname);
    if ((!local && upstream.protocol !== 'https:') || upstream.username || upstream.password ||
        upstream.pathname !== '/' || upstream.search || upstream.hash) {
      throw new Error('ATTENDANCE_API_ORIGIN must be the Render HTTPS origin without a path.');
    }
    return {
      beforeFiles: [{
        source: '/api/:path*',
        destination: upstream.origin + '/api/:path*',
      }],
    };
  },
};
export default config;
