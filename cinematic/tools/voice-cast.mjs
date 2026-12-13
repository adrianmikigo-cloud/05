#!/usr/bin/env node
// Forwarder: the casting pipeline lives at the repository root (`tools/voice-cast.mjs`)
// so `tests/cinematic-cast.mjs` can run it from the repo root. This shim keeps the
// documented `node tools/voice-cast.mjs …` command working from inside `cinematic/`.
await import('../../tools/voice-cast.mjs');
