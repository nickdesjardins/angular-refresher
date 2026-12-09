/**
 * Absolute URLs of the lab's pages, shared by links, guards and resolvers.
 * The lab is mounted at /routing by app.routes.ts (loadChildren), so guards and resolvers that
 * redirect build absolute UrlTrees from these instead of relying on relative navigation.
 */
export const LAB_PATHS = {
  features: '/routing/features',
  admin: '/routing/admin',
  login: '/routing/login',
  editor: '/routing/editor',
} as const;
