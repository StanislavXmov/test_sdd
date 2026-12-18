# Proposal

## Why

The first administrator provisioning command in step 04 needs a durable record of who acted and what happened. A shared audit writer can protect that record without storing activation links or private meeting content.

## What Changes

- Persist append-only events with historical actors, outcomes, related operation IDs and minimal field changes.
- Commit successful writes with their events. Record unsuccessful attempts independently and signal audit loss while preserving the original failure.
- Restrict fields by event and check values for secrets before recording them.
- **BREAKING** Separate runtime and migration database credentials. Update local setup and test existing volumes as well as clean installs.

## Capabilities

### New Capabilities

- `audit-trail` covers protected event storage, privacy, transaction boundaries and failure handling.

### Modified Capabilities

None.

## Impact

The API, PostgreSQL migrations, local configuration, setup instructions and isolated verification suite change. Existing health contracts and explicit migration behavior stay intact. Use synthetic callers until feature changes introduce real producers. Account workflows, browser changes, audit browsing and filtering (step 22), export, automated deletion and external monitoring infrastructure are outside this change.
