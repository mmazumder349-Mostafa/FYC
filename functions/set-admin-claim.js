const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp();

async function main() {
  const uid = process.argv[2];
  if (!uid) {
    console.error('Usage: npm run set-admin -- FIREBASE_AUTH_UID');
    process.exit(1);
  }
  const auth = getAuth();
  const user = await auth.getUser(uid);
  const claims = { ...(user.customClaims || {}), admin: true };
  await auth.setCustomUserClaims(uid, claims);
  console.log(`Admin access granted to ${user.uid} (${user.email || user.phoneNumber || 'account'}).`);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
