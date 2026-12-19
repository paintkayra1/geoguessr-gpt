const fs = require("fs");
const path = require("path");

const resolved = require.resolve("peerjs");
const dist = path.dirname(resolved);
const source = path.join(dist, "peerjs.min.js");
const target = path.join(__dirname, "..", "www", "peerjs.min.js");

if (!fs.existsSync(source)) {
  throw new Error("PeerJS browser bundle not found at " + source);
}
fs.copyFileSync(source, target);
console.log("Copied PeerJS browser bundle to " + target);
