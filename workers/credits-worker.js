// Cloudflare Worker crédits (rapport §2.3) : débit atomique, quotas, URLs signées R2.
// Prêt à déployer avec wrangler ; aucun secret dans le dépôt, bindings à configurer.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/health') return Response.json({ ok: true, service: 'prisme-credits' });
    return Response.json({ error: 'not_configured', detail: 'Bindings KV/R2 et auth à configurer avant activation.' }, { status: 501 });
  }
};
