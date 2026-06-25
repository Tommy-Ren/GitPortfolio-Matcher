import { setTimeout as sleep } from "node:timers/promises";
import { GithubError } from "../../shared/errors/GithubError.js";

type DeviceCodeResponse = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete?: string;
  expires_in: number;
  interval?: number;
};

type TokenResponse = {
  access_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
};

type GitHubUserResponse = {
  login: string;
};

async function postForm(url: string, params: Record<string, string>) {
  const body = new URLSearchParams(params);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded",
      "user-agent": "gitportfolio-matcher/0.1.0",
    },
    body,
  });
  return response.json();
}

export async function requestGithubDeviceCode(input: {
  clientId: string;
  scopes?: string[];
}): Promise<DeviceCodeResponse> {
  const payload = await postForm("https://github.com/login/device/code", {
    client_id: input.clientId,
    scope: (input.scopes ?? ["repo", "read:org", "read:user"]).join(" "),
  });
  return payload as DeviceCodeResponse;
}

export async function pollGithubAccessToken(input: {
  clientId: string;
  deviceCode: string;
  interval: number;
  expiresIn: number;
}): Promise<string> {
  const startedAt = Date.now();
  let waitMs = input.interval * 1000;
  while (Date.now() - startedAt < input.expiresIn * 1000) {
    const payload = (await postForm("https://github.com/login/oauth/access_token", {
      client_id: input.clientId,
      device_code: input.deviceCode,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    })) as TokenResponse;

    if (payload.access_token) return payload.access_token;
    if (payload.error === "authorization_pending") {
      await sleep(waitMs);
      continue;
    }
    if (payload.error === "slow_down") {
      waitMs += input.interval * 1000;
      await sleep(waitMs);
      continue;
    }
    if (payload.error === "expired_token" || payload.error === "access_denied") {
      throw new GithubError(`GitHub device authorization failed: ${payload.error_description ?? payload.error}`);
    }

    throw new GithubError(
      `GitHub device authorization failed: ${payload.error_description ?? payload.error ?? "unknown error"}`,
    );
  }

  throw new GithubError("GitHub device authorization timed out.");
}

export async function fetchGithubUserLogin(token: string): Promise<string> {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "user-agent": "gitportfolio-matcher/0.1.0",
    },
  });

  if (!response.ok) {
    throw new GithubError(`Failed to fetch authenticated GitHub user: ${response.status}`);
  }

  const data = (await response.json()) as GitHubUserResponse;
  return data.login;
}
