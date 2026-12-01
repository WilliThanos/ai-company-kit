# Architecture: <target name>

## 1. Context (C4 level 1)
```mermaid
flowchart LR
  user[User] --> system[System]
```

## 2. Containers (C4 level 2)
```mermaid
flowchart LR
  web[Web] --> api[API] --> db[(Database)]
```

## 3. Components, data model, API contracts

## 4. Environments
| | Local | Staging | Production |
|---|---|---|---|
| URL | | | |
| Config source | | | |
| Secrets | | | |
| Cloud auth from CI | n/a | OIDC role | OIDC role |

## 5. Infrastructure as code
<Tool, layout, state backend.>

## 6. Well-Architected review
- **Operational excellence:**
- **Security:**
- **Reliability:**
- **Performance:**
- **Cost (monthly estimate and assumptions):**
- **Sustainability:**

## 7. Test strategy
<Pyramid, AC-to-test mapping, gate command.>

## 8. Makefile contract
| Target | Behaviour |
|---|---|
| ci-setup | |
| lint | |
| test | |
| build | |
| deploy-staging | |
| smoke-staging | |
| deploy-prod | |
| smoke-prod | |

## 9. Observability
<Health endpoint, log format, the alerts that matter.>

## 10. Rollback
<App rollback, data rollback, how long it takes.>

## ADRs
- 
