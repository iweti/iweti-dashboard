.DEFAULT_GOAL := help

.PHONY: help build dev test lint format

help:
	@printf '%s\n' 'make build   Compilar o projeto' \
		'make dev     Iniciar o ambiente de desenvolvimento' \
		'make test    Executar os testes' \
		'make lint    Verificar a qualidade do código' \
		'make format  Formatar o código' \
		'make help    Exibir esta ajuda'

build:
	bun run build

dev:
	bun run dev

test:
	bun run test

lint:
	bun run lint

format:
	bun run --bun prettier --write .
