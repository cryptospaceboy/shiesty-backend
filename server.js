import express from "express";
import cors from "cors";
import { Connection, PublicKey } from "@solana/web3.js";

const app = express();

app.use(cors());
app.use(express.json());

const TOKEN_CA = "DDcnWrE18bsntauzBLcTS7T1UUgDi7xLxvqTDWdZpump";
const RPC_URL = "https://api.mainnet-beta.solana.com";

app.post("/verify-tx", async (req, res) => {
  const { txHash } = req.body;

  if (!txHash || txHash.length !== 88) {
    return res.status(400).json({ error: "Invalid transaction hash" });
  }

  console.log("Received txHash:", txHash);

  try {
    const connection = new Connection(RPC_URL, "confirmed");

    const tx = await connection.getParsedTransaction(txHash);

    if (!tx) {
      console.error("Transaction not found");
      return res.status(400).json({ error: "Transaction not found" });
    }

    const sender = tx.transaction.message.accountKeys[0].pubkey.toString();

    const tokenAccounts = await connection.getTokenAccountsByOwner(
      new PublicKey(sender),
      { mint: new PublicKey(TOKEN_CA) }
    );

    if (tokenAccounts.value.length === 0) {
      return res.json({ role: "No tokens", sender, tokenBalance: 0 });
    }

    const accountInfo = await connection.getParsedAccountInfo(
      tokenAccounts.value[0].pubkey
    );

    const tokenBalance =
      accountInfo.value?.data?.parsed?.info?.tokenAmount?.uiAmount || 0;

    let role = "Holder";
    if (tokenBalance >= 70000000) role = "BASED Holder";
    else if (tokenBalance >= 10000000) role = "VERIFIED Holder";
    else if (tokenBalance >= 500000) role = "RISING Holder";

    return res.json({ role, sender, tokenBalance });
  } catch (err) {
    console.error("Error checking transaction:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

app.listen(3000, () => console.log("Server running on port 3000"));