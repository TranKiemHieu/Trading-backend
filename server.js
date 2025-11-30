const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');
const https = require('https');
const mongoose = require('mongoose');
const Wallet = require('./models/Wallet');
const dotenv = require('dotenv');
const { 
    Connection, 
    Keypair, 
    PublicKey, 
    clusterApiUrl 
} = require('@solana/web3.js');
const {
    getOrCreateAssociatedTokenAccount,
    transfer,
    TOKEN_PROGRAM_ID
} = require('@solana/spl-token');
dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Simple CORS configuration - allow all origins
app.use(cors({
    origin: '*', // Allow all origins
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    credentials: false, // Set to false when using origin: '*'
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json());

// Solana connection setup
const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || clusterApiUrl('devnet');
const connection = new Connection(SOLANA_RPC_URL, 'confirmed');

// MongoDB connection
//const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/gametrading';

// mongoose.connect(MONGODB_URI)
// .then(() => {
//   console.log('✅ Connected to MongoDB');
// })
// .catch((error) => {
// });

// In-memory storage
const balances = new Map();
let currentPrice = 2500.00;
let connectedClients = 0;
let players = [];

// Broadcast player count
setInterval(() => {
    connectedClients = wss.clients.size;
    
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
                type: 'count',
                players_count: connectedClients,
                players: players
            }));
        }
    });
}, 2000);

// WebSocket connection handling
wss.on('connection', (ws) => {
    console.log('Client connected');
    
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            
            if (data.type === 'connect' && data.walletAddress) {
                const walletAddress = data.walletAddress;
                const playerExists = players.some(player => player.name === walletAddress);
                
                if (!playerExists) {
                    players.push({
                        id: Date.now(),
                        name: walletAddress,
                        winRate: 0,
                        joinTime: Date.now()
                    });
                }
            }
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
        }
    });
    
    ws.on('close', () => {
        console.log('Client disconnected');
    });
});

// API endpoints
app.get('/price', (req, res) => {
    res.json({
        price: currentPrice,
        expo: -6,
        slot: Date.now()
    });
});

// Proxy endpoint for Pyth Network price feeds (to avoid CORS issues)
app.get('/api/pyth-price', (req, res) => {
    try {
        const { id } = req.query;
        if (!id) {
            return res.status(400).json({ error: 'Missing price feed ID' });
        }
        
        const options = {
            hostname: 'hermes.pyth.network',
            path: `/api/latest_price_feeds?ids[]=${encodeURIComponent(id)}`,
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        };
        
        https.get(options, (apiRes) => {
            let data = '';
            
            apiRes.on('data', (chunk) => {
                data += chunk;
            });
            
            apiRes.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    res.json(jsonData);
                } catch (parseError) {
                    console.error('Error parsing Pyth Network response:', parseError);
                    res.status(500).json({ error: 'Failed to parse price data' });
                }
            });
        }).on('error', (error) => {
            console.error('Pyth Network proxy error:', error);
            res.status(500).json({ error: 'Failed to fetch price from Pyth Network' });
        });
    } catch (error) {
        console.error('Pyth Network proxy error:', error);
        res.status(500).json({ error: 'Failed to fetch price from Pyth Network' });
    }
});

app.get('/balance/:pubkey', (req, res) => {

});

app.post('/deposit', (req, res) => {
    
});

app.post('/withdraw', (req, res) => {
    
});

// Faucet endpoint to transfer tokens to a recipient
app.post('/api/faucet', async (req, res) => {
    try {
        const { recipientAddress } = req.body;
        
        // Validate input
        if (!recipientAddress) {
            return res.status(400).json({ 
                error: 'Missing recipientAddress in request body' 
            });
        }
        
        // Validate environment variables
        if (!process.env.PRIVATE_KEY) {
            return res.status(500).json({ 
                error: 'Server configuration error: PRIVATE_KEY not set' 
            });
        }
        
        if (!process.env.MINT_TOKEN) {
            return res.status(500).json({ 
                error: 'Server configuration error: MINT_TOKEN not set' 
            });
        }
        
        const privateKeyArray = JSON.parse(process.env.PRIVATE_KEY);
        const faucetKeypair = Keypair.fromSecretKey(Uint8Array.from(privateKeyArray));

        const mintPublicKey = new PublicKey(process.env.MINT_TOKEN);
        const recipientPublicKey = new PublicKey(recipientAddress);
        
        console.log('Faucet request:', {
            recipient: recipientAddress,
            amount: 100,
            mint: process.env.MINT_TOKEN
        });
        
        // Get or create token accounts
        const faucetTokenAccount = await getOrCreateAssociatedTokenAccount(
            connection,
            faucetKeypair,
            mintPublicKey,
            faucetKeypair.publicKey
        );
        
        const recipientTokenAccount = await getOrCreateAssociatedTokenAccount(
            connection,
            faucetKeypair,
            mintPublicKey,
            recipientPublicKey
        );
        
        // Convert amount to smallest units (assuming 6 decimals for USDC)
        const decimals = 6;
        const transferAmount = 100 * Math.pow(10, decimals);
        
        // Transfer tokens
        const signature = await transfer(
            connection,
            faucetKeypair,
            faucetTokenAccount.address,
            recipientTokenAccount.address,
            faucetKeypair.publicKey,
            transferAmount
        );
        
        console.log('✅ Faucet transfer successful:', signature);
        
        res.json({
            success: true,
            signature: signature,
            amount: 100,
            recipient: recipientAddress,
            message: `Successfully transferred ${100} tokens`
        });
        
    } catch (error) {
        console.error('❌ Faucet error:', error);
        res.status(500).json({
            error: 'Faucet transfer failed',
            details: error.message
        });
    }
});

// Serve static files
app.use(express.static('../frontend'));

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});