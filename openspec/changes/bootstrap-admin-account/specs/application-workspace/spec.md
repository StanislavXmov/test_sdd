# Spec Delta

## ADDED Requirements

### Requirement: Trusted activation origin
Local application startup SHALL provide a trusted HTTPS browser origin for the web client and proxied API. Issuing commands SHALL use a validated server-configured APP_ORIGIN only.

#### Scenario: Local HTTPS
- **WHEN** the documented development stack runs with a trusted local certificate
- **THEN** the Russian root page, readiness probe and activation page work through one HTTPS origin without browser certificate exceptions and the catalog still starts independently

#### Scenario: Missing certificate
- **WHEN** the application development server has missing or unusable TLS material
- **THEN** startup fails safely without HTTP fallback or disclosure of private keys

#### Scenario: Development origin mismatch
- **WHEN** the configured APP_ORIGIN differs from the effective local development server origin
- **THEN** local application startup fails with a safe configuration error before serving application traffic
- **AND** no automatic origin override occurs

#### Scenario: Invalid origin
- **WHEN** APP_ORIGIN is missing, malformed, non-HTTPS or contains credentials, a non-root path, query or fragment
- **THEN** a command capable of issuance fails before mutation without disclosing configuration values

#### Scenario: Trusted link construction
- **WHEN** a valid configured origin includes an explicit port
- **THEN** issued links use that origin and /activate#token=<token> with no operator or request override
