# Soroban Project Makefile

.PHONY: build test clean deploy

build:
	cargo build --target wasm32-unknown-unknown --release
	@echo "Optimizing contract..."
	soroban contract optimize --wasm target/wasm32-unknown-unknown/release/escrow.wasm

test:
	cargo test

clean:
	cargo clean

deploy: build
	soroban contract deploy --wasm target/wasm32-unknown-unknown/release/escrow.optimized.wasm --source-account default --network testnet
