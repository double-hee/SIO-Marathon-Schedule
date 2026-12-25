// 원본 묶음 암호화/복원: node backup.js enc <파일> <출력> <key.hex> · node backup.js dec <app.enc> <출력.tar.xz> <key.hex>
const fs=require('fs'),c=require('crypto');const [,,m,i,o,k]=process.argv;
const key=c.createHmac('sha256',Buffer.from(fs.readFileSync(k,'utf8').trim(),'hex')).update('app-src').digest(),d=fs.readFileSync(i);
if(m==='enc'){const n=c.randomBytes(12),x=c.createCipheriv('aes-256-gcm',key,n),e=Buffer.concat([x.update(d),x.final()]);fs.writeFileSync(o,Buffer.concat([n,x.getAuthTag(),e]));}
else{const x=c.createDecipheriv('aes-256-gcm',key,d.subarray(0,12));x.setAuthTag(d.subarray(12,28));fs.writeFileSync(o,Buffer.concat([x.update(d.subarray(28)),x.final()]));}
