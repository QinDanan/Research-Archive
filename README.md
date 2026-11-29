# Research Archive

Research papers and preprints by Sen Cao.

## Development

Requires Node.js 22.23.4 or later.

```sh
npm ci
npm run dev
npm run check
```

## Research records

Each record lives in `src/content/works/<slug>.json`. Add its cover to `public/assets/`. Store an authorized local paper at `public/works/<slug>/paper.pdf`, or set the record's `pdf` field to the public PDF address. The platform tags and links come from its `links` fields. Use the optional `discipline` field to group a specialized `field` under a broader catalog filter.

Keep the slug stable when updating an existing record. The catalog, individual pages and sitemap are built from the records.

## Deployment

Set the repository's Pages source to **GitHub Actions**. Updates to `main` build, check and publish the static site. Set `ARCHIVE_SITE` and `ARCHIVE_BASE` in the build environment when changing the public address.
