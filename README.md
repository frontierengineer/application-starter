# Starter

A whole Application for Frontier in a handful of short files: one panel, one
action and one method. Install it, change it, and see your change on every
screen. It is the same Application that Frontier writes when you choose
**Create an Application**.

## See it

Choose **Deck overview**, **New Deck**, **Empty Deck**, then **Add a Panel**
and **Starter**. The panel says hello.

Open the command palette and run **Say hello**. It keeps a new greeting. The
panel reads the greeting when it opens, so close the deck (right-click it and
choose **Close**) and open it again to see the new one.

## What each file does

- `contributions.json` says what Starter adds to Frontier: its title and color,
  the panel, the action and the method. A thing that is not declared here is
  not there.
- `surface.ts` runs on every screen. It draws the panel, and it runs the action.
- `host.ts` runs once, on the computer that keeps your installation. Its method,
  `greeting`, answers the greeting the store holds, or the first one.
- `worker.ts` would run on each computer that does work for you. Starter has
  nothing to do there, so it is empty.
- `translations.json` holds the words people read.
- `test/` and `scripts/check.mjs` check all of it.

Everything an Application can do is written down in one file,
`interfaces/application.d.ts` in the Frontier repository.

## Change it

1. Open **Applications** and choose **Source** beside Starter.
2. Open `surface.ts`. Below the line that ends in `: greeting.message;`, add:

   ```ts
   heading.style.color = 'var(--frontier-color-swatch-teal)';
   ```

3. Choose **Save**, then **Reload**. Frontier builds Starter again and reloads
   it on every screen.
4. Close the deck that shows the panel and open it again. The greeting is teal.

Right after a reload the panel can say that Starter is not ready: it opened
before the part on the host had started. Closing the deck and opening it again
is what brings the greeting back.

To change what it says, edit `translations.json`. To make an Application of your
own, choose **Create an Application** in Applications.

## Working on it

    FRONTIER_REPO=/path/to/frontier node scripts/check.mjs

runs the typecheck, the tests and the bundle, with a checkout of Frontier at
that path.

## License

MIT. See [LICENSE](LICENSE).
