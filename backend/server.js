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
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log("Running on " + PORT));
