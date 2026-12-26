# FRAME: larger catalog potential, commercial review not release

The user rejected the initial 21% (8,198 / 38,684 existing catalog rows)
as insufficient for public launch. This audit measures the official
**Bangumi Archive**, which is separate from the smaller bangumi-data project.
The source release is large but publicly provided for development:
https://github.com/bangumi/Archive/releases/tag/archive.
Pin dump-2026-12-22.210341Z.zip, exact size 475217490, verified SHA-256
a1f1b5bbaf14646d9d36e6b184608dc23d4fa165820d57c08fb890dbae503029.

## Conditions and limitations

- Bangumi's official developer agreement (https://bgm.tv/about/copyright)
  authorizes creating apps and services using API and archive data. Its
  wiki content license links to CC BY-SA 3.0, which permits commercial use
  of covered material with credit, license compliance and share-alike.
  Terms separately restrict unauthorized provision of platform data to
  third parties and require deletion on termination of platform use.
  Confirm the intended independent tracker, local data persistence and
  public-facing catalog rights with the provider before launch. Do not
  interpret a public download or CC notice as clearance for third-party
  artwork, descriptions or permanent independent redistribution.
- Read the subject JSON-lines file only. Filter explicit anime category
  and explicit non-adult status; use only names, factual alias fields,
  release year, platform and explicit information-provider reference URLs
  as identity evidence. Do not retrieve referenced provider content.
  Ignore other archive members, names of people, images, ratings,
  narrative content, links to video or streaming resources, and user data.
- Match candidate titles and years/explicit IDs under the prior
  conservative matcher; known formats and years or provider IDs must
  not conflict. Count only distinct baseline rows for matched coverage.
  Archive candidates and cumulative coverage are **potential only**,
  not a unique-title count or commercial clearance.
- The previous two pinned sources are rechecked with the same rules.
  Wikidata remains explicitly deferred following prior endpoint errors.

No source data or title-level matches are saved back to the public
repository or uploaded as CI artifacts. Only aggregate counts are
logged. Existing FRAME beta and production are unchanged.
The paid commercial release gate remains closed pending evidence,
coverage assessment and separate release authorization. No money spent.
