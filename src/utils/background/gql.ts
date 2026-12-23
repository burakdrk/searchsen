const GQL_URL = "https://gql.twitch.tv/gql";

type GQLHeaders = Record<string, string | undefined>;

/**
 * Login tokens Twitch has answered with a 401. They are not sent again, so a
 * long chat download does not pay for a failed request on every page.
 */
const rejectedTokens = new Set<string>();

const post = (headers: GQLHeaders, body: string) => {
  const definedHeaders: Record<string, string> = {};

  // fetch would send an undefined header as the literal text "undefined"
  for (const [name, value] of Object.entries(headers)) {
    if (value) {
      definedHeaders[name] = value;
    }
  }

  return fetch(GQL_URL, { method: "POST", headers: definedHeaders, body });
};

/**
 * Posts to the Twitch GQL API. If Twitch rejects the login token, the request
 * is sent once more without it: VOD metadata and chat replay are public, so a
 * bad token should not block them. Every other header is kept, because chat
 * pages after the first one fail Twitch's integrity check without the
 * "Client-Integrity" and "X-Device-Id" headers.
 */
export const gqlFetch = async (headers: GQLHeaders, body: string) => {
  const { Authorization: token, ...anonymousHeaders } = headers;

  if (!token || rejectedTokens.has(token)) {
    return post(anonymousHeaders, body);
  }

  const res = await post(headers, body);
  if (res.status !== 401) {
    return res;
  }

  console.log("Twitch rejected the login token, retrying without it");
  rejectedTokens.add(token);

  return post(anonymousHeaders, body);
};
