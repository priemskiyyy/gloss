# Releasing the packages

The five packages share one version. Each has a tag and a GitHub release of its own: `gloss-v0.1.0`, `gloss-react-v0.1.0`, `gloss-lingui-v0.1.0`, `gloss-i18next-v0.1.0` and `gloss-cli-v0.1.0`. Only a release on GitHub publishes. A push never does.

`.github/workflows/publish.yml` then runs every check, packs all packages, installs the tarballs and uses them, and publishes the one of the tag. It is the same file that was checked, and not built again. A prerelease gets the tag `next` on npm, and everything else `latest`.

**None of this has run on GitHub yet,** and npm knows nothing of these packages.

## Prepare a release

1. Set the version in the five `package.json` files, and the range for `@priemskiyyy/gloss` in the other four, such as `>=0.1.0 <0.2`.
2. Write the entries in `CHANGELOG.md`, with the day of the release in place of `Unreleased`. `pnpm verify:release` reads the headings.
3. Only for the first release:
   - [ ] Somebody went through [the list for real phones](docs/verification.md#the-list-for-real-phones), and wrote down what they saw.
   - [ ] The lines "Not published yet" are gone from the six READMEs, `CHANGELOG.md`, `docs/index.md` and `docs/getting-started.md`.
4. Run `pnpm check`, merge into `main`, and look at the checks on GitHub.
5. Create a GitHub release with the tag of the core, and approve the job that waits in the environment `npm`. Then do the same for the other four. The job refuses a package whose core is not there yet.

A version is never used twice. A mistake gets a new patch version.

## Before the first one

- Make the repository public. Provenance needs that, and the packages link to it.
- Create the environment `npm` in the settings of the repository, with yourself as its reviewer.
- Publish each package once by hand. npm can only trust a workflow for a package that exists.

`pnpm test:package` writes the tarballs and their checksums. The core goes first:

```sh
npm login
for package in gloss gloss-react gloss-lingui gloss-i18next gloss-cli; do
  (cd ".artifacts/release/@priemskiyyy/$package" \
    && shasum -a 256 -c SHA256SUMS \
    && npm publish ./*.tgz --access public --tag latest)
done
```

Then let npm trust the workflow and nobody's token. This needs npm 11.15 or newer:

```sh
for package in gloss gloss-react gloss-lingui gloss-i18next gloss-cli; do
  npm trust github "@priemskiyyy/$package" --file publish.yml --repository priemskiyyy/gloss --environment npm --allow-publish
  npm access set mfa=publish "@priemskiyyy/$package"
done
```

Push the five tags afterwards, and create no GitHub release for this version, as that would publish it again. The next patch is the first one that goes through the workflow. Look for its provenance on the page of the package.
