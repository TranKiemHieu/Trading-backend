const dotenv = require('dotenv');
dotenv.config();

const testFaucet = async (recipientAddress) => {
    try {
        const API_URL = `http://localhost:${process.env.PORT || 4000}/api/faucet`;
        
        console.log('🚀 Testing faucet endpoint...');
        console.log('Recipient:', recipientAddress);
        console.log('API URL:', API_URL);
        console.log('---');
        
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                recipientAddress
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            console.log('✅ Faucet request successful!');
            console.log('---');
            console.log('Transaction Signature:', data.signature);
            console.log('Amount Transferred:', data.amount);
            console.log('Recipient:', data.recipient);
            console.log('Message:', data.message);
            console.log('---');
            console.log('View on Solana Explorer:');
            console.log(`https://explorer.solana.com/tx/${data.signature}?cluster=devnet`);
        } else {
            console.error('❌ Faucet request failed!');
            console.error('Status:', response.status);
            console.error('Error:', data.error);
            if (data.details) {
                console.error('Details:', data.details);
            }
        }
        
    } catch (error) {
        console.error('❌ Error testing faucet:', error.message);
        process.exit(1);
    }
};
// Run the test
testFaucet("Yo8A62FyZT4goufRRhDU6ENy3pLSVWEgFxe2SQhn5u6");

