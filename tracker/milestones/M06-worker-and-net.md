---
id: M06
name: Cloudflare Worker + Durable Objects + WSS protocol
status: backlog
foundation: yes
---

# M06 — Cloudflare Worker + Durable Objects + WSS protocol

## Goal

Server-authoritative networked match. One Durable Object per match, websocket transport, client `net/` transport replaces the local-only loop for human matches.

## Acceptance

- `packages/worker/` — Worker entry, DO class for match host, matchmaker, basic Firestore writes at match-end.
- `packages/client/net/` — WSS client transport, message envelope per `shared/wire.ts`, reconnect handling stub.
- Engine runs identically server-side and client-side (server source of truth for hidden hands; client renders own hand only).
- 1v1 networked match plays end-to-end against another browser instance.
- 6-FFA networked match plays end-to-end (4–6 humans).
- Shot clock enforced server-side, displayed client-side.
- dependency-cruiser passes.

## Tickets

(planning pass before this milestone)

## Notes

This is the largest milestone in the foundation. Likely splits into 4–6 parallelizable tickets after planning pass.
