const dotenv = require('dotenv');
dotenv.config();

const {
  Connection, 
  PublicKey, 
  clusterApiUrl, 
  LAMPORTS_PER_SOL, 
  Transaction, 
  SystemProgram,
  Keypair
} = require('@solana/web3.js');
const anchor = require('@coral-xyz/anchor');
const { Program, AnchorProvider, Wallet } = anchor;
const { EphemeralRollup } = require('@magicblock-labs/ephemeral-rollups-sdk');
const bs58 = require('bs58');
const idl = require('./idl/anchor_trading.json');

// Initialize connection
const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
const programId = new PublicKey(process.env.COUNTER_PROGRAM_ID || '7JbHUh6g8vD4Z8n6QUWxam7xtUR9GS7TL1zU3XmACbGY');

// Create wallet from private key
let wallet;
if (process.env.PRIVATE_KEY) {
  const bs58Decode = bs58.default ? bs58.default.decode : bs58.decode;
  const secretKey = bs58Decode(process.env.PRIVATE_KEY);
  const keypair = Keypair.fromSecretKey(secretKey);
  wallet = new Wallet(keypair);
} else {
  throw new Error('PRIVATE_KEY environment variable is required');
}

// Initialize provider and program
const provider = new AnchorProvider(connection, wallet, AnchorProvider.defaultOptions());
// Parse IDL if it's a string, otherwise use as-is
let parsedIdl = typeof idl === 'string' ? JSON.parse(idl) : idl;

// Create a modified IDL with proper account structure for Anchor
const modifiedIdl = {
  ...parsedIdl,
  accounts: parsedIdl.accounts ? parsedIdl.accounts.map(account => {
    const typeDef = parsedIdl.types.find(t => t.name === account.name);
    if (typeDef && typeDef.type) {
      return {
        name: account.name,
        discriminator: account.discriminator,
        type: typeDef.type
      };
    }
    // If no type found, create a minimal account definition
    return {
      name: account.name,
      discriminator: account.discriminator,
      type: {
        kind: 'struct',
        fields: []
      }
    };
  }) : []
};

let program;
try {
  program = new Program(modifiedIdl, programId, provider);
} catch (error) {
  // If account namespace fails, create program without it by removing accounts temporarily
  console.warn('Warning: Program initialization had issues, using workaround:', error.message);
  const idlWithoutAccounts = { ...modifiedIdl, accounts: [] };
  program = new Program(idlWithoutAccounts, programId, provider);
  // Manually add account methods if needed
  if (modifiedIdl.accounts && modifiedIdl.accounts.length > 0) {
    program._idl = modifiedIdl; // Store original IDL for manual account fetching
  }
}

// Constants from IDL
const MAGIC_PROGRAM_ID = new PublicKey('Magic11111111111111111111111111111111111111');
const MAGIC_CONTEXT_ID = new PublicKey('MagicContext1111111111111111111111111111111');
const DELEGATION_PROGRAM_ID = new PublicKey('DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh');
const SYSTEM_PROGRAM_ID = SystemProgram.programId;

// PDA seeds
const COUNTER_SEED = 'test-pda';

/**
 * Get the Counter PDA
 * @returns {Promise<PublicKey>} Counter PDA public key
 */
async function getCounterPDA() {
  const [counterPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from(COUNTER_SEED)],
    programId
  );
  return counterPDA;
}

/**
 * Get the Buffer PDA
 * @param {PublicKey} pda - The PDA to delegate
 * @returns {Promise<PublicKey>} Buffer PDA public key
 */
async function getBufferPDA(pda) {
  const [bufferPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('buffer'), pda.toBuffer()],
    programId
  );
  return bufferPDA;
}

/**
 * Get the Delegation Record PDA
 * @param {PublicKey} pda - The PDA to delegate
 * @returns {Promise<PublicKey>} Delegation Record PDA public key
 */
async function getDelegationRecordPDA(pda) {
  const [delegationRecordPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('delegation'), pda.toBuffer()],
    DELEGATION_PROGRAM_ID
  );
  return delegationRecordPDA;
}

/**
 * Get the Delegation Metadata PDA
 * @param {PublicKey} pda - The PDA to delegate
 * @returns {Promise<PublicKey>} Delegation Metadata PDA public key
 */
async function getDelegationMetadataPDA(pda) {
  const [delegationMetadataPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('delegation-metadata'), pda.toBuffer()],
    DELEGATION_PROGRAM_ID
  );
  return delegationMetadataPDA;
}

/**
 * Initialize the counter
 * @returns {Promise<string>} Transaction signature
 */
async function initialize() {
  try {
    const counterPDA = await getCounterPDA();
    console.log('counterPDA----------', counterPDA);
    const user = wallet.publicKey;

    const tx = await program.methods
      .initialize()
      .accounts({
        counter: counterPDA,
        user: user,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .rpc();

    console.log('Initialize transaction signature:', tx);
    return tx;
  } catch (error) {
    console.error('Error initializing counter:', error);
    throw error;
  }
}

/**
 * Increment the counter
 * @returns {Promise<string>} Transaction signature
 */
async function increment() {
  try {
    const counterPDA = await getCounterPDA();
    console.log('counterPDA----------', counterPDA);
    const tx = await program.methods
      .increment()
      .accounts({
        counter: counterPDA,
      })
      .rpc();

    console.log('Increment transaction signature:', tx);
    return tx;
  } catch (error) {
    console.error('Error incrementing counter:', error);
    throw error;
  }
}

/**
 * Increment the counter and manually commit the account in the Ephemeral Rollup session
 * @returns {Promise<string>} Transaction signature
 */
async function incrementAndCommit() {
  try {
    const counterPDA = await getCounterPDA();
    const payer = wallet.publicKey;

    const tx = await program.methods
      .incrementAndCommit()
      .accounts({
        payer: payer,
        counter: counterPDA,
        magicProgram: MAGIC_PROGRAM_ID,
        magicContext: MAGIC_CONTEXT_ID,
      })
      .rpc();

    console.log('Increment and commit transaction signature:', tx);
    return tx;
  } catch (error) {
    console.error('Error incrementing and committing:', error);
    throw error;
  }
}

/**
 * Delegate the account to the delegation program
 * @returns {Promise<string>} Transaction signature
 */
async function delegate() {
  try {
    const counterPDA = await getCounterPDA();
    const payer = wallet.publicKey;
    const bufferPDA = await getBufferPDA(counterPDA);
    const delegationRecordPDA = await getDelegationRecordPDA(counterPDA);
    const delegationMetadataPDA = await getDelegationMetadataPDA(counterPDA);

    const tx = await program.methods
      .delegate()
      .accounts({
        payer: payer,
        bufferPda: bufferPDA,
        delegationRecordPda: delegationRecordPDA,
        delegationMetadataPda: delegationMetadataPDA,
        pda: counterPDA,
        ownerProgram: programId,
        delegationProgram: DELEGATION_PROGRAM_ID,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .rpc();

    console.log('Delegate transaction signature:', tx);
    return tx;
  } catch (error) {
    console.error('Error delegating:', error);
    throw error;
  }
}

/**
 * Undelegate the account from the delegation program
 * @returns {Promise<string>} Transaction signature
 */
async function undelegate() {
  try {
    const counterPDA = await getCounterPDA();
    const payer = wallet.publicKey;

    const tx = await program.methods
      .undelegate()
      .accounts({
        payer: payer,
        counter: counterPDA,
        magicProgram: MAGIC_PROGRAM_ID,
        magicContext: MAGIC_CONTEXT_ID,
      })
      .rpc();

    console.log('Undelegate transaction signature:', tx);
    return tx;
  } catch (error) {
    console.error('Error undelegating:', error);
    throw error;
  }
}

/**
 * Process undelegation
 * @param {Buffer[]} accountSeeds - Account seeds for PDA derivation
 * @returns {Promise<string>} Transaction signature
 */
async function processUndelegation(accountSeeds) {
  try {
    // Note: This function requires specific accounts that need to be derived
    // based on the accountSeeds parameter. The exact implementation depends
    // on the program's requirements.
    const tx = await program.methods
      .processUndelegation(accountSeeds)
      .accounts({
        baseAccount: null, // Needs to be derived from seeds
        buffer: null, // Needs to be derived from seeds
        payer: wallet.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .rpc();

    console.log('Process undelegation transaction signature:', tx);
    return tx;
  } catch (error) {
    console.error('Error processing undelegation:', error);
    throw error;
  }
}

/**
 * Get the counter account data
 * @returns {Promise<Object>} Counter account data
 */
async function getCounter() {
  try {
    const counterPDA = await getCounterPDA();
    // Try to fetch using account namespace, fallback to direct account fetch
    let counterAccount;
    try {
      counterAccount = await program.account.counter.fetch(counterPDA);
    } catch (e) {
      // Fallback: fetch account data directly and decode
      const accountInfo = await connection.getAccountInfo(counterPDA);
      if (!accountInfo) {
        throw new Error('Counter account not found');
      }
      // Decode using the IDL type definition
      const counterType = parsedIdl.types.find(t => t.name === 'Counter');
      if (counterType) {
        // Simple decoding - in production, use proper Anchor decoding
        const data = accountInfo.data.slice(8); // Skip discriminator
        const count = data.readBigUInt64LE(0);
        counterAccount = { count };
      } else {
        throw new Error('Counter type not found in IDL');
      }
    }
    return counterAccount;
  } catch (error) {
    console.error('Error fetching counter:', error);
    throw error;
  }
}

/**
 * Get the balance of a wallet
 * @param {PublicKey} publicKey - Public key of the wallet
 * @returns {Promise<number>} Balance in SOL
 */
async function getBalance(publicKey) {
  try {
    const balance = await connection.getBalance(publicKey);
    return balance / LAMPORTS_PER_SOL;
  } catch (error) {
    console.error('Error fetching balance:', error);
    throw error;
  }
}

/**
 * Request an airdrop of SOL to a wallet
 * @param {PublicKey} publicKey - Public key of the wallet
 * @param {number} amount - Amount in SOL
 * @returns {Promise<string>} Transaction signature
 */
async function requestAirdrop(publicKey, amount = 1) {
  try {
    const signature = await connection.requestAirdrop(
      publicKey,
      amount * LAMPORTS_PER_SOL
    );
    await connection.confirmTransaction(signature, 'confirmed');
    console.log('Airdrop transaction signature:', signature);
    return signature;
  } catch (error) {
    console.error('Error requesting airdrop:', error);
    throw error;
  }
}

/**
 * Get owner program ID
 * @returns {PublicKey} Owner program ID
 */
function getOwnerProgram() {
  return programId;
}

/**
 * Get delegation program ID
 * @returns {PublicKey} Delegation program ID
 */
function getDelegationProgram() {
  return DELEGATION_PROGRAM_ID;
}

/**
 * Get system program ID
 * @returns {PublicKey} System program ID
 */
function getSystemProgram() {
  return SYSTEM_PROGRAM_ID;
}

module.exports = {
  connection,
  programId,
  provider,
  program,
  wallet,
  initialize,
  increment,
  incrementAndCommit,
  delegate,
  undelegate,
  processUndelegation,
  getCounter,
  getCounterPDA,
  getBufferPDA,
  getDelegationRecordPDA,
  getDelegationMetadataPDA,
  getBalance,
  requestAirdrop,
  getOwnerProgram,
  getDelegationProgram,
  getSystemProgram,
};
