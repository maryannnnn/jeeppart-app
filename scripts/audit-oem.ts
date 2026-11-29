import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { getPayload } from 'payload'

import config from '../src/payload.config'

type LegacyProduct = {
  sku: string
  oem: string
  manufacturer: string
}

function partNumbers(value: string) {
  return [...value.toUpperCase().matchAll(/\b(?=[A-Z]*\d)[A-Z0-9]{5,}\b/g)].map((item) => item[0])
}

const legacy = JSON.parse(
  readFileSync(fileURLToPath(new URL('./legacy-products.json', import.meta.url)), 'utf8'),
) as LegacyProduct[]

const expectedBySku: Record<string, string> = {
  '6165': '68273502AB',
  '6166': '68289857AA',
  '6167': '68148386AA',
  '6169': '68249896AC',
  '6170': '68249904AA',
  '6174': '2AMV4386AC',
  '6175': '68069651AC',
  '6179': '68499620AB',
  '6186': '68284572AC',
  '6189': '68599295AA',
  '6192': '68287865AA',
  '6206': '68501780AB',
  '6207': '68527794AB',
  '6208': '68638526AA',
}

const payload = await getPayload({ config })
const report: Array<Record<string, string>> = []

for (const [sku, oem] of Object.entries(expectedBySku)) {
  const found = await payload.find({
    collection: 'products',
    depth: 0,
    limit: 1,
    where: { shopArticle: { equals: sku } },
  })
  const product = found.docs[0]
  if (!product) {
    report.push({ sku, status: 'missing' })
    continue
  }
  const source = legacy.find((item) => item.sku === sku)
  const makerNumbers = partNumbers(source?.manufacturer || '')
  const manufacturer = makerNumbers[0] || ''
  const crosses = [...new Set(makerNumbers.slice(1))].filter((number) => number !== oem && number !== manufacturer)
  const current = product.oemNumber || ''
  const sameOem = current === oem
  const sameMaker = (product.manufacturerPartNumber || '') === manufacturer
  const currentCrosses = (product.crossReferenceNumbers || []).flatMap((item) => (item.number ? [item.number] : []))
  const sameCrosses = currentCrosses.join('|') === crosses.join('|')
  if (sameOem && sameMaker && sameCrosses) {
    report.push({ sku, oem, shopArticle: product.shopArticle || '', status: 'already-set' })
    continue
  }
  await payload.update({
    collection: 'products',
    id: product.id,
    data: {
      crossReferenceNumbers: crosses.map((number) => ({ number })),
      manufacturerPartNumber: manufacturer,
      oemNumber: oem,
    },
    draft: false,
  })
  report.push({
    crosses: crosses.join(', '),
    from: current,
    manufacturer,
    oem,
    shopArticle: product.shopArticle || '',
    sku,
    status: 'updated',
  })
}

console.log(JSON.stringify(report, null, 2))
await payload.destroy()
process.exit(0)
