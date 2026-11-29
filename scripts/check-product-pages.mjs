const urls = [
  'http://localhost:3000/katalog/podveska/podveska/amortizator-perednii-jeep-wrangler-jl-68638526aa-mopar',
  'http://localhost:3000/katalog/filtry/filtry/filtr-vozdushnyi-jeep-wrangler-jl-64-68501780ab-mopar',
  'http://localhost:3000/katalog/tormoznaya-sistema/tormoznaya-sistema/kolodki-tormoznye-zadnie-jeep-grand-cherokee-wk2-mop-0',
  'http://localhost:3000/katalog/tormoznaya-sistema/tormoznaya-sistema/disk-tormoznoi-perednii-jeep-wrangler-jl-sport-6827350',
  'http://localhost:3000/car/jeep-wrangler-jl-2018',
  'http://localhost:3000/products/amortizator-perednii-jeep-wrangler-jl-68638526aa-mopar',
]

for (const url of urls) {
  const response = await fetch(url, { redirect: 'manual' })
  const html = response.status === 200 ? await response.text() : ''
  const title = (html.match(/<title>([^<]+)/) || [])[1] || ''
  const h1 = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '').replace(/<[^>]+>/g, '')
  const price = html.includes('14') ? html.includes('₽') || html.includes('руб') : false
  console.log(response.status, response.headers.get('location') || '', title.slice(0, 110))
  console.log('H1:', h1.slice(0, 120))
  console.log('price-mark', html.includes('₽'), 'faq', html.includes('Вопросы и ответы'), 'oem', html.includes('68638526AA') || html.includes('68273502AB') || html.includes('2AMV4386AC'))
}
