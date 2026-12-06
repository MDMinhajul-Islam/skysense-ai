.PHONY: dev test build up down migrate
dev:
	docker compose up --build
test:
	docker compose run --rm backend pytest -q
	cd frontend && pnpm test
build:
	cd frontend && pnpm build
up:
	docker compose up --build -d
down:
	docker compose down
migrate:
	docker compose run --rm backend alembic upgrade head

