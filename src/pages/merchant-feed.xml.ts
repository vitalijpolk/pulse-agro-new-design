import { getCollection } from 'astro:content';

export async function GET() {
  const products = await getCollection('products');
  const manufacturers = new Map((await getCollection('manufacturers')).map((m) => [m.id, m.data.name]));
  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Назва для Google Покупок: «Насіння кукурудзи ДН Півіха ФАО 180» — тип товару + назва + ключова ознака
  const cropGen: Record<string, string> = {
    corn: 'кукурудзи', sunflower: 'соняшнику', soy: 'сої', wheat: 'озимої пшениці',
    barley: 'ячменю', rapeseed: 'озимого ріпаку', pea: 'гороху',
  };
  const cropLabel: Record<string, string> = {
    corn: 'Кукурудза', sunflower: 'Соняшник', soy: 'Соя', wheat: 'Пшениця', barley: 'Ячмінь', rapeseed: 'Ріпак', pea: 'Горох',
  };
  const techLabel: Record<string, string> = {
    expresssan: 'ExpressSun', 'clearfild-ievrolaitninh': 'Clearfield', 'clearfild-plus-ievrolaitninh-plius': 'Clearfield Plus',
  };

  const items = products
    .filter((p) => {
      const min = Math.min(...p.data.priceTiers.map((t) => t.price));
      return min > 0 && p.data.images.length > 0;
    })
    .map((p) => {
      const minPrice = Math.min(...p.data.priceTiers.map((t) => t.price));
      const image = p.data.images[0];
      const availability = p.data.inStock ? 'in_stock' : 'out_of_stock';
      const desc = (p.data.description || p.data.tagline || p.data.title)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const fao = p.data.title.match(/ФАО\s*\d+/)?.[0].replace(/\s+/, ' ');
      const name = p.data.title.match(/«(.+?)»/)?.[1] ?? p.data.title.replace(/\s*\(ФАО.*$/, '').replace(/^(Гібрид\s+\S+|Соя|Горох)\s+/i, '');
      const tech = p.data.technology ? techLabel[p.data.technology] : undefined;
      const title = esc([`Насіння ${cropGen[p.data.category] ?? ''}`.trim(), name, fao, tech].filter(Boolean).join(' '));
      const brand = esc(manufacturers.get(p.data.manufacturer) ?? 'Pulse Agro');

      return `    <item>
      <g:id>${p.data.slug}</g:id>
      <g:title>${title}</g:title>
      <g:description>${desc}</g:description>
      <g:link>https://pulse-agro.com/product/${p.data.slug}/</g:link>
      <g:image_link>https://pulse-agro.com${image}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${minPrice} UAH</g:price>
      <g:condition>new</g:condition>
      <g:brand>${brand}</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>Насіння &gt; ${cropLabel[p.data.category] ?? 'Інше'}</g:product_type>
      <g:google_product_category>3418</g:google_product_category>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Pulse Agro — насіння агрокультур</title>
    <link>https://pulse-agro.com</link>
    <description>Насіння соняшнику, кукурудзи, пшениці, ріпаку, ячменю, сої та гороху від Pulse Agro</description>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
