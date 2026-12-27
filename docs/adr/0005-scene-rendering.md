# 5. Scene rendering

Status: accepted, after a proof of concept

## Context

Scenes show about a dozen characters walking between fixed places. The candidates were PixiJS, Phaser,
Motion, canvas and plain DOM with CSS.

## Decision

Render scenes as DOM elements. A pure function turns the replayed state into positions, and CSS
transitions animate the difference. Sprite frames use CSS `steps()`.

The proof of concept replayed a real recording this way. Movement was smooth, stepping backwards
needed no extra code because positions depend only on state, and tests could read the scene directly.

## Consequences

- No rendering library to download, and reduced motion is a media query.
- The scene is decorative and hidden from assistive technology. Everything it shows is also available
  as text in the narrative, event console and state inspector.
- Hundreds of sprites or per-pixel effects would justify PixiJS. It could replace the scene component
  without touching the replay engine or the layout function.
