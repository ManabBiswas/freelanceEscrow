#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

mod test;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum EscrowStatus {
    Pending,
    Funded,
    Submitted,
    Completed,
    Refunded,
    Cancelled,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Escrow {
    pub id: u64,
    pub client: Address,
    pub freelancer: Address,
    pub token: Address,
    pub amount: i128,
    pub status: EscrowStatus,
}

#[contracttype]
pub enum DataKey {
    Escrow(u64),
    NextId,
}

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    pub fn init_escrow(
        env: Env,
        client: Address,
        freelancer: Address,
        token: Address,
        amount: i128,
    ) -> u64 {
        client.require_auth();
        
        if amount <= 0 {
            panic!("Amount must be greater than 0");
        }

        if client == freelancer {
            panic!("Client and freelancer cannot be the same");
        }

        let id = env.storage().instance().get(&DataKey::NextId).unwrap_or(0u64);
        
        let escrow = Escrow {
            id,
            client: client.clone(),
            freelancer: freelancer.clone(),
            token: token.clone(),
            amount,
            status: EscrowStatus::Pending,
        };
        
        env.storage().persistent().set(&DataKey::Escrow(id), &escrow);
        env.storage().instance().set(&DataKey::NextId, &(id + 1));
        
        env.events().publish(
            (soroban_sdk::symbol_short!("init"), id),
            (client, freelancer, token, amount)
        );
        id
    }

    pub fn cancel_escrow(env: Env, id: u64) {
        let mut escrow: Escrow = env.storage().persistent().get(&DataKey::Escrow(id)).unwrap();
        
        if escrow.status != EscrowStatus::Pending {
            panic!("Only pending escrows can be cancelled");
        }
        
        escrow.client.require_auth();
        
        escrow.status = EscrowStatus::Cancelled;
        env.storage().persistent().set(&DataKey::Escrow(id), &escrow);
        
        env.events().publish((soroban_sdk::symbol_short!("cancel"), id), escrow.client);
    }

    pub fn deposit(env: Env, id: u64) {
        let mut escrow: Escrow = env.storage().persistent().get(&DataKey::Escrow(id)).unwrap();
        
        if escrow.status != EscrowStatus::Pending {
            panic!("Escrow is not pending");
        }
        
        escrow.client.require_auth();
        
        let token_client = soroban_sdk::token::Client::new(&env, &escrow.token);
        token_client.transfer(&escrow.client, &env.current_contract_address(), &escrow.amount);
        
        escrow.status = EscrowStatus::Funded;
        env.storage().persistent().set(&DataKey::Escrow(id), &escrow);
        
        env.events().publish((soroban_sdk::symbol_short!("deposit"), id), escrow.amount);
    }

    pub fn submit_work(env: Env, id: u64) {
        let mut escrow: Escrow = env.storage().persistent().get(&DataKey::Escrow(id)).unwrap();
        
        if escrow.status != EscrowStatus::Funded {
            panic!("Escrow is not funded");
        }
        
        escrow.freelancer.require_auth();
        
        escrow.status = EscrowStatus::Submitted;
        env.storage().persistent().set(&DataKey::Escrow(id), &escrow);
        
        env.events().publish((soroban_sdk::symbol_short!("submit"), id), escrow.freelancer);
    }

    pub fn approve(env: Env, id: u64) {
        let mut escrow: Escrow = env.storage().persistent().get(&DataKey::Escrow(id)).unwrap();
        
        if escrow.status != EscrowStatus::Submitted {
            panic!("Work not submitted yet");
        }
        
        escrow.client.require_auth();
        
        let token_client = soroban_sdk::token::Client::new(&env, &escrow.token);
        token_client.transfer(&env.current_contract_address(), &escrow.freelancer, &escrow.amount);
        
        escrow.status = EscrowStatus::Completed;
        env.storage().persistent().set(&DataKey::Escrow(id), &escrow);
        
        env.events().publish((soroban_sdk::symbol_short!("approve"), id), escrow.client);
    }

    pub fn refund(env: Env, id: u64) {
        let mut escrow: Escrow = env.storage().persistent().get(&DataKey::Escrow(id)).unwrap();
        
        if escrow.status != EscrowStatus::Funded && escrow.status != EscrowStatus::Submitted {
            panic!("Cannot be refunded in current status");
        }
        
        escrow.client.require_auth();
        
        let token_client = soroban_sdk::token::Client::new(&env, &escrow.token);
        token_client.transfer(&env.current_contract_address(), &escrow.client, &escrow.amount);
        
        escrow.status = EscrowStatus::Refunded;
        env.storage().persistent().set(&DataKey::Escrow(id), &escrow);
        
        env.events().publish((soroban_sdk::symbol_short!("refund"), id), escrow.client);
    }

    pub fn get_escrow(env: Env, id: u64) -> Escrow {
        env.storage().persistent().get(&DataKey::Escrow(id)).unwrap()
    }
}
