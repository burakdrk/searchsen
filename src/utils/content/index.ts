export * from "./backgroundWrapper";
export * from "./heatmap";

/**
 * Reads a cookie by its exact name. "twilight-user" must not match
 * "twilight-user.appeals" or "twilight-user.dev", which hold tokens that were
 * issued to other client IDs.
 */
export function getCookie(name: string, cookie = document.cookie) {
  for (const pair of cookie.split(";")) {
    const index = pair.indexOf("=");
    if (index === -1) continue;

    if (pair.slice(0, index).trim() === name) {
      return pair.slice(index + 1).trim() || undefined;
    }
  }

  return undefined;
}

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * Returns the login token of the Twitch web client. Twitch keeps it in the
 * "auth-token" cookie and also inside the JSON of the "twilight-user" cookie.
 */
export function getAuthToken(cookie = document.cookie) {
  const authToken = getCookie("auth-token", cookie);
  if (authToken) {
    return safeDecode(authToken);
  }

  const user = getCookie("twilight-user", cookie);
  if (!user) {
    return undefined;
  }

  try {
    const token: unknown = JSON.parse(safeDecode(user))?.authToken;
    return typeof token === "string" && token ? token : undefined;
  } catch {
    return undefined;
  }
}

export function getTwitchTokens() {
  const cookie = document.cookie;
  const authToken = getAuthToken(cookie);

  const newTokens = {
    video_id: /twitch\.tv\/videos\/(\d+)/.exec(window.location.href)?.[1],
    oauth: authToken ? "OAuth " + authToken : undefined,
    client_id: /(?<="Client-ID":"|clientId=").+?(?=")/.exec(
      Array.from(document.getElementsByTagName("script"))?.filter((i) =>
        /(?<="Client-ID":"|clientId=").+?(?=")/.test(i.innerHTML)
      )?.[0].innerHTML
    )?.[0],
    unique_id: getCookie("unique_id", cookie)
  };

  return newTokens;
}

export function debounceFn<T extends (...args: unknown[]) => void>(
  callback: T,
  delay: number
) {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>): void => {
    if (timer) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      callback(...args);
    }, delay);
  };
}
