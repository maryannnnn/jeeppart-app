const html = await (
  await fetch(
    'https://jeep-part.ru/katalog/podveska/podveska/amortizator-perednii-jeep-wrangler-jl-68638526aa-mopar',
  )
).text()
const start = html.indexOf('id="comments"')
console.log(html.slice(start, start + 1800))
