/**
 * Example usage of smartContractInteraction.js
 * 
 * This file demonstrates how to use all the functions
 * to interact with the Anchor Counter program on devnet.
 */

const {
  initialize,
  increment,
  incrementAndCommit,
  delegate,
  undelegate,
  getCounter,
  getCounterPDA,
  getBalance,
  requestAirdrop,
  wallet,
  connection,
  programId
} = require('./smartContractInteraction.js');

async function exampleUsage() {
  console.log('🚀 Anchor Counter Program - Example Usage\n');
  console.log('='.repeat(60));
  
  try {
    // Check wallet balance
    console.log('\n📊 Wallet Information:');
    const balance = await getBalance(wallet.publicKey);
    console.log(`   Address: ${wallet.publicKey.toString()}`);
    console.log(`   Balance: ${balance} SOL`);
    console.log(`   Program ID: ${programId.toString()}`);
    
    // Get Counter PDA
    console.log('\n📍 Counter PDA:');
    const counterPDA = await getCounterPDA();
    console.log(`   Counter PDA: ${counterPDA.toString()}`);
    
    // Check if counter is initialized
    console.log('\n🔍 Checking Counter Status:');
    try {
      const counter = await getCounter();
      console.log(`   ✅ Counter is initialized`);
      console.log(`   Current count: ${counter.count ? counter.count.toString() : 'N/A'}`);
    } catch (error) {
      console.log(`   ℹ️  Counter not initialized yet`);
      console.log(`   Run initialize() to create the counter account`);
    }
    
    // Example: Initialize counter (commented out to prevent accidental execution)
    console.log('\n💡 Example: Initialize Counter');
    console.log('   const { initialize } = require("./smartContractInteraction");');
    console.log('   const tx = await initialize();');
    console.log('   console.log("Initialize TX:", tx);');
    
    // Example: Increment counter
    console.log('\n💡 Example: Increment Counter');
    console.log('   const { increment } = require("./smartContractInteraction");');
    console.log('   const tx = await increment();');
    console.log('   console.log("Increment TX:", tx);');
    
    // Example: Increment and commit to Ephemeral Rollup
    console.log('\n💡 Example: Increment and Commit to Ephemeral Rollup');
    console.log('   const { incrementAndCommit } = require("./smartContractInteraction");');
    console.log('   const tx = await incrementAndCommit();');
    console.log('   console.log("Increment and Commit TX:", tx);');
    
    // Example: Delegate
    console.log('\n💡 Example: Delegate Counter');
    console.log('   const { delegate } = require("./smartContractInteraction");');
    console.log('   const tx = await delegate();');
    console.log('   console.log("Delegate TX:", tx);');
    
    // Example: Undelegate
    console.log('\n💡 Example: Undelegate Counter');
    console.log('   const { undelegate } = require("./smartContractInteraction");');
    console.log('   const tx = await undelegate();');
    console.log('   console.log("Undelegate TX:", tx);');
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Example usage demonstration complete!');
    console.log('\n📝 To actually execute transactions:');
    console.log('   1. Ensure program is deployed: cd ../anchor-counter && ./deploy-devnet.sh');
    console.log('   2. Uncomment the function calls above');
    console.log('   3. Run: node example-usage.js');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  }
}

// Run example if executed directly
if (require.main === module) {
  exampleUsage();
}

module.exports = { exampleUsage };

