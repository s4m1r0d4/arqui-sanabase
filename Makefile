.PHONY: up up-d down logs restart clean

# Levanta todo en primer plano, borrando antes los volúmenes anónimos.
up:
	docker compose down -v --remove-orphans
	docker compose up --build

# Igual que `up`, pero en segundo plano.
up-d:
	docker compose down -v --remove-orphans
	docker compose up -d --build

# Detiene y elimina contenedores, red y volúmenes anónimos.
down:
	docker compose down -v --remove-orphans

# Sigue los logs de todos los servicios.
logs:
	docker compose logs -f

# Reinicia solo MongoDB. Al usar volúmenes anónimos, los datos se conservan.
restart:
	docker compose restart mongo

# Elimina contenedores y volúmenes sin volver a levantar.
clean:
	docker compose down -v --remove-orphans
