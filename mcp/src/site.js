// Links to the Diwan website. Arabic is the default page, English is under /en/.
export const SITE = 'https://diwan-ai.github.io';

// Both pages for one path, for example pages('/company/salla/').
export function pages(path) {
  return { ar: `${SITE}${path}`, en: `${SITE}/en${path}` };
}

export const entryPages = (id) => pages(`/entry/${id}/`);
export const companyPages = (id) => pages(`/company/${id}/`);
export const countryPages = (id) => pages(`/country/${id}/`);
export const eventPages = (id) => pages(`/events/${id}/`);
export const newsPages = (id) => pages(`/updates/${id}/`);
export const communityPages = (id) => {
  const p = pages('/communities/');
  return { ar: `${p.ar}#c-${id}`, en: `${p.en}#c-${id}` };
};
export const indexPages = () => pages('/agent-ready-index/');
