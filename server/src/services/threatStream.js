const clients = new Set();

/**
 * Register an SSE client connection and keep it alive with a 25s heartbeat.
 */
export const addClient = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const client = { res };
  clients.add(client);

  res.write(
    `event: connected\ndata: ${JSON.stringify({
      status: "connected",
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  const heartbeat = setInterval(() => {
    try {
      res.write(":heartbeat\n\n");
    } catch {
      clearInterval(heartbeat);
      clients.delete(client);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(client);
  });
};

/**
 * Broadcast a typed threat event to all connected SSE clients.
 */
export const broadcastThreatEvent = (type, payload = {}) => {
  if (clients.size === 0) return;

  const message = `event: ${type}\ndata: ${JSON.stringify({
    type,
    payload,
    timestamp: new Date().toISOString(),
  })}\n\n`;

  for (const client of clients) {
    try {
      client.res.write(message);
    } catch {
      clients.delete(client);
    }
  }
};
