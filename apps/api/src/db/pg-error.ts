/** Drizzle PostgreSQL xatosini o'raydi (DrizzleQueryError.cause), shuning uchun kodni ikkala joydan qidiramiz. */
export function pgCode(e: unknown): string | undefined {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.cause?.code ?? err?.code;
}
export const UNIQUE_VIOLATION = '23505';
export const FOREIGN_KEY_VIOLATION = '23503';
