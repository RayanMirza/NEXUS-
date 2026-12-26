// Sends the same payment `count` times at once, all with the same key,
// and returns every reply. Used by the Demo 1 script and the concurrency test.
export async function sendConcurrentPayments(
  baseUrl: string,
  key: string,
  payment: unknown,
  count: number,
): Promise<Response[]> {
  // Start all requests first (no await inside), so they run at the same time.
  const pending = Array.from({ length: count }, () =>
    fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(payment),
    }),
  );

  // Then wait for all of them and hand the replies back to the caller.
  return Promise.all(pending);
}
