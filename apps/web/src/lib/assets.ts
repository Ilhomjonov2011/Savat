import { siteConfig } from '@/config/site';

const apiOrigin = siteConfig.apiUrl.replace(/\/api\/?$/, '');

/** Admin yuklagan rasmlar API serverida turadi (/uploads/...), qolganlari sayt ichida (/img/...) */
export const assetUrl = (path: string) => (path.startsWith('/uploads/') ? `${apiOrigin}${path}` : path);
