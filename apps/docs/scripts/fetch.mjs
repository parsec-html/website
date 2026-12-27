// The docs build's fetch: GitHub's raw host does answer 503 now and then,
// and one blip shouldn't fail a build.

/** fetch, tried again after 2, 5, 10 and 20 s on a 5xx, a 429 or a failed request. */
export async function get(target) {
  const waits = [2000, 5000, 10000, 20000];
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(target, { headers: { 'User-Agent': 'parsec-website-build' } });
      if ((response.status < 500 && response.status !== 429) || attempt === waits.length) return response;
    } catch (error) {
      if (attempt === waits.length) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, waits[attempt]));
  }
}
