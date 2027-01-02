import { getSerwist } from 'virtual:serwist'

import './styles/index.css'
import { mount } from './islands'

const stop = mount()

// oxlint-disable-next-line typescript/strict-boolean-expressions -- Bun's types say that it is always there, and a build has none.
if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(stop)
}

if (import.meta.env.PROD) {
  // oxlint-disable-next-line unicorn/prefer-top-level-await -- What imports from here would wait for it.
  void getSerwist()
    .then((worker) => worker?.register())
    .catch(() => {
      // The site only needs it offline.
    })
}
