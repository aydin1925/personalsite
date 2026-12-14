// controllers/admin/githubController.js
// GitHub'dan repo bilgisi cek. Admin form otomatik doldurma icin.
//
// Node 18+ built-in fetch kullaniyoruz (npm dependency yok).
// Auth token'siz saatte 60 istek — admin kullanimi icin fazlasiyla yeter.

// GitHub API base URL — tek yerde tutalim ki degistirmek kolay olsun
const GITHUB_API = 'https://api.github.com';

// Tarayici gibi bir User-Agent yolla — GitHub bunu bekliyor, yoksa 403 doner
// Token varsa Authorization ekle → hem private repo'lar erisilebilir hem rate limit 60→5000
function buildHeaders() {
  const headers = {
    'User-Agent': 'aydinsahin.dev-admin',
    'Accept': 'application/vnd.github+json'
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}
const HEADERS = buildHeaders();

// Yardimci: fetch + JSON parse + hata kontrolu
// Fetch 4xx/5xx'te otomatik hata atmaz — response.ok kontrolunu biz yapiyoruz
async function githubFetch(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`GitHub ${res.status}: ${url}`);
  }
  return res.json();
}

// README'nin content'i base64 olarak geliyor — decode et
function decodeReadme(readmeJson) {
  if (!readmeJson?.content) return null;
  try {
    return Buffer.from(readmeJson.content, 'base64').toString('utf-8');
  } catch {
    return null;
  }
}

// GET /admin/api/github/repo/:owner/:repo
// Ornek: /admin/api/github/repo/aydinsahin/personalsite
exports.getRepo = async (req, res) => {
  const { owner, repo } = req.params;

  // Basit dogrulama — GitHub'da izin verilen karakterler: harf, rakam, dash, dot, underscore
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) {
    return res.status(400).json({ ok: false, error: 'Gecersiz owner/repo adi.' });
  }

  // Uc endpoint'i PARALEL cagir — birbirinden bagimsizlar, sirali beklemek gereksiz
  // Promise.allSettled → biri hata alsa bile digerleri gelir (ornegin README yoksa)
  const [repoResult, readmeResult, filesResult] = await Promise.allSettled([
    githubFetch(`${GITHUB_API}/repos/${owner}/${repo}`),
    githubFetch(`${GITHUB_API}/repos/${owner}/${repo}/readme`),
    githubFetch(`${GITHUB_API}/repos/${owner}/${repo}/contents/`)
  ]);

  // Ana repo yoksa (fulfilled degilse) — repo hic yok demek, hata don
  if (repoResult.status !== 'fulfilled') {
    return res.status(404).json({
      ok: false,
      error: 'Repo bulunamadi veya GitHub istegi basarisiz.'
    });
  }

  const r = repoResult.value;

  // README ve files opsiyonel — yoksa null bosluk
  const readme = readmeResult.status === 'fulfilled'
    ? decodeReadme(readmeResult.value)
    : null;

  const files = filesResult.status === 'fulfilled' && Array.isArray(filesResult.value)
    ? filesResult.value.map(f => ({ name: f.name, type: f.type })).slice(0, 30)
    : [];

  // Frontend'e temiz, isimlendirilmis bir JSON obje don
  // GitHub'in ham cevabini oldugu gibi vermiyoruz — sadece bize lazim olan alanlar
  res.json({
    ok: true,
    data: {
      title: r.name,
      description: r.description || '',
      stars: r.stargazers_count || 0,
      language: r.language || null,
      topics: r.topics || [],
      homepage: r.homepage || null,
      github_url: r.html_url,
      updated_at: r.updated_at,
      readme,
      files
    }
  });
};
