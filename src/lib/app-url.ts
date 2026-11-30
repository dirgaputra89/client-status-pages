export function getAppBaseUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export function publicClientPageUrl(token: string): string {
  return `${getAppBaseUrl()}/p/${token}`;
}