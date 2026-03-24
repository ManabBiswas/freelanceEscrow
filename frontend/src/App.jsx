import { useState, useEffect } from "react";
import { connectWallet, checkBalance, invokeContract, CONTRACT_ID } from "./stellar";
import { Shield, Plus, Wallet, RefreshCw, CheckCircle, Clock, XCircle, ArrowRight, ExternalLink, AlertTriangle } from "lucide-react";
import { xdr, Address, nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
import { motion, AnimatePresence } from "framer-motion";
import "./index.css";
import "./App.css"; 

function App() {
  const [pubKey, setPubKey] = useState("");
  const [balance, setBalance] = useState("0");
  const [escrows, setEscrows] = useState([]);
  const [view, setView] = useState("dashboard"); // dashboard, create, details
  const [selectedEscrowId, setSelectedEscrowId] = useState("");
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [error, setError] = useState("");

  // Create Form State
  const [freelancerAddr, setFreelancerAddr] = useState("");
  const [amount, setAmount] = useState("");

  useEffect(() => {
    // Load escrows from local storage for simple tracking
    const saved = localStorage.getItem("freelanceEscrows");
    if (saved) {
      setEscrows(JSON.parse(saved));
    }
  }, []);

  const handleConnect = async () => {
    try {
      setLoading(true);
      const key = await connectWallet();
      setPubKey(key);
      const bal = await checkBalance(key);
      setBalance(bal);
    } catch (e) {
      console.error(e);
      alert("Failed to connect: " + (e.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  const saveEscrow = (id, data) => {
    const updated = [...escrows, { id: id.toString(), ...data }];
    setEscrows(updated);
    localStorage.setItem("freelanceEscrows", JSON.stringify(updated));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!pubKey) return alert("Please connect wallet first");
    try {
      setLoading(true);
      setError("");
      
      const args = [
        nativeToScVal(Address.fromString(pubKey), { type: "address" }),
        nativeToScVal(Address.fromString(freelancerAddr), { type: "address" }),
        nativeToScVal(Address.fromString("CDLZFC8A6Z6V2K5D6S7H5D3J1G9F2E7D4C3B2A1Z9Y8X7W6V5U4T3S2R"), { type: "address" }), // Placeholder XLM Token
        nativeToScVal(BigInt(Math.floor(parseFloat(amount) * 10000000)), { type: "i128" })
      ];

      const res = await invokeContract(pubKey, "init_escrow", args);
      
      // In a real app, we'd parse the ID from events. Here we'll still use a random ID for local tracking
      const newId = Math.floor(Math.random() * 100000);
      
      const escrowData = {
        client: pubKey,
        freelancer: freelancerAddr,
        amount: parseFloat(amount),
        status: "Pending",
        createdAt: new Date().toISOString()
      };
      
      saveEscrow(newId, escrowData);
      setView("dashboard");
      setFreelancerAddr("");
      setAmount("");
      alert("Escrow initialized on-chain!");
    } catch (e) {
      console.error(e);
      setError("Failed to create escrow: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, method, nextStatus) => {
    try {
      setLoading(true);
      setError("");
      
      const args = [nativeToScVal(BigInt(id), { type: "u64" })];
      await invokeContract(pubKey, method, args);
      
      updateEscrowStatus(id, nextStatus);
      alert(`Successfully called ${method}`);
    } catch (e) {
      console.error(e);
      setError(`Action ${method} failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="logo" onClick={() => setView("dashboard")} style={{cursor: "pointer"}}>
          <Shield size={28} color="var(--accent)" />
          <span>Stellar Escrow</span>
        </div>
        <div>
          {pubKey ? (
            <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
              <span style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>
                Balance: {balance} XLM
              </span>
              <button className="btn btn-primary">
                <Wallet size={18} />
                {pubKey.substring(0, 5)}...{pubKey.slice(-4)}
              </button>
            </div>
          ) : (
            <button className="btn btn-primary" onClick={handleConnect} disabled={loading}>
              <Wallet size={18} /> Connect Freighter
            </button>
          )}
        </div>
      </header>

      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="error-banner"
          >
            <AlertTriangle size={20} />
            <span>{error}</span>
            <button onClick={() => setError("")} className="close-btn">×</button>
          </motion.div>
        )}
      </AnimatePresence>

      {!pubKey ? (
        <div className="glass-card" style={{ textAlign: "center", padding: "4rem 2rem" }}>
          <Shield size={64} color="var(--accent)" style={{ margin: "0 auto 2rem" }} />
          <h1 style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>Secure Freelance Escrow</h1>
          <p style={{ color: "var(--text-muted)", marginBottom: "2rem", maxWidth: "600px", margin: "0 auto 2rem" }}>
            Protect your freelance payments using Stellar Soroban smart contracts. Funds are locked safely and only released upon your approval.
          </p>
          <button className="btn btn-primary" onClick={handleConnect} disabled={loading} style={{ fontSize: "1.125rem", padding: "1rem 2.5rem" }}>
            Connect to Start
          </button>
        </div>
      ) : (
        <main>
          {view === "dashboard" && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
                <h2>Your Escrows</h2>
                <button className="btn btn-primary" onClick={() => setView("create")}>
                  <Plus size={18} /> New Escrow
                </button>
              </div>

              {escrows.length === 0 ? (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="glass-card" 
                  style={{ textAlign: "center", color: "var(--text-muted)", padding: "3rem" }}
                >
                  <p>No escrows found. Create one to get started!</p>
                </motion.div>
              ) : (
                <div className="grid">
                  {escrows.map((escrow, index) => (
                    <motion.div 
                      key={escrow.id} 
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className="glass-card" 
                      style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>ID: #{escrow.id}</span>
                        <span className={`status-badge status-${escrow.status}`}>{escrow.status}</span>
                      </div>
                      <div>
                        <strong style={{ fontSize: "1.25rem" }}>{escrow.amount} XLM</strong>
                      </div>
                      <div style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>
                        <p style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Client:</span>
                          <span title={escrow.client}>{escrow.client.substring(0, 8)}...</span>
                        </p>
                        <p style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Freelancer:</span>
                          <span title={escrow.freelancer}>{escrow.freelancer.substring(0, 8)}...</span>
                        </p>
                      </div>
                      
                      <div style={{ marginTop: "auto", paddingTop: "1rem", borderTop: "1px solid var(--border-glass)", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        {escrow.status === "Pending" && escrow.client === pubKey && (
                          <div style={{ display: "flex", gap: "0.5rem", width: "100%" }}>
                            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => handleAction(escrow.id, "deposit", "Funded")} disabled={loading}>
                              Deposit Funds
                            </button>
                            <button className="btn" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => handleAction(escrow.id, "cancel_escrow", "Cancelled")} disabled={loading}>
                              Cancel
                            </button>
                          </div>
                        )}
                        {escrow.status === "Funded" && escrow.freelancer === pubKey && (
                           <button className="btn" style={{ flex: 1, borderColor: "var(--accent)" }} onClick={() => handleAction(escrow.id, "submit_work", "Submitted")} disabled={loading}>
                            Submit Work
                          </button>
                        )}
                        {escrow.status === "Submitted" && escrow.client === pubKey && (
                          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => handleAction(escrow.id, "approve", "Completed")} disabled={loading}>
                            Approve
                          </button>
                        )}
                        {(escrow.status === "Funded" || escrow.status === "Submitted") && escrow.client === pubKey && (
                          <button className="btn" style={{ flex: 1, color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => handleAction(escrow.id, "refund", "Refunded")} disabled={loading}>
                            Refund
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {view === "create" && (
            <motion.div 
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              className="glass-card" 
              style={{ maxWidth: "600px", margin: "0 auto" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
                <button className="btn" onClick={() => setView("dashboard")} style={{ padding: "0.5rem" }}>
                  <ArrowRight size={18} style={{ transform: "rotate(180deg)" }} />
                </button>
                <h2 style={{ margin: 0 }}>Create New Escrow</h2>
              </div>
              
              <form onSubmit={handleCreate}>
                <div className="input-group">
                  <label>Freelancer Public Key</label>
                  <input 
                    type="text" 
                    placeholder="G..." 
                    value={freelancerAddr} 
                    onChange={e => setFreelancerAddr(e.target.value)} 
                    required 
                  />
                </div>
                
                <div className="input-group">
                  <label>Amount (XLM)</label>
                  <input 
                    type="number" 
                    step="0.0000001" 
                    placeholder="100" 
                    value={amount} 
                    onChange={e => setAmount(e.target.value)} 
                    required 
                  />
                </div>
                
                <button className="btn btn-primary" type="submit" style={{ width: "100%", justifyContent: "center" }} disabled={loading}>
                  {loading ? <RefreshCw className="spin" /> : "Initialize Escrow"}
                </button>
              </form>
            </motion.div>
          )}
        </main>
      )}

      <footer className="disclaimer">
        "This platform uses blockchain smart contracts for escrow. Transactions are immutable and should be used carefully."
      </footer>
    </div>
  );
}

export default App;
