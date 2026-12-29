# Snow globe

A Christmas card for a phone or keyboard. Open [index.html](index.html) in a browser and tap the glass three times. With a keyboard, tab to the globe and press Enter or Space three times. Reduced motion skips the animated break.

The card runs from static HTML, CSS and JavaScript. No build, server or package install is needed. The greeting is in English. Screen reader instructions are in Russian.

## Demo and gift

A checkout opens in demo mode. The box stays visible after the glass breaks, but it has no download link. **There is no gift archive in this repository.**

- An issued card on HTTPS GitHub Pages carries an unlisted reference in its URL fragment. After the reveal, a separate press on the parcel opens the corresponding archive on GitHub's raw Gist host. A browser may navigate there instead of saving the file.
- For an offline copy already paired with a trusted `agent-core-harness.zip`, place it beside `index.html` and append `#local` to the file URL. The browser cannot confirm the file exists before the click. Keep the ZIP out of Pages and version control.

## Verification

Node.js 24, no third-party packages:

```sh
node --check scene.js
node --test
```

The tests use synthetic references, a virtual clock and DOM stand-ins. They never fetch a gift. On a phone, also check that a rapid extra tap after the break does nothing and that the parcel remains visible without a card link.

## Limitations and privacy

JavaScript is required. The card does not check the availability, contents or integrity of an archive. Only open a file from someone you trust. A fragment stays out of the initial Pages request, but anyone with the full link can read it. An unlisted link is not access control. Don't include real card URLs or ZIPs in bug reports.

[License status](LICENSE)
