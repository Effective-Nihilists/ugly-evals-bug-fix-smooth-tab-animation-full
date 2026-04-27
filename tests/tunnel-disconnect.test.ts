/**
 * Test to diagnose dev tunnel disconnection.
 *
 * Connects to the ugly.bot tunnel endpoint and measures:
 * 1. Time until connection is established
 * 2. Time until first disconnect
 * 3. Whether ping/pong frames are exchanged
 * 4. Any close codes/reasons
 *
 * Run: npx tsx tests/tunnel-disconnect.test.ts
 */

import WebSocket from 'ws';
import fs from 'fs';

const config = JSON.parse(fs.readFileSync('.uglyapp', 'utf8')) as {
  localToken?: string;
  uglyBotToken?: string;
  projectId?: string;
};
const token = config.localToken ?? config.uglyBotToken ?? '';
const serverUrl = 'ws://localhost:3000';

console.log('=== Tunnel Disconnect Test ===');
console.log('Server:', serverUrl);
console.log('Token:', token.substring(0, 20) + '...');

const ws = new WebSocket(`${serverUrl}/dev-tunnel`, {
  headers: {
    Authorization: `Bearer ${token}`,
    'X-Project-Id': config.projectId ?? '',
  },
});

ws.binaryType = 'nodebuffer';

const started = Date.now();
let openedAt = 0;
let readyAt = 0;
let pingsReceived = 0;
let pongsReceived = 0;

ws.on('open', () => {
  openedAt = Date.now();
  console.log(`[${ms()}] OPEN — connected in ${openedAt - started}ms`);
});

ws.on('message', (data: Buffer | string) => {
  const elapsed = ms();
  if (typeof data === 'string' || (Buffer.isBuffer(data) && data[0] === 0x7b)) {
    // Text/JSON frame
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === 'ready') {
        readyAt = Date.now();
        console.log(`[${elapsed}] READY — handshake in ${readyAt - openedAt}ms`);
      } else if (msg.type === 'registered') {
        console.log(`[${elapsed}] REGISTERED — subdomain: ${msg.subdomain}`);
      } else if (msg.type === 'tunnel:ping') {
        pingsReceived++;
        console.log(`[${elapsed}] PING received (${pingsReceived}). Sending pong...`);
        ws.send(JSON.stringify({ type: 'tunnel:pong' }));
      } else {
        console.log(`[${elapsed}] MSG: ${msg.type}`);
      }
    } catch {
      console.log(`[${elapsed}] TEXT: ${data.toString().substring(0, 100)}`);
    }
  } else {
    // Binary frame
    console.log(`[${elapsed}] BINARY: ${(data as Buffer).length} bytes`);
  }
});

ws.on('ping', (data: Buffer) => {
  pingsReceived++;
  console.log(`[${ms()}] WS-PING received (protocol level, ${data.length} bytes). Auto-pong sent by ws library.`);
});

ws.on('pong', (data: Buffer) => {
  pongsReceived++;
  console.log(`[${ms()}] WS-PONG received (${data.length} bytes)`);
});

ws.on('close', (code: number, reason: Buffer) => {
  const elapsed = ms();
  const duration = Date.now() - (openedAt || started);
  console.log(`[${elapsed}] CLOSE — code=${code}, reason="${reason.toString()}", connection lasted ${(duration / 1000).toFixed(1)}s`);
  console.log(`  Pings received: ${pingsReceived}, Pongs received: ${pongsReceived}`);
  process.exit(0);
});

ws.on('error', (err: Error) => {
  console.log(`[${ms()}] ERROR: ${err.message}`);
});

function ms(): string {
  return ((Date.now() - started) / 1000).toFixed(1) + 's';
}

// Run for 5 minutes then exit
setTimeout(() => {
  console.log(`[${ms()}] TEST COMPLETE — no disconnect in 5 minutes. Connection stable.`);
  console.log(`  Pings received: ${pingsReceived}, Pongs received: ${pongsReceived}`);
  ws.close();
  process.exit(0);
}, 5 * 60 * 1000);

console.log('Waiting up to 5 minutes for disconnect...');
