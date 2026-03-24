#![cfg(test)]

use super::*;
use soroban_sdk::testutils::{Address as _, Events};
use soroban_sdk::{token, vec, Address, Env, IntoVal, Symbol};

#[test]
fn test_escrow_flow() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let freelancer = Address::generate(&env);
    let token_admin = Address::generate(&env);
    
    // Deploy token
    let token_address = env.register_stellar_asset_contract(token_admin);
    let token = token::Client::new(&env, &token_address);
    let token_admin_client = token::StellarAssetClient::new(&env, &token_address);
    
    // Mint tokens to client
    token_admin_client.mint(&client, &1000);

    // Deploy escrow contract
    let contract_id = env.register_contract(None, EscrowContract);
    let client_escrow = EscrowContractClient::new(&env, &contract_id);

    // 1. Init Escrow
    let amount = 500i128;
    let escrow_id = client_escrow.init_escrow(&client, &freelancer, &token_address, &amount);
    
    assert_eq!(escrow_id, 0);
    let escrow = client_escrow.get_escrow(&escrow_id);
    assert_eq!(escrow.status, EscrowStatus::Pending);

    // 2. Deposit
    client_escrow.deposit(&escrow_id);
    assert_eq!(token.balance(&client), 500);
    assert_eq!(token.balance(&contract_id), 500);
    
    let escrow = client_escrow.get_escrow(&escrow_id);
    assert_eq!(escrow.status, EscrowStatus::Funded);

    // 3. Submit Work
    client_escrow.submit_work(&escrow_id);
    let escrow = client_escrow.get_escrow(&escrow_id);
    assert_eq!(escrow.status, EscrowStatus::Submitted);

    // 4. Approve
    client_escrow.approve(&escrow_id);
    assert_eq!(token.balance(&freelancer), 500);
    assert_eq!(token.balance(&contract_id), 0);
    
    let escrow = client_escrow.get_escrow(&escrow_id);
    assert_eq!(escrow.status, EscrowStatus::Completed);
}

#[test]
fn test_cancel_escrow() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let freelancer = Address::generate(&env);
    let token_address = Address::generate(&env);
    
    let contract_id = env.register_contract(None, EscrowContract);
    let client_escrow = EscrowContractClient::new(&env, &contract_id);

    let escrow_id = client_escrow.init_escrow(&client, &freelancer, &token_address, &100);
    client_escrow.cancel_escrow(&escrow_id);
    
    let escrow = client_escrow.get_escrow(&escrow_id);
    assert_eq!(escrow.status, EscrowStatus::Cancelled);
}

#[test]
#[should_panic(expected = "Only pending escrows can be cancelled")]
fn test_cannot_cancel_funded_escrow() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let freelancer = Address::generate(&env);
    let token_admin = Address::generate(&env);
    let token_address = env.register_stellar_asset_contract(token_admin);
    let token_admin_client = token::StellarAssetClient::new(&env, &token_address);
    token_admin_client.mint(&client, &1000);

    let contract_id = env.register_contract(None, EscrowContract);
    let client_escrow = EscrowContractClient::new(&env, &contract_id);

    let escrow_id = client_escrow.init_escrow(&client, &freelancer, &token_address, &500);
    client_escrow.deposit(&escrow_id);
    
    // Should panic
    client_escrow.cancel_escrow(&escrow_id);
}
