import type { LinkId } from './site'
import { MARKS, type SizedMark } from './stack-marks'

/**
 * One mark for every link, cropped to its edges. GitHub’s is from its brand
 * page, Meet’s is the 2026 icon that Google serves, without its colours, and
 * the rest are from Simple Icons. Fill them with the even-odd rule.
 */
export const LINK_MARKS: Record<LinkId, SizedMark> = {
  email: {
    viewBox: '0 0 208 160',
    size: 0.8,
    paths: ['M0 0h208v160H0zM16 19.5v21.6l88 80.6 88-80.6V19.5l-88 80.6z']
  },
  meet: {
    viewBox: '8 27 176 138',
    size: 0.85,
    paths: [
      'M8 71c0-24.3 19.7-44 44-44h64c11.046 0 20 8.954 20 20v98c0 11.046-8.954 20-20 20H28c-11.046 0-20-8.954-20-20zM38 121a14 14 0 1 0 0 28 14 14 0 0 0 0-28z',
      'M144 64.73 165 49.643c7.94-5.701 19-.038 19 9.737v77.755c0 9.675-10.861 15.359-18.821 9.859L144 132.36z'
    ]
  },
  linkedin: {
    viewBox: '0 0 24 24',
    size: 0.95,
    paths: [
      'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
    ]
  },
  github: { ...MARKS.GitHub, size: 1 },
  x: {
    viewBox: '0.258 0 23.484 24',
    size: 0.95,
    paths: [
      'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z'
    ]
  },
  wallet: {
    viewBox: '4.58 0 14.84 24',
    size: 1.1,
    paths: [
      'M11.944 17.97L4.58 13.62 11.943 24l7.37-10.38-7.372 4.35h.003zM12.056 0L4.69 12.223l7.365 4.354 7.365-4.35L12.056 0z'
    ]
  },
  resume: {
    viewBox: '0 0 176 208',
    size: 1,
    paths: [
      'M0 0h116l60 60v148H0zM104 16v56h56zM40 100v16h96v-16zM40 136v16h96v-16z'
    ]
  }
}
