export const creatorUsername = (handle) =>
  /^@[a-z0-9_]+$/i.test(handle || '') ? handle.slice(1) : null;
