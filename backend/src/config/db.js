const mongoose = require("mongoose");
const dns = require("node:dns");

async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing from environment variables.");
    process.exit(1);
  }

  try {
    // Node is currently receiving 127.0.0.1 as its DNS server, which refuses
    // Atlas SRV lookups. Use public resolvers unless the environment overrides them.
    const dnsServers = (process.env.MONGO_DNS_SERVERS || "1.1.1.1,8.8.8.8")
      .split(",")
      .map((server) => server.trim())
      .filter(Boolean);
    dns.setServers(dnsServers);

    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    console.error("Check DNS resolution, the MongoDB connection string, credentials, and Atlas network access.");
    process.exit(1);
  }
}

module.exports = connectDB;
