import { Html } from '@workspace/html'

import { AWARDS, JOB, LINKS, SCHOOL, SITE } from '@/content/site'

export const PICTURE = {
  file: 'open-graph.jpg',
  width: 1200,
  height: 630,
  alt: `The gb logo in white light over a dark grid, above the words “${SITE.description}”`
}

const PROFILES = new Set(['linkedin', 'github', 'x'])

/** The same facts for search engines, as schema.org describes them. */
function graph(image: string) {
  const id = (name: string) => ({ '@id': `${SITE.url}/#${name}` })
  const page = {
    url: `${SITE.url}/`,
    name: SITE.name,
    description: SITE.summary,
    inLanguage: 'en-US'
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        ...id('website'),
        ...page,
        publisher: id('person')
      },
      {
        '@type': 'ProfilePage',
        ...id('page'),
        ...page,
        isPartOf: id('website'),
        mainEntity: id('person'),
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: image,
          width: PICTURE.width,
          height: PICTURE.height,
          caption: PICTURE.alt
        }
      },
      {
        '@type': 'Person',
        ...id('person'),
        name: SITE.name,
        givenName: 'Grant',
        familyName: 'Burry',
        url: `${SITE.url}/`,
        description: SITE.description,
        worksFor: { '@type': 'Organization', name: JOB.name, url: JOB.href },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: SCHOOL.name,
          url: SCHOOL.href
        },
        award: AWARDS.map(({ name, detail }) => `${name} ${detail}`),
        knowsAbout: SITE.topics,
        sameAs: LINKS.filter((link) => PROFILES.has(link.id)).map(
          ({ href }) => href
        )
      }
    ]
  }
}

/** `origin` is where this copy of the site is, which previews have to say. */
export function Head({ origin, picture }: { origin: string; picture: string }) {
  const handle = LINKS.find(({ id }) => id === 'x')?.handle ?? ''
  const image = `${origin}/${PICTURE.file}?v=${picture}`
  const names = {
    description: SITE.summary,
    author: SITE.name,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    'twitter:card': 'summary_large_image',
    'twitter:site': handle,
    'twitter:creator': handle,
    'twitter:title': SITE.name,
    'twitter:description': SITE.summary,
    'twitter:image': image,
    'twitter:image:alt': PICTURE.alt
  }
  const properties = {
    'og:type': 'profile',
    'profile:first_name': 'Grant',
    'profile:last_name': 'Burry',
    'profile:username': handle.slice(1),
    'og:site_name': SITE.name,
    'og:locale': 'en_US',
    'og:url': `${origin}/`,
    'og:title': SITE.name,
    'og:description': SITE.summary,
    'og:image': image,
    'og:image:secure_url': image,
    'og:image:type': 'image/jpeg',
    'og:image:width': PICTURE.width,
    'og:image:height': PICTURE.height,
    'og:image:alt': PICTURE.alt
  }
  return (
    <>
      <title>{SITE.name}</title>
      <link rel="canonical" href={`${SITE.url}/`} />
      {Object.entries(names).map(([name, content]) => (
        <meta name={name} content={content} />
      ))}
      {Object.entries(properties).map(([property, content]) => (
        <meta property={property} content={String(content)} />
      ))}
      <script type="application/ld+json">
        {
          new Html(
            // Nothing in a script may look like the end of it.
            JSON.stringify(graph(image)).replaceAll('<', String.raw`\u003c`)
          )
        }
      </script>
    </>
  )
}

export const HiddenHead = () => (
  <>
    <title>Not found · {SITE.name}</title>
    <meta name="robots" content="noindex" />
  </>
)
