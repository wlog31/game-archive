// One-time operator utility. Uses the signed-in official Firebase CLI; never prints credentials.
const {createRequire}=require('node:module');
const {mkdirSync,writeFileSync,existsSync}=require('node:fs');
const {randomBytes}=require('node:crypto');
const cli=createRequire(process.env.FIREBASE_CLI_PACKAGE || 'C:/Users/user/AppData/Roaming/npm/node_modules/firebase-tools/package.json');
const auth=cli('./lib/auth.js');
const project=process.argv[2];
if(!project || !/^[a-z][a-z0-9-]+$/.test(project))throw new Error('Provide a Firebase project ID');
(async()=>{
 const account=auth.getGlobalDefaultAccount();if(!account)throw new Error('Run Firebase CLI login first');
 auth.setRefreshToken(account.tokens.refresh_token);
 const token=await auth.getAccessToken(account.tokens.refresh_token,['https://www.googleapis.com/auth/cloud-platform','https://www.googleapis.com/auth/firebase']);
 async function request(url,body,method=body?'POST':'GET') {
  const response=await fetch(url,{method,headers:{Authorization:`Bearer ${token.access_token}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();if(!response.ok)throw new Error(`${response.status}: ${data.error?.message || 'Google API request failed'}`);return data;
 }
 // This utility deliberately never links billing or upgrades the Firebase plan.
 const billing=await request(`https://cloudbilling.googleapis.com/v1/projects/${project}/billingInfo`);
 if(billing.billingEnabled)throw new Error('Expected an unbilled Spark project');
 console.log('Billing disabled: Spark verified.');
 const {listDatabaseInstances,createInstance,DatabaseLocation,DatabaseInstanceType}=cli('./lib/management/database.js');
 const instances=await listDatabaseInstances(project,'-');
 let database=instances[0];
 if(!database)database=await createInstance(project,`${project}-default-rtdb`,DatabaseLocation.ASIA_SOUTHEAST1,DatabaseInstanceType.DEFAULT_DATABASE);
 console.log(`Database ready: ${database.databaseUrl}`);
 if(existsSync('.env')) {console.log('Existing .env preserved; no new service key created.');return;}
 await request(`https://serviceusage.googleapis.com/v1/projects/${project}/services/iam.googleapis.com:enable`,{});
 const email=`vercel-game-server@${project}.iam.gserviceaccount.com`;
 let sa;
 try{sa=await request(`https://iam.googleapis.com/v1/projects/${project}/serviceAccounts/${email}`);}
 catch(e){if(!e.message.startsWith('404:'))throw e;sa=await request(`https://iam.googleapis.com/v1/projects/${project}/serviceAccounts`,{accountId:'vercel-game-server',serviceAccount:{displayName:'Vercel game server (RTDB only)'}});}
 const policy=await request(`https://cloudresourcemanager.googleapis.com/v1/projects/${project}:getIamPolicy`,{});
 const member=`serviceAccount:${sa.email}`,role='roles/firebasedatabase.admin';
 let binding=policy.bindings?.find(b=>b.role===role&&!b.condition);
 if(!binding){binding={role,members:[]};(policy.bindings ||= []).push(binding);}
 if(!binding.members.includes(member)){binding.members.push(member);await request(`https://cloudresourcemanager.googleapis.com/v1/projects/${project}:setIamPolicy`,{policy});}
 const key=await request(`https://iam.googleapis.com/v1/${sa.name}/keys`,{privateKeyType:'TYPE_GOOGLE_CREDENTIALS_FILE'});
 const credential=JSON.parse(Buffer.from(key.privateKeyData,'base64').toString('utf8'));
 const url=database.databaseUrl || `https://${project}-default-rtdb.asia-southeast1.firebasedatabase.app`;
 writeFileSync('.env',`FIREBASE_DATABASE_URL=${url}\nFIREBASE_SERVICE_ACCOUNT_JSON='${JSON.stringify(credential)}'\nFIREBASE_NAMESPACE=arcade\nSESSION_SECRET=${randomBytes(32).toString('hex')}\n`,{mode:0o600,flag:'wx'});
 mkdirSync('.data',{recursive:true});
 writeFileSync('.data/firebase-key-reference.json',JSON.stringify({project,serviceAccount:sa.email,keyName:key.name},null,2),{mode:0o600});
 console.log('Server credentials saved in ignored .env; RTDB-only service account configured.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
