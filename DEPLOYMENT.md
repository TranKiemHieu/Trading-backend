# Solana Program Deployment Guide

## Completed Setup

1. ✅ Updated Node.js version requirement to ^20 in `package.json`
2. ✅ Fixed and completed `smartContractInteraction.js` with all IDL functions:
   - `initialize()` - Initialize the counter
   - `increment()` - Increment the counter
   - `incrementAndCommit()` - Increment and commit to Ephemeral Rollup
   - `delegate()` - Delegate the account to the delegation program
   - `undelegate()` - Undelegate the account
   - `processUndelegation()` - Process undelegation
   - Helper functions for PDAs and account fetching
3. ✅ Created `.env` file with necessary environment variables
4. ✅ Updated `Anchor.toml` for devnet deployment
5. ✅ Installed npm modules including `@magicblock-labs/ephemeral-rollups-sdk@0.4.1`
6. ✅ Created deployment script

## Program Functions

All functions from the IDL are implemented in `smartContractInteraction.js`:

### Core Functions
- **initialize()** - Initialize the counter account
- **increment()** - Increment the counter (on-chain)
- **incrementAndCommit()** - Increment and commit to Ephemeral Rollup
- **delegate()** - Delegate the counter PDA to MagicBlock's delegation program
- **undelegate()** - Undelegate the counter PDA
- **processUndelegation()** - Process undelegation with custom seeds

### Helper Functions
- **getCounter()** - Fetch counter account data
- **getCounterPDA()** - Get the Counter PDA address
- **getBufferPDA()** - Get the Buffer PDA address
- **getDelegationRecordPDA()** - Get the Delegation Record PDA
- **getDelegationMetadataPDA()** - Get the Delegation Metadata PDA
- **getBalance()** - Get wallet balance in SOL
- **requestAirdrop()** - Request SOL airdrop

## Deployment

### Prerequisites
- Solana CLI installed
- Anchor CLI installed
- Wallet with sufficient SOL (~2.2 SOL for deployment)

### Deploy to Devnet

1. **Option 1: Use the deployment script**
   ```bash
   cd anchor-counter
   ./deploy-devnet.sh
   ```

2. **Option 2: Manual deployment**
   ```bash
   cd anchor-counter
   solana config set --url devnet
   anchor build
   anchor deploy --provider.cluster devnet
   ```

### Program ID
The program ID is configured as: `7JbHUh6g8vD4Z8n6QUWxam7xtUR9GS7TL1zU3XmACbGY`

## Environment Variables

The `.env` file contains:
- `COUNTER_PROGRAM_ID` - Program ID (already set)
- `PRIVATE_KEY` - Base58 encoded private key (already set from generated keypair)
- `CLUSTER` - Network (devnet)

## Usage Example

```javascript
const {
  initialize,
  increment,
  incrementAndCommit,
  getCounter,
  getCounterPDA
} = require('./smartContractInteraction');

// Initialize counter
await initialize();

// Increment counter
await increment();

// Increment and commit to Ephemeral Rollup
await incrementAndCommit();

// Get counter value
const counter = await getCounter();
console.log('Counter value:', counter.count.toString());
```

## Notes

- The program uses MagicBlock's Ephemeral Rollup SDK version 0.4.1
- All transactions are configured for devnet
- The wallet keypair is loaded from the `PRIVATE_KEY` environment variable
- Make sure you have Node.js 20+ installed for optimal compatibility

