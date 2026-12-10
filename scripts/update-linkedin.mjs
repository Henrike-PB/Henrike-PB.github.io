// Atualiza src/data/linkedin.json com os posts autorais mais recentes do
// LinkedIn (sem repost) e baixa as imagens para src/assets/linkedin/.
//
// O LinkedIn não tem API de leitura de posts para pessoa física, então a
// leitura do perfil público é feita por um actor da Apify (sem login nem
// cookie da conta). Rodado no build do deploy (.github/workflows/deploy.yml),
// todo dia e a cada push na main; o resultado não é commitado. O estado de
// referência é o do site no ar (/linkedin-estado/, ver scripts/linkedin-estado.sh).
// Rodar à mão (com APIFY_TOKEN) só para atualizar a cópia do repo, último recurso.
//
// Env:
//   APIFY_TOKEN           obrigatório (secret do repositório)
//   LINKEDIN_PROFILE_URL  opcional; padrão: personal.contacts.linkedin
//   APIFY_ACTOR           opcional; padrão: steadyfetch/linkedin-posts-scraper
//   LINKEDIN_POSTED_AFTER opcional; só posts desde essa data (força a leitura
//                         mesmo com a página "segura" pela Apify)
//   LINKEDIN_FIXTURE      opcional; caminho de um JSON com itens do actor
//                         (testa a normalização sem chamar a Apify)

import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = join(root, 'src/data/linkedin.json');
const IMG_DIR = join(root, 'src/assets/linkedin');
const KEEP = 6;
// código de saída para "a Apify não tem nada novo" (ver main)
const NADA_NOVO = 3;
const FETCH_LIMIT = 12;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

async function profileUrl() {
  if (process.env.LINKEDIN_PROFILE_URL) return process.env.LINKEDIN_PROFILE_URL;
  const src = await readFile(join(root, 'src/data/personal.ts'), 'utf8');
  const m = src.match(/linkedin:\s*'([^']+)'/);
  if (!m) throw new Error('URL do LinkedIn não encontrada em src/data/personal.ts');
  return m[1];
}

const handleOf = (url) => url?.match(/linkedin\.com\/in\/([^/?#]+)/i)?.[1]?.toLowerCase() ?? null;

async function fetchItems(profile) {
  if (process.env.LINKEDIN_FIXTURE) {
    return JSON.parse(await readFile(process.env.LINKEDIN_FIXTURE, 'utf8'));
  }
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('APIFY_TOKEN não definido');
  const actor = (process.env.APIFY_ACTOR || 'steadyfetch/linkedin-posts-scraper').replace('/', '~');
  const input = {
    startUrls: [profile],
    postsPerTarget: FETCH_LIMIT,
    maxItems: FETCH_LIMIT,
    includeReposts: false,
    // devolve também posts já vistos: o JSON local é a fonte da verdade
    includeSeen: true,
  };
  // A Apify não relê por até 24h uma página sem nada novo, mas mudar a janela de
  // datas força a leitura. LINKEDIN_POSTED_AFTER (ex.: 2026-01-01) é usado pelo
  // "forçar leitura" do disparo manual do deploy.
  if (process.env.LINKEDIN_POSTED_AFTER) {
    input.postedAfter = process.env.LINKEDIN_POSTED_AFTER;
    console.log(`Forçando leitura: posts publicados desde ${input.postedAfter}.`);
  }
  console.log(`Buscando posts de ${profile} via ${actor} (pode levar alguns minutos)…`);
  const res = await fetch(
    `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?timeout=240`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(270_000),
    },
  );
  if (res.status === 401) {
    throw new Error('Apify recusou o token (401). Confira o valor de APIFY_TOKEN.');
  }
  if (!res.ok) {
    throw new Error(`Apify respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const items = await res.json();
  if (!Array.isArray(items)) throw new Error('Resposta da Apify não é uma lista');
  return items;
}

// Aceita o formato do steadyfetch e, por garantia, o do harvestapi.
function normalize(item, myHandle) {
  const url = item.postUrl ?? item.linkedinUrl ?? item.url;
  const text = (item.text ?? item.content ?? '').trim();
  const date = item.postedAt?.date ?? item.postedAt ?? item.postedAtTimestamp;
  const authorUrl = item.authorUrl ?? item.author?.linkedinUrl;
  const repost = Boolean(item.isRepost ?? item.repost ?? item.reshared);
  // foto, capa de documento/carrossel ou miniatura de vídeo, nessa ordem
  const images = [
    ...(item.imageUrls ?? item.postImages?.map((i) => i.url ?? i) ?? []),
    ...(item.documentPageImageUrls ?? []),
    item.videoThumbnailUrl,
  ];

  if (repost || !url || !text || !date) return null;
  if (!/^https:\/\/([a-z]+\.)?linkedin\.com\//i.test(url)) return null;
  const author = handleOf(authorUrl);
  if (author && myHandle && author !== myHandle) return null;

  const parsed = new Date(typeof date === 'number' ? date : String(date));
  if (Number.isNaN(parsed.getTime())) return null;
  const id = String(item.postId ?? item.id ?? url.match(/(\d{15,})/)?.[1] ?? url);

  return {
    id: id.replace(/[^\w-]/g, ''),
    url,
    date: parsed.toISOString(),
    text,
    imageUrl: images.find((u) => typeof u === 'string' && u.startsWith('https://')) ?? null,
  };
}

async function downloadImage(url, id) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) return null;
    const type = (res.headers.get('content-type') || '').split(';')[0].trim();
    const ext = IMAGE_TYPES[type];
    if (!ext) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) return null;
    const name = `${id}.${ext}`;
    await writeFile(join(IMG_DIR, name), buf);
    return name;
  } catch {
    return null;
  }
}

async function main() {
  const profile = await profileUrl();
  const myHandle = handleOf(profile);
  const current = JSON.parse(await readFile(DATA_FILE, 'utf8').catch(() => '[]'));
  const byId = new Map(current.map((p) => [p.id, p]));
  const prevImage = new Map(current.map((p) => [p.id, p.image ?? null]));

  const items = await fetchItems(profile);
  const fresh = items.map((i) => normalize(i, myHandle)).filter(Boolean);
  console.log(`Apify: ${items.length} itens, ${fresh.length} posts autorais válidos.`);
  if (fresh.length === 0) {
    // mostra o formato do que veio (chaves e status), sem o texto dos posts
    for (const item of items.slice(0, 5)) {
      const info = { chaves: Object.keys(item ?? {}) };
      for (const k of ['error', 'errorMessage', 'message', 'status', 'statusReason']) {
        if (item?.[k] != null) info[k] = String(item[k]).slice(0, 300);
      }
      console.log('item:', JSON.stringify(info));
    }
    // O actor lembra os posts já entregues à conta: uma página sem nada novo fica
    // "segura" por até 24h e volta só como `skipped.all_repeat`. Isso é "nada
    // novo", não falha; sai com código próprio para o deploy diferenciar.
    const status = items.map((i) => String(i?.status ?? ''));
    if (status.some((st) => st.startsWith('skipped.all_repeat'))) {
      console.log('Apify: nada novo desde a última leitura (página segura por até 24h).');
      process.exit(NADA_NOVO);
    }
    throw new Error('Busca veio sem nenhum post autoral válido; mantendo a lista atual.');
  }

  // junta com o que já existe e decide os que ficam antes de baixar qualquer imagem
  const imageUrlOf = new Map();
  let added = 0;
  for (const post of fresh) {
    imageUrlOf.set(post.id, post.imageUrl);
    const known = byId.get(post.id);
    if (known) {
      // texto pode ter sido editado no LinkedIn; a imagem baixada fica
      known.text = post.text;
    } else {
      byId.set(post.id, {
        id: post.id,
        url: post.url,
        date: post.date,
        text: post.text,
        image: null,
      });
    }
  }
  const kept = [...byId.values()]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, KEEP);

  await mkdir(IMG_DIR, { recursive: true });
  for (const post of kept) {
    const url = imageUrlOf.get(post.id);
    if (!post.image && url) post.image = await downloadImage(url, post.id);
    if (!prevImage.has(post.id) || prevImage.get(post.id) !== post.image) added++;
  }
  await writeFile(DATA_FILE, JSON.stringify(kept, null, 2) + '\n');

  // remove imagens de posts que saíram da lista
  const used = new Set(kept.map((p) => p.image).filter(Boolean));
  for (const f of await readdir(IMG_DIR)) {
    if (f.startsWith('.') || used.has(f)) continue;
    await unlink(join(IMG_DIR, f));
  }

  console.log(`${added} post(s) novo(s) ou atualizado(s); ${kept.length} na lista.`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
