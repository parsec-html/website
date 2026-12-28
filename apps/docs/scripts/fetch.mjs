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

/**
 * The tag of Parsec's latest release, such as "v0.4.0", so reference pages
 * describe what people can install rather than what's on main. PARSEC_REF
 * names another tag or branch.
 */
export async function releaseTag() {
  if (process.env.PARSEC_REF) return process.env.PARSEC_REF;
  const target = 'https://api.github.com/repos/parsec-html/parsec/releases/latest';
  const response = await get(target);
  if (!response.ok) throw new Error(`${target}: HTTP ${response.status}`);
  return (await response.json()).tag_name;
}
