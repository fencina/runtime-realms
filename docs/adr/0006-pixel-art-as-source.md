# 6. Pixel art as source

Status: accepted

## Context

The scenes need original pixel art that can be reviewed, changed by people and coding agents, and
reused in later episodes. Binary sprite sheets need an image editor and cannot be reviewed in a diff.

## Decision

Draw sprites as text grids with one shared palette, in `apps/web/src/art`. The build renders them to
PNG with a small encoder on top of `node:zlib`. The browser downloads only the PNGs.

## Consequences

- All artwork is original and needs no licence tracking or image dependency.
- A diff shows which pixels changed, and a test rejects malformed drawings.
- Large or painterly images would be impractical this way. A sheet can be replaced by an ordinary PNG
  of the same size without changing the scene.
