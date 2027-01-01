import { Button } from '@ui-sdk/react/button'
import { useLayoutEffect, useRef, useState } from 'react'

const TITLE = '404: NOT_FOUND'

/**
 * What is left after `rm -rf /`. It looks like a host that has nothing to show,
 * because even the styles are gone. Nothing is really deleted, so loading the
 * page again brings it all back.
 */
export function Gone() {
  const heading = useRef<HTMLHeadingElement>(null)
  const [id] = useState(() => `iad1::guest-rm-rf-${Date.now()}`)

  useLayoutEffect(() => {
    document.title = TITLE
    scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus()
  }, [])

  return (
    <main className="gone">
      <h1 ref={heading} tabIndex={-1}>
        {TITLE}
      </h1>
      <p>
        Code: <code>DEPLOYMENT_NOT_FOUND</code>
      </p>
      <p>
        ID: <code>{id}</code>
      </p>
      <p>This deployment cannot be found.</p>
      <p className="gone-rescue">
        You did this. I keep backups because my agents have tried it, too.{' '}
        <Button onClick={() => location.reload()}>Restore the site</Button>
      </p>
    </main>
  )
}
