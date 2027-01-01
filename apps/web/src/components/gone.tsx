/**
 * What `rm -rf /` leaves behind: a host with nothing to show, without even the
 * styles. `islands/index.ts` puts it in place of the page.
 */
export const Gone = () => (
  <template id="gone">
    <main class="gone">
      <h1 tabindex={-1}>404: NOT_FOUND</h1>
      <p>
        Code: <code>DEPLOYMENT_NOT_FOUND</code>
      </p>
      <p>
        ID: <code data-deployment />
      </p>
      <p>This deployment cannot be found.</p>
      <p class="gone-rescue">
        You did this. I keep backups because my agents have tried it, too.{' '}
        <button type="button">Restore the site</button>
      </p>
    </main>
  </template>
)
