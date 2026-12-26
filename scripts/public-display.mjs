// Apply public presentation rules after generating the case studies. Keep the
// underlying experiment files, test outcomes and Studio workspace data intact.
import { readFile, writeFile } from 'node:fs/promises';

const studio = new URL('../public/app/sw.js', import.meta.url);
const lab = new URL('../public/model-lab.html', import.meta.url);
const source = await readFile(studio,'utf8');
// The Studio distributes its UI inside the service worker. Remove the public
// cost navigation, optional estimate input and financial columns together.
const site = source
  // Rename customer-facing copy only. Keep stored data, schemas and identifiers compatible.
  .replace(/\bModelFit\b/g, 'Control Desk')
  .replace(/<button data-trial-tab="cost"[^>]*>Costs<\/button>/g,'')
  .replace(/<button class="text-button" id="show-price-options">[^<]*<\/button>/g,'')
  .replace(/<div class="field"><label for="intake-budget">[^<]*<\/label><input id="intake-budget"[^>]*><\/div>/g,'')
  .replaceAll('Cost and operating preferences','Operating preferences')
  .replaceAll('Leave budget and volume blank','Leave volume blank')
  .replaceAll('Your shortlist, costs and scorecard','Your shortlist and scorecard')
  .replaceAll('<th>Workflow cost scenario</th>','')
  .replaceAll('<th>Cost per 1,000</th>','')
  .replace(/<td>[^<\n]{0,8}val\(r\.cost,.*?prov\(r\.cost\)\}<\/td>/g,'')
  .replace(/<td>[^<\n]{0,8}money\(c\.cost_per_1k_usd\).*?<\/td>/g,'')
  .replace(/\\\$\{card\.inputs\.projections\.length\} saved cost estimate\(s\) \\xB7 /g,'')
  .replaceAll('Frontier API price reference.','Frontier API reference.')
  .replaceAll('This option is a price reference.','This option is for comparison only.')
  .replaceAll('Estimated monthly cost depends on the instance and hours; enter your quote in the Studio cost view to compare it with other routes.','Verify the deployment requirements for your chosen instance.');
if (site !== source) await writeFile(studio, site);

const html = await readFile(lab,'utf8');
const page = html
  .replaceAll('Cost, control and customisation','Security, control and customisation')
  .replaceAll('production serving cost, throughput','production throughput')
  .replaceAll('A pilot buys an evidence-based decision','A pilot supports an evidence-based decision')
  .replaceAll('href="/#contact"','href="/book-a-strategy-call.html?topic=release-pilot"')
  .replace(/<details class="lab-test"[^>]*>[\s\S]*?<\/details>/g, row => {
    if (!/monthly price|entry charge/i.test(row)) return row;
    return row.replace(/<\/summary>[\s\S]*?<\/details>/, '</summary><p class="lab-detail">This synthetic example contains monetary values. Its text is omitted from the public summary. The original result is included in the score.</p></details>');
  })
  .replaceAll('Its monthly price is GBP 19. ', '');
if (page !== html) await writeFile(lab, page);
