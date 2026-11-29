const urls = [
  'https://jeep-part.ru/katalog/podveska/podveska/amortizator-perednii-jeep-wrangler-jl-68638526aa-mopar',
  'https://jeep-part.ru/katalog/tormoznaya-sistema/tormoznaya-sistema/tormoznoi-shlang-zadnii-levyi-jeep-grand-cherokee-wk-1',
  'https://jeep-part.ru/katalog/glavnaya-peredacha/glavnaya-peredacha/privod-perednii-levyipravyi-jeep-compass-mp-68287865aa',
  'https://jeep-part.ru/katalog/rulevoe-upravleniya-elektrika/rulevoe-upravleniya/podrulevoi-pereklyuchatel-jeep-wrangler-jl',
  'https://jeep-part.ru/katalog/sistema-okhlazhdeniya/sistema-okhlazhdeniya/rasshiritelnyi-bachok-jeep-compass-2017-68289857',
  'https://jeep-part.ru/katalog/korobka-peredach/korobka-peredach/blok-upravleniya-rkpp-jeep-grand-cherokee-wk2-2021-6849962',
  'https://jeep-part.ru/katalog/tormoznaya-sistema/tormoznaya-sistema/disk-tormoznoi-perednii-jeep-wrangler-jl-sport-6827350',
  'https://jeep-part.ru/katalog/rulevoe-upravleniya-sistema-okhlazhdeniya/rulevoe-upravleniya/radiator-gur-jeep-grand-cher-0',
  'https://jeep-part.ru/katalog/konditsioner/konditsioner/kompressor-kondicionera-jeep-grand-cherokee-wk2-62-1bp01512aa-bpr',
  'https://jeep-part.ru/katalog/tormoznaya-sistema/tormoznaya-sistema/kolodki-tormoznye-zadnie-jeep-grand-cherokee-wk2-mop-0',
  'https://jeep-part.ru/katalog/sistema-okhlazhdeniya/sistema-okhlazhdeniya/patrubok-sistemy-okhlazhdeniya-jeep-compass-mp-6',
  'https://jeep-part.ru/katalog/remennyi-privod/remennyi-privod/natyazhnoi-rolik-s-mekhanizmom-grand-cherokee-30-crd-6814838',
  'https://jeep-part.ru/katalog/sistema-okhlazhdeniya/sistema-okhlazhdeniya/patrubok-jeep-compass-mp-68249904aa-mopar',
  'https://jeep-part.ru/katalog/podveska/podveska/amortizator-perednii-jeep-wrangler-jl-68527794ab-mopar',
  'https://jeep-part.ru/katalog/filtry/filtry/filtr-vozdushnyi-jeep-wrangler-jl-64-68501780ab-mopar',
]

function text(value) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function field(html, name) {
  const pattern = new RegExp(
    `<div class="field field-type-[^"]* field-field-${name}[\\s\\S]*?<div class="field-items">([\\s\\S]*?)</div>\\s*</div>`,
    'i',
  )
  const match = html.match(pattern)
  return match ? text(match[1]) : ''
}

function gallery(html) {
  const block = html.match(/field-field-image-cache">[\s\S]*?<\/ul>/) || ['']
  const hrefs = [...block[0].matchAll(/href="(https?:\/\/[^"]+)"/g)].map((item) => item[1])
  return [...new Set(hrefs)]
}

function links(html, fieldName) {
  const block = html.match(new RegExp(`field-field-${fieldName}">[\\s\\S]*?</div>\\s*</div>`, 'i'))
  if (!block) return []
  return [...block[0].matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((item) => ({
    href: item[1],
    text: text(item[2]),
  }))
}

function plainField(html, fieldName) {
  const block = html.match(new RegExp(`field-field-${fieldName}[\\s\\S]*?</div>\\s*</div>\\s*</div>`, 'i'))
  if (!block) return ''
  return text(block[0].replace(/<div class="field-label[\s\S]*?<\/div>/, ''))
}

function comments(html) {
  return [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3|<!-- \/comment|<\/div>\s*<div class="box")/g)]
    .slice(0, 8)
    .map((item) => ({ question: text(item[1]), answer: text(item[2]).slice(0, 2000) }))
    .filter((item) => item.question && item.answer && !item.question.includes('Комментарии'))
}

const rows = []
for (const url of urls) {
  const response = await fetch(url)
  const html = await response.text()
  const title = text((html.match(/<title>([^<]+)/) || [])[1] || '')
  const h1 = text((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '')
  const price = text((html.match(/price-prefixes">Цена: <\/span>([^<]+)/) || [])[1] || '')
  const sku = (html.match(/Артикул:\s*(\d+)/) || [])[1] || ''
  const meta = (html.match(/name="description" content="([^"]*)"/) || [])[1] || ''
  const node = html.slice(html.indexOf('<h1'), html.indexOf('id="comments"') > 0 ? html.indexOf('id="comments"') : html.length)
  rows.push({
    status: response.status,
    path: new URL(url).pathname,
    sku,
    title,
    h1,
    short: plainField(html, 'korotki-zagolovok-value'),
    price,
    meta,
    categories: links(html, 'kategoriya'),
    subcategories: links(html, 'podkategoriya'),
    models: links(html, 'model-jeep'),
    oem: plainField(html, 'number-original'),
    manufacturer: plainField(html, 'number-proizvoditel'),
    leadDays: plainField(html, 'ogidanie-zapchast'),
    images: gallery(html),
    comments: comments(html).length,
    videos: [...node.matchAll(/https?:\/\/[^"'\s]+(?:youtube|youtu\.be|vimeo|\.mp4)[^"'\s]*/gi)].map((item) => item[0]),
  })
}

import { writeFileSync } from 'node:fs'
writeFileSync(new URL('./legacy-products.json', import.meta.url), JSON.stringify(rows, null, 2))
console.log('wrote', rows.length)
