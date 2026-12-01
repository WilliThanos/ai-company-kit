# Makefile contract. CI, the quality-gate hook and the deploy workflow call only these targets.
# devops-sre replaces every TODO stub in story S-000, following docs/03-architecture.md.

.PHONY: ci-setup lint test build deploy-staging smoke-staging deploy-prod smoke-prod

ci-setup:
	@echo "TODO(devops-sre): install the toolchain and dependencies" && exit 1

lint:
	@echo "TODO(devops-sre): run linters and format checks" && exit 1

test:
	@echo "TODO(devops-sre): run the automated test suite (quality gate)" && exit 1

build:
	@echo "TODO(devops-sre): build the deployable artifact" && exit 1

deploy-staging:
	@echo "TODO(devops-sre): deploy the current commit to staging" && exit 1

smoke-staging:
	@echo "TODO(devops-sre): smoke test staging (health + critical path)" && exit 1

deploy-prod:
	@echo "TODO(devops-sre): deploy to production (runs only in GitHub Actions)" && exit 1

smoke-prod:
	@echo "TODO(devops-sre): smoke test production" && exit 1
