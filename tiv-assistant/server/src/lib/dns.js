import dns from 'node:dns';

// Some networks refuse the DNS lookup that mongodb+srv:// addresses need. Set USE_PUBLIC_DNS=1 to use Google and Cloudflare DNS.
if (process.env.USE_PUBLIC_DNS === '1') dns.setServers(['8.8.8.8', '1.1.1.1']);
