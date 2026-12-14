// Cadenas de l'Espace élèves (13 décembre 2026).
// Seules les adresses /espace-eleves passent par ce script ; tout le reste du site est servi tel quel.
// Le code d'accès n'est PAS dans ce dépôt (il est public) : il est enregistré dans Cloudflare,
// dans academie-site > Settings > Variables and Secrets, sous le nom CODE_ACCES (type Secret).
// Pour changer le code d'un groupe : modifier ce secret. Les anciens codes cessent aussitôt de fonctionner.

const COOKIE = 'adn_espace';

async function jeton(code) {
  const data = new TextEncoder().encode('academie-duo-numerique|' + code);
  const h = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function normaliser(c) { return (c || '').toString().trim().toUpperCase().replace(/\s+/g, ''); }

function vers(url, chemin) { return Response.redirect(new URL(chemin, url).toString(), 303); }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/espace-eleves')) return env.ASSETS.fetch(req);

    const code = normaliser(env.CODE_ACCES || env.code_acces); // le nom peut être écrit en minuscules dans Cloudflare
    if (!code) return vers(url, '/espace-eleve.html?ferme=1#entrer');
    const attendu = await jeton(code);

    if (url.pathname === '/espace-eleves/sortir') {
      const r = vers(url, '/espace-eleve.html');
      const h = new Headers(r.headers);
      h.append('Set-Cookie', `${COOKIE}=; Path=/espace-eleves; Max-Age=0; Secure; HttpOnly; SameSite=Lax`);
      return new Response(null, { status: 303, headers: h });
    }

    if (url.pathname === '/espace-eleves/entrer') {
      if (req.method !== 'POST') return vers(url, '/espace-eleve.html#entrer');
      const form = await req.formData();
      if (normaliser(form.get('code')) !== code) return vers(url, '/espace-eleve.html?erreur=1#entrer');
      const h = new Headers({ Location: new URL('/espace-eleves/', url).toString() });
      h.append('Set-Cookie', `${COOKIE}=${attendu}; Path=/espace-eleves; Max-Age=7776000; Secure; HttpOnly; SameSite=Lax`);
      return new Response(null, { status: 303, headers: h });
    }

    const cookies = req.headers.get('Cookie') || '';
    const recu = (cookies.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([a-f0-9]+)')) || [])[1];
    if (recu !== attendu) return vers(url, '/espace-eleve.html#entrer');

    let rep = await env.ASSETS.fetch(req);
    if ((rep.headers.get('Content-Type') || '').includes('text/html')) {
      // liens Google Meet gardés dans les secrets Cloudflare MEET_ATELIER et MEET_CODING
      const html = (await rep.text())
        .replace('__MEET_ATELIER__', (env.MEET_ATELIER || '').trim())
        .replace('__MEET_CODING__', (env.MEET_CODING || '').trim());
      rep = new Response(html, rep);
    }
    const h = new Headers(rep.headers);
    h.set('Cache-Control', 'private, no-store');
    h.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(rep.body, { status: rep.status, headers: h });
  }
};
