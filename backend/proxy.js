// Local HTTP Proxy to Bypass SSL Decryption and OpenSSL GCM bugs in Node.js
// Listens on http://localhost:9000 and forwards downloads using native Windows curl.exe

import http from 'http';
import { exec } from 'child_process';

const PORT = 9000;
const REGISTRY_URL = 'https://registry.npmjs.org';

const server = http.createServer((req, res) => {
  const urlPath = req.url;
  
  if (urlPath.endsWith('.tgz')) {
    // Tarball download request: fetch using native curl.exe (immune to OpenSSL cipher bugs)
    const realTarballUrl = `https://registry.npmjs.org${urlPath}`;
    console.log(`[Proxy] Fetching tarball via curl.exe: ${realTarballUrl}`);
    
    // Explicitly set pipe and run native curl with insecure flag
    const curl = exec(`curl.exe -k -sL "${realTarballUrl}"`);
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    curl.stdout.pipe(res);
    
    curl.on('error', (err) => {
      console.error('[Proxy Tarball Error]', err);
      if (!res.headersSent) {
        res.writeHead(500);
        res.end();
      }
    });
  } else {
    // Metadata request: fetch using native curl.exe over HTTPS
    const realMetadataUrl = `${REGISTRY_URL}${urlPath}`;
    console.log(`[Proxy] Fetching metadata via curl.exe: ${realMetadataUrl}`);
    
    exec(`curl.exe -sL "${realMetadataUrl}"`, { maxBuffer: 20 * 1024 * 1024 }, (err, stdout) => {
      if (err) {
        console.error('[Proxy Metadata Error]', err);
        res.writeHead(500);
        return res.end(JSON.stringify({ error: err.message }));
      }
      
      // Rewrite all HTTPS tarball URLs in the metadata to point to our local HTTP proxy
      const rewritten = stdout.replace(/https:\/\/registry\.npmjs\.org/g, `http://localhost:${PORT}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(rewritten);
    });
  }
});

server.listen(PORT, () => {
  console.log(`\n=============================================================`);
  console.log(`🚀 Local HTTP Package Proxy running on http://localhost:${PORT}`);
  console.log(`=============================================================\n`);
});
