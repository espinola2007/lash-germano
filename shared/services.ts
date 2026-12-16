export type Service = { id: string; name: string; application: number; maintenance: number; image: string | null };
export const MAX_SERVICES = 50;
export const SERVICE_ID = /^(?:modelo-[1-7]|servico-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/;
// Images may only be changed through the authenticated image endpoint.
export function validCatalog(next: Service[], previous: Service[]): boolean {
  const old = new Map(previous.map(s => [s.id, s]));
  return next.length <= MAX_SERVICES && new Set(next.map(s => s.id)).size === next.length && next.every(s => SERVICE_ID.test(s.id) && s.image === (old.get(s.id)?.image ?? null));
}
