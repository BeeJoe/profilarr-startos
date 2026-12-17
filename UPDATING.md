# Updating Profilarr

## Determining the upstream version

Read the latest stable [upstream release](https://github.com/Dictionarry-Hub/profilarr/releases/latest) and strip the leading `v` for both image tags.

```sh
tag=$(gh release view --repo Dictionarry-Hub/profilarr --json tagName --jq '.tagName | ltrimstr("v")')
```

### Profilarr

```sh
docker buildx imagetools inspect "ghcr.io/dictionarry-hub/profilarr:$tag"
```

### Parser

```sh
docker buildx imagetools inspect "ghcr.io/dictionarry-hub/profilarr-parser:$tag"
```

## Applying the bump

Confirm that both indexes contain Linux amd64 and arm64 images. Update both pins in `startos/manifest/index.ts` together. Use each image’s top-level index digest after `@` so the pin covers both architectures.

### Profilarr

Set `images.profilarr.source.dockerTag` to `ghcr.io/dictionarry-hub/profilarr:<tag>@<digest>`.

### Parser

Set `images.parser.source.dockerTag` to `ghcr.io/dictionarry-hub/profilarr-parser:<tag>@<digest>` using the parser’s own digest.
