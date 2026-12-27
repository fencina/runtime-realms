# Product

## Vision

A personal technology blog where each article explains an engineering concept through a short fantasy
story. Every technical event in the story comes from a recorded run of real code against real
infrastructure, and the reader can inspect that code, the events and the observed state.

**Audience:** intermediate and advanced developers. Engineering accuracy comes before spectacle.

## Principles

- Implement the real example first, record it, then build the story around the recording.
- Never invent, interpolate or simulate infrastructure behaviour.
- Separate what was observed from what was derived.
- Show the code that actually ran.
- Readers watch and control progression; they do not play a game.
- No paid services needed to run, build or read the blog.

## MVP scope

- Homepage, catalog and one complete RabbitMQ episode in English, Spanish and Japanese
- Episode player: next, previous, restart, replay, progress, experiment selection
- Animated original pixel-art scenes
- Code inspector, event console and state inspector, synchronized with the recording
- Local lab using Docker Compose, with recorder and integration tests
- Documentation for creating another episode by hand

Experiments: a basic queue, competing consumers, two prefetch settings, and a consumer that dies
before acknowledging.

## Out of scope

Broker simulations, gameplay, accounts, a CMS, a public SDK, automated episode generation, MCP
servers, live browser connections to RabbitMQ, hosted labs, and further articles.

## Languages

English is canonical. Japanese is marked as pending linguistic review until a fluent reviewer
approves it. Code, identifiers and technical documentation stay in English.
