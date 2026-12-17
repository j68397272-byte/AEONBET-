const express = require('express');
const axios = require('axios');
const cors = require('cors');
const bodyParser = require('body-parser');
const app = express();
app.use(cors());
app.use(bodyParser.json());
const CONSUMER_KEY = process.env.CONSUMER_KEY;
const CONSUMER_SECRET = process.env.CONSUMER_SECRET;
const PASSKEY = process.env.PASSKEY;
const SHORTCODE = "3647099";
async function getToken() {
  const auth = Buffer.from(CONSUMER_KEY + ":" + CONSUMER_SECRET).toString('base64');
  const res = await axios.get("https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: "Basic " + auth }
  });
  return res.data.access_token;
}
app.post('/api/stkpush', async (req, res) => {
  try {
    const { phone, amount } = req.body;
    let cleanPhone = phone.replace(/^0/, "254");
    const token = await getToken();
    const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0,14);
    const password = Buffer.from(SHORTCODE + PASSKEY + timestamp).toString('base64');
    const resp = await axios.post("https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest", {
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerBuyGoodsOnline",
      Amount: amount,
      PartyA: cleanPhone,
      PartyB: SHORTCODE,
      PhoneNumber: cleanPhone,
      CallBackURL: "https://aeonbet-backend.onrender.com/api/callback",
      AccountReference: "AEONBET",
      TransactionDesc: "AEONBET Deposit"
    }, { headers: { Authorization: "Bearer " + token } });
    res.json(resp.data);
  } catch(e) {
    res.status(500).json({ error: e.response?.data || e.message });
  }
});
app.post('/api/callback', (req, res) => {
  console.log("CALLBACK:", JSON.stringify(req.body));
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});
let users = {};
app.post('/api/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) return res.status(400).json({ error: "Phone and password required" });
  if (!users[phone]) { users[phone] = { password, balance: 0 }; return res.json({ message: "Account created", phone, balance: 0 }); }
  if (users[phone].password !== password) return res.status(401).json({ error: "Wrong password" });
  res.json({ message: "Logged in", phone, balance: users[phone].balance });
});
app.get('/api/balance', (req, res) => {
  const phone = req.query.phone;
  if (!users[phone]) return res.status(404).json({ error: "User not found" });
  res.json({ phone, balance: users[phone].balance });
});
app.post('/api/deposit', (req, res) => {
  const { phone, amount } = req.body;
  if (!users[phone]) return res.status(404).json({ error: "User not found - login first" });
  const amt = Number(amount) || 0;
  users[phone].balance += amt;
  res.json({ message: "Deposit successful", phone, balance: users[phone].balance });
});
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log("Running on " + PORT));
