#!/usr/bin/env node
/**
 * 静态博客构建脚本（零依赖）
 * 读取 content/blog/*.md，生成 blog/*.html 文章页，并更新 news.html 文章列表。
 * Cloudflare Pages 构建命令：node build.mjs ；输出目录：promo-site（或仓库根目录）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BLOG_SRC = path.join(ROOT, 'content', 'blog');
const BLOG_OUT = path.join(ROOT, 'blog');
const NEWS_FILE = path.join(ROOT, 'news.html');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const meta = {};
  let body = raw;
  if (m) {
    body = raw.slice(m[0].length);
    for (const line of m[1].split(/\r?\n/)) {
      const kv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
      if (kv) meta[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
    }
  }
  return { meta, body };
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inUl = false, inOl = false, inCode = false, codeLang = '';
  const closeLists = () => {
    if (inUl) { out.push('</ul>'); inUl = false; }
    if (inOl) { out.push('</ol>'); inOl = false; }
  };
  const inline = (s) => esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  for (const line of lines) {
    const fence = line.match(/^```\s*(\w*)/);
    if (fence) {
      closeLists();
      if (!inCode) { inCode = true; codeLang = fence[1]; out.push('<pre><code>'); }
      else { inCode = false; out.push('</code></pre>'); }
      continue;
    }
    if (inCode) { out.push(esc(line)); continue; }
    if (!line.trim()) { closeLists(); continue; }
    let m;
    if ((m = line.match(/^(#{1,4})\s+(.+)$/))) {
      closeLists();
      const lv = m[1].length;
      out.push(`<h${lv}>${inline(m[2])}</h${lv}>`);
    } else if ((m = line.match(/^\s*[-*+]\s+(.+)$/))) {
      if (inOl) { out.push('</ol>'); inOl = false; }
      if (!inUl) { out.push('<ul>'); inUl = true; }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if ((m = line.match(/^\s*\d+\.\s+(.+)$/))) {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (!inOl) { out.push('<ol>'); inOl = true; }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if (/^>\s?/.test(line)) {
      closeLists();
      out.push(`<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`);
    } else if (/^([-=_]{3,})$/.test(line.trim())) {
      closeLists();
      out.push('<hr>');
    } else {
      closeLists();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  closeLists();
  if (inCode) out.push('</code></pre>');
  return out.join('\n');
}

function sliceBetween(html, start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error(`模板片段缺失：${start} / ${end}`);
  return html.slice(a, b + end.length);
}

// 读取资讯页作为外壳模板，保证导航/页脚与全站一致
const newsTpl = fs.readFileSync(NEWS_FILE, 'utf8');
// blog/ 子目录下的页面需要把相对路径加一层 ../
const toSub = (s) => s.replace(/(href|src)="(?!https?:|tel:|#|\/|mailto:)/g, '$1="../');
const shellHead = toSub(newsTpl.slice(0, newsTpl.indexOf('<header class="page-hero">')));
const shellFoot = toSub(sliceBetween(newsTpl, '<footer class="footer">', '</footer>') + '\n'
  + (newsTpl.match(/<div class="lightbox"[\s\S]*?<\/div>/)?.[0] || '')
  + '\n<script src="assets/main.js"></script>\n</body>\n</html>\n');

// 解析文章
const posts = [];
if (fs.existsSync(BLOG_SRC)) {
  for (const f of fs.readdirSync(BLOG_SRC).filter(x => x.endsWith('.md')).sort().reverse()) {
    const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(BLOG_SRC, f), 'utf8'));
    const slug = f.replace(/\.md$/, '');
    posts.push({
      slug,
      title: meta.title || slug,
      date: meta.date || '',
      category: meta.category || '出海观察',
      summary: meta.summary || body.replace(/[#*>`\[\]]/g, '').trim().slice(0, 100),
      cover: meta.cover ? (meta.cover.startsWith('http') || meta.cover.startsWith('/') ? meta.cover : '../' + meta.cover) : '',
      html: mdToHtml(body.replace(/^#\s+.*\r?\n/, '')),
    });
  }
}

fs.mkdirSync(BLOG_OUT, { recursive: true });

// 生成每篇文章页
for (const p of posts) {
  const cover = p.cover ? `<img src="${esc(p.cover)}" alt="${esc(p.title)}" style="width:100%;max-height:420px;object-fit:cover;border-radius:10px;margin-bottom:26px">` : '';
  const page = shellHead
    + `<header class="page-hero">
  <div class="wrap">
    <div class="crumb"><a href="../index.html">首页</a> / <a href="../news.html">行业资讯</a> / ${esc(p.category)}</div>
    <div class="en">${esc(p.category)}</div>
    <h1>${esc(p.title)}</h1>
    <p>${esc(p.date)} · 外贸快车泉州授权代理</p>
  </div>
</header>
<section class="sec">
  <div class="wrap">
    <article class="blog-article">${cover}${p.html}</article>
    <div style="text-align:center;margin-top:44px;padding-top:30px;border-top:1px solid var(--line)">
      <a href="../news.html" class="btn btn-o">← 返回行业资讯</a>
      <a href="tel:13030882085" class="call-cta" style="margin-left:12px">☎ 130 3088 2085 咨询推广方案</a>
    </div>
  </div>
</section>
`
    + shellFoot;
  fs.writeFileSync(path.join(BLOG_OUT, p.slug + '.html'), page, 'utf8');
}

// 更新 news.html 文章列表
const cards = posts.map(p => `<a class="news-item" href="blog/${esc(p.slug)}.html"><div class="date">${esc(p.date)} · ${esc(p.category)}</div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>`).join('\n      ');
const listBlock = `      <div class="news-grid">\n      ${cards}\n    </div>`;
let out = newsTpl;
if (out.includes('<!-- BLOG_LIST_START -->') && out.includes('<!-- BLOG_LIST_END -->')) {
  out = out.replace(/<!-- BLOG_LIST_START -->[\s\S]*?<!-- BLOG_LIST_END -->/, `<!-- BLOG_LIST_START -->\n${listBlock}\n    <!-- BLOG_LIST_END -->`);
} else {
  out = out.replace(/<div class="news-grid">[\s\S]*?<\/div>\s*<\/div>\s*<\/section>/, `${listBlock}\n  </div>\n</section>`);
}
fs.writeFileSync(NEWS_FILE, out, 'utf8');
console.log(`Built ${posts.length} blog posts.`);
