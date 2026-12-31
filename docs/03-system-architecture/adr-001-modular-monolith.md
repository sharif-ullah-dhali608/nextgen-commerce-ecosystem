# ADR-001: Modular Monolith Architecture

## Status
Accepted

## Context
NextGen Commerce Ecosystem spans multi-tenant commerce, marketplace, B2B, inventory, POS, procurement, finance, CRM, logistics, integrations, and automation.

## Decision
Adopt a Django 5.1 Modular Monolith (Python 3.13 + DRF) under `services/backend/apps/` with strict module boundaries, outbox-driven async events, and optional future worker extraction under `services/backend/workers/`.
