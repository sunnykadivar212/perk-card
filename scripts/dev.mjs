import { spawn } from 'node:child_process';

const server = spawn('node', ['--watch', 'server/index.js'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '3001' },
});

const vite = spawn('npx', ['vite'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown(signal = 'SIGTERM') {
  server.kill(signal);
  vite.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.on('exit', (code) => {
  if (code !== null && code !== 0) {
    vite.kill();
    process.exit(code);
  }
});

vite.on('exit', (code) => {
  server.kill();
  process.exit(code ?? 0);
});
