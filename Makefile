.PHONY: setup run stop test logs clean

setup:
	docker compose build

run:
	docker compose up -d

stop:
	docker compose down

test:
	cd harness && npm install && npx playwright install --with-deps chromium && npx playwright test

logs:
	docker compose logs -f

clean:
	docker compose down -v --remove-orphans
